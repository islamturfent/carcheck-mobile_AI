import fs from 'fs';
import path from 'path';
import initSqlJs, { Database } from 'sql.js';
import {
  CheckStatus,
  Currency,
  EntitlementStatus,
  InspectionRecord,
  NegotiationSummary,
  Region,
  RiskLevel,
  VehicleReport,
} from '@carcheck/shared';
import { config } from '../config';

export class CarCheckStore {
  private db!: Database;
  private dbPath: string;
  private persistToDisk: boolean;

  constructor(dbPath: string, persistToDisk = true) {
    this.dbPath = dbPath;
    this.persistToDisk = persistToDisk;
  }

  async init(): Promise<void> {
    const SQL = await initSqlJs();
    if (this.persistToDisk && fs.existsSync(this.dbPath)) {
      const fileBuffer = fs.readFileSync(this.dbPath);
      this.db = new SQL.Database(fileBuffer);
    } else {
      this.db = new SQL.Database();
    }

    this.db.run(`
      CREATE TABLE IF NOT EXISTS vehicle_cache (
        cache_key TEXT PRIMARY KEY,
        lookup_id TEXT NOT NULL,
        region TEXT NOT NULL,
        normalized_identifier TEXT NOT NULL,
        report_json TEXT NOT NULL,
        fetched_at TEXT NOT NULL,
        expires_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS entitlements (
        device_id TEXT PRIMARY KEY,
        usage_date TEXT NOT NULL,
        daily_free_used INTEGER NOT NULL DEFAULT 0,
        rewarded_credits INTEGER NOT NULL DEFAULT 0,
        pass_expires_at TEXT,
        last_reward_at TEXT,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS inspections (
        id TEXT PRIMARY KEY,
        device_id TEXT NOT NULL,
        lookup_id TEXT NOT NULL,
        region TEXT NOT NULL,
        identifier TEXT NOT NULL,
        vehicle_label TEXT NOT NULL,
        risk_score INTEGER NOT NULL,
        risk_level TEXT NOT NULL,
        asking_price REAL NOT NULL,
        currency TEXT NOT NULL,
        checklist_json TEXT NOT NULL,
        notes TEXT NOT NULL,
        negotiation_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_inspections_device ON inspections(device_id, updated_at DESC);
    `);

    this.save();
  }

  private save(): void {
    if (!this.persistToDisk) return;
    const dir = path.dirname(this.dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const data = this.db.export();
    fs.writeFileSync(this.dbPath, Buffer.from(data));
  }

  private todayUtc(): string {
    return new Date().toISOString().slice(0, 10);
  }

  // --- Vehicle Cache ---

  getCachedVehicle(region: Region, normalizedIdentifier: string): VehicleReport | null {
    const cacheKey = `${region}:${normalizedIdentifier}`;
    const stmt = this.db.prepare(
      `SELECT report_json, expires_at FROM vehicle_cache WHERE cache_key = ? LIMIT 1`
    );
    stmt.bind([cacheKey]);
    if (!stmt.step()) {
      stmt.free();
      return null;
    }
    const row = stmt.getAsObject() as { report_json: string; expires_at: string };
    stmt.free();

    if (new Date(row.expires_at).getTime() <= Date.now()) {
      return null;
    }

    const report = JSON.parse(row.report_json) as VehicleReport;
    return {
      ...report,
      cached: true,
      dataSource: report.dataSource === 'LIVE_GOV_API' ? 'CACHED_GOV_API' : report.dataSource,
    };
  }

  getVehicleByLookupId(lookupId: string): VehicleReport | null {
    const stmt = this.db.prepare(
      `SELECT report_json FROM vehicle_cache WHERE lookup_id = ? LIMIT 1`
    );
    stmt.bind([lookupId]);
    if (!stmt.step()) {
      stmt.free();
      return null;
    }
    const row = stmt.getAsObject() as { report_json: string };
    stmt.free();
    return JSON.parse(row.report_json) as VehicleReport;
  }

  saveCachedVehicle(report: VehicleReport): void {
    const cacheKey = `${report.region}:${report.normalizedIdentifier}`;
    const expiresAt = new Date(
      Date.now() + config.cacheTtlHours * 60 * 60 * 1000
    ).toISOString();

    this.db.run(
      `INSERT OR REPLACE INTO vehicle_cache
       (cache_key, lookup_id, region, normalized_identifier, report_json, fetched_at, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        cacheKey,
        report.lookupId,
        report.region,
        report.normalizedIdentifier,
        JSON.stringify(report),
        report.fetchedAt,
        expiresAt,
      ]
    );
    this.save();
  }

  // --- Entitlements & Monetization ---

  private ensureEntitlementRow(deviceId: string): {
    device_id: string;
    usage_date: string;
    daily_free_used: number;
    rewarded_credits: number;
    pass_expires_at: string | null;
    last_reward_at: string | null;
  } {
    type EntitlementRow = {
      device_id: string;
      usage_date: string;
      daily_free_used: number;
      rewarded_credits: number;
      pass_expires_at: string | null;
      last_reward_at: string | null;
    };

    const today = this.todayUtc();
    const stmt = this.db.prepare(`SELECT * FROM entitlements WHERE device_id = ? LIMIT 1`);
    stmt.bind([deviceId]);
    let row: EntitlementRow | null = null;

    if (stmt.step()) {
      row = stmt.getAsObject() as unknown as EntitlementRow;
    }
    stmt.free();

    const nowIso = new Date().toISOString();
    if (!row) {
      this.db.run(
        `INSERT INTO entitlements (device_id, usage_date, daily_free_used, rewarded_credits, pass_expires_at, last_reward_at, updated_at)
         VALUES (?, ?, 0, 0, NULL, NULL, ?)`,
        [deviceId, today, nowIso]
      );
      this.save();
      return {
        device_id: deviceId,
        usage_date: today,
        daily_free_used: 0,
        rewarded_credits: 0,
        pass_expires_at: null,
        last_reward_at: null,
      };
    }

    if (row.usage_date !== today) {
      this.db.run(
        `UPDATE entitlements SET usage_date = ?, daily_free_used = 0, updated_at = ? WHERE device_id = ?`,
        [today, nowIso, deviceId]
      );
      this.save();
      row.usage_date = today;
      row.daily_free_used = 0;
    }

    return row;
  }

  getEntitlementStatus(deviceId: string): EntitlementStatus {
    const row = this.ensureEntitlementRow(deviceId);
    const hasActivePass = Boolean(
      row.pass_expires_at && new Date(row.pass_expires_at).getTime() > Date.now()
    );
    const dailyFreeLimit = config.dailyFreeLookups;
    const dailyFreeRemaining = Math.max(0, dailyFreeLimit - row.daily_free_used);

    return {
      deviceId,
      hasActivePass,
      passExpiresAt: hasActivePass ? row.pass_expires_at : null,
      dailyFreeLimit,
      dailyFreeUsed: row.daily_free_used,
      dailyFreeRemaining,
      rewardedCredits: row.rewarded_credits,
      totalLookupsAvailable: hasActivePass ? -1 : dailyFreeRemaining + row.rewarded_credits,
      adsRemoved: hasActivePass,
      canUnlockDeepReport: hasActivePass || row.rewarded_credits > 0,
    };
  }

  consumeLookupQuota(deviceId: string): { allowed: boolean; status: EntitlementStatus } {
    const row = this.ensureEntitlementRow(deviceId);
    const hasActivePass = Boolean(
      row.pass_expires_at && new Date(row.pass_expires_at).getTime() > Date.now()
    );

    if (hasActivePass) {
      return { allowed: true, status: this.getEntitlementStatus(deviceId) };
    }

    const nowIso = new Date().toISOString();
    if (row.daily_free_used < config.dailyFreeLookups) {
      this.db.run(
        `UPDATE entitlements SET daily_free_used = daily_free_used + 1, updated_at = ? WHERE device_id = ?`,
        [nowIso, deviceId]
      );
      this.save();
      return { allowed: true, status: this.getEntitlementStatus(deviceId) };
    }

    if (row.rewarded_credits > 0) {
      this.db.run(
        `UPDATE entitlements SET rewarded_credits = rewarded_credits - 1, updated_at = ? WHERE device_id = ?`,
        [nowIso, deviceId]
      );
      this.save();
      return { allowed: true, status: this.getEntitlementStatus(deviceId) };
    }

    return { allowed: false, status: this.getEntitlementStatus(deviceId) };
  }

  grantRewardedCredit(deviceId: string, amount = 1): EntitlementStatus {
    this.ensureEntitlementRow(deviceId);
    const nowIso = new Date().toISOString();
    this.db.run(
      `UPDATE entitlements
       SET rewarded_credits = rewarded_credits + ?, last_reward_at = ?, updated_at = ?
       WHERE device_id = ?`,
      [amount, nowIso, nowIso, deviceId]
    );
    this.save();
    return this.getEntitlementStatus(deviceId);
  }

  activatePass(deviceId: string, durationDays = 7): EntitlementStatus {
    this.ensureEntitlementRow(deviceId);
    const now = Date.now();
    const expiresAt = new Date(now + durationDays * 24 * 60 * 60 * 1000).toISOString();
    this.db.run(
      `UPDATE entitlements SET pass_expires_at = ?, updated_at = ? WHERE device_id = ?`,
      [expiresAt, new Date(now).toISOString(), deviceId]
    );
    this.save();
    return this.getEntitlementStatus(deviceId);
  }

  // --- Inspections & Comparison ---

  saveInspection(record: InspectionRecord): InspectionRecord {
    this.db.run(
      `INSERT OR REPLACE INTO inspections
       (id, device_id, lookup_id, region, identifier, vehicle_label, risk_score, risk_level,
        asking_price, currency, checklist_json, notes, negotiation_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        record.id,
        record.deviceId,
        record.lookupId,
        record.region,
        record.identifier,
        record.vehicleLabel,
        record.riskScore,
        record.riskLevel,
        record.askingPrice,
        record.currency,
        JSON.stringify(record.checklistState),
        record.notes,
        JSON.stringify(record.negotiation),
        record.createdAt,
        record.updatedAt,
      ]
    );
    this.save();
    return record;
  }

  listInspections(deviceId: string): InspectionRecord[] {
    const stmt = this.db.prepare(
      `SELECT * FROM inspections WHERE device_id = ? ORDER BY updated_at DESC LIMIT 30`
    );
    stmt.bind([deviceId]);
    const list: InspectionRecord[] = [];
    while (stmt.step()) {
      const r = stmt.getAsObject() as Record<string, unknown>;
      list.push(this.mapInspectionRow(r));
    }
    stmt.free();
    return list;
  }

  getInspection(id: string): InspectionRecord | null {
    const stmt = this.db.prepare(`SELECT * FROM inspections WHERE id = ? LIMIT 1`);
    stmt.bind([id]);
    if (!stmt.step()) {
      stmt.free();
      return null;
    }
    const row = stmt.getAsObject() as Record<string, unknown>;
    stmt.free();
    return this.mapInspectionRow(row);
  }

  deleteInspection(id: string, deviceId: string): boolean {
    this.db.run(`DELETE FROM inspections WHERE id = ? AND device_id = ?`, [id, deviceId]);
    this.save();
    return true;
  }

  private mapInspectionRow(r: Record<string, unknown>): InspectionRecord {
    return {
      id: String(r.id),
      deviceId: String(r.device_id),
      lookupId: String(r.lookup_id),
      region: String(r.region) as Region,
      identifier: String(r.identifier),
      vehicleLabel: String(r.vehicle_label),
      riskScore: Number(r.risk_score),
      riskLevel: String(r.risk_level) as RiskLevel,
      askingPrice: Number(r.asking_price),
      currency: String(r.currency) as Currency,
      checklistState: JSON.parse(String(r.checklist_json)) as Record<string, CheckStatus>,
      notes: String(r.notes),
      negotiation: JSON.parse(String(r.negotiation_json)) as NegotiationSummary,
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    };
  }
}

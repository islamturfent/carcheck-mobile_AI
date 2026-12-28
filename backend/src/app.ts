import crypto from 'crypto';
import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { z } from 'zod';
import {
  calculateNegotiationSummary,
  CheckStatus,
  Currency,
  INSPECTION_CHECKLIST,
  InspectionRecord,
  Region,
  validateIdentifier,
  VehicleReport,
} from '@carcheck/shared';
import { config } from './config';
import { analyzeVehicleRisk } from './engine/riskEngine';
import { getVehicleProvider } from './providers/providerRegistry';
import { runVehicleOcr } from './services/ocrService';
import { renderBuyerReportHtml } from './services/reportRenderer';
import { CarCheckStore } from './storage/store';

const lookupSchema = z.object({
  region: z.enum(['US', 'UK']),
  identifier: z.string().min(2).max(32),
});

const ocrSchema = z.object({
  region: z.enum(['US', 'UK']),
  rawText: z.string().max(2000).optional(),
  imageBase64: z.string().max(4_000_000).optional(),
});

const saveInspectionSchema = z.object({
  id: z.string().optional(),
  lookupId: z.string().min(1),
  region: z.enum(['US', 'UK']),
  identifier: z.string().min(1),
  vehicleLabel: z.string().min(1),
  askingPrice: z.number().min(0).max(5_000_000),
  checklistState: z.record(z.enum(['UNCHECKED', 'PASS', 'MINOR', 'MAJOR'])),
  notes: z.string().max(4000).default(''),
});

function getDeviceId(req: Request): string {
  const header = req.header('x-device-id')?.trim();
  if (header && header.length >= 6 && header.length <= 128) {
    return header;
  }
  return 'anonymous-default-device';
}

export function createApp(store: CarCheckStore) {
  const app = express();

  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'carcheck-backend',
      timestamp: new Date().toISOString(),
      regions: ['US', 'UK'],
      usingTestAdMobIds: config.monetization.admob.usingTestIds,
    });
  });

  // Monetization, AdMob & Affiliate config
  app.get('/api/config/monetization', (_req: Request, res: Response) => {
    res.json(config.monetization);
  });

  // 40-point inspection checklist catalog
  app.get('/api/checklist', (_req: Request, res: Response) => {
    res.json({ total: INSPECTION_CHECKLIST.length, items: INSPECTION_CHECKLIST });
  });

  // Camera OCR VIN & UK Plate extractor
  app.post('/api/ocr/extract', async (req: Request, res: Response) => {
    const parsed = ocrSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid OCR payload', details: parsed.error.flatten() });
      return;
    }
    try {
      const result = await runVehicleOcr(parsed.data);
      res.json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'OCR processing failed';
      res.status(502).json({ error: msg });
    }
  });

  // Entitlements status (zero-friction anonymous device ID)
  app.get('/api/entitlements', (req: Request, res: Response) => {
    const deviceId = getDeviceId(req);
    res.json(store.getEntitlementStatus(deviceId));
  });

  // Grant +1 lookup credit after user completes an AdMob Rewarded Video
  app.post('/api/entitlements/reward', (req: Request, res: Response) => {
    const deviceId = getDeviceId(req);
    const updated = store.grantRewardedCredit(deviceId, 1);
    res.json({
      granted: 1,
      entitlements: updated,
    });
  });

  // Dev/sandbox helper to simulate buying the 7-Day Hunting Pass locally
  app.post('/api/entitlements/dev-activate-pass', (req: Request, res: Response) => {
    if (config.nodeEnv === 'production') {
      res.status(403).json({ error: 'Disabled in production. Use RevenueCat purchase flow.' });
      return;
    }
    const deviceId = getDeviceId(req);
    const updated = store.activatePass(deviceId, config.monetization.pass.durationDays);
    res.json({
      activated: true,
      entitlements: updated,
    });
  });

  // Production RevenueCat Webhook endpoint for 7-Day Pass activation
  app.post('/api/webhooks/revenuecat', (req: Request, res: Response) => {
    const auth = req.header('authorization') || '';
    const expected = `Bearer ${config.revenueCatWebhookSecret}`;
    if (auth !== expected) {
      res.status(401).json({ error: 'Unauthorized webhook signature' });
      return;
    }

    const event = req.body?.event as
      | { type?: string; app_user_id?: string; product_id?: string }
      | undefined;

    if (!event?.app_user_id) {
      res.status(400).json({ error: 'Missing event.app_user_id' });
      return;
    }

    if (event.type === 'NON_RENEWING_PURCHASE' || event.type === 'INITIAL_PURCHASE') {
      const updated = store.activatePass(
        event.app_user_id,
        config.monetization.pass.durationDays
      );
      res.json({ ok: true, entitlements: updated });
      return;
    }

    res.json({ ok: true, ignoredEvent: event.type || 'unknown' });
  });

  // Main Vehicle Lookup & Risk Analysis endpoint
  app.post('/api/vehicles/lookup', async (req: Request, res: Response) => {
    const parsed = lookupSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid request payload', details: parsed.error.flatten() });
      return;
    }

    const { region, identifier } = parsed.data;
    const validation = validateIdentifier(region, identifier);
    if (!validation.valid) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const deviceId = getDeviceId(req);

    // Check cache first; if already cached for this exact vehicle we still check quota on new lookups
    const quota = store.consumeLookupQuota(deviceId);
    if (!quota.allowed) {
      res.status(402).json({
        error: 'Daily free lookup limit reached. Watch a short rewarded video (+1 lookup) or unlock the 7-Day Hunting Pass.',
        code: 'QUOTA_EXCEEDED',
        entitlements: quota.status,
      });
      return;
    }

    try {
      const cached = store.getCachedVehicle(region, validation.normalized);
      if (cached) {
        res.json({ report: cached, entitlements: quota.status });
        return;
      }

      const provider = getVehicleProvider(region);
      const raw = await provider.lookup(validation.normalized);

      const { risk, mileageHistory } = analyzeVehicleRisk({
        region: raw.region,
        specs: raw.specs,
        motHistory: raw.motHistory,
        recalls: raw.recalls,
        complaintSummary: raw.complaintSummary,
        totalComplaints: raw.totalComplaints,
      });

      const report: VehicleReport = {
        lookupId: crypto.randomUUID(),
        region: raw.region,
        identifier: raw.identifier,
        normalizedIdentifier: raw.normalizedIdentifier,
        dataSource: raw.dataSource,
        fetchedAt: new Date().toISOString(),
        cached: false,
        specs: raw.specs,
        risk,
        mileageHistory,
        motHistory: raw.motHistory,
        recalls: raw.recalls,
        complaintSummary: raw.complaintSummary,
        totalComplaints: raw.totalComplaints,
        disclaimer: raw.disclaimer,
        sourceAttribution: raw.sourceAttribution,
      };

      store.saveCachedVehicle(report);
      res.json({ report, entitlements: quota.status });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Vehicle lookup failed';
      res.status(502).json({ error: message });
    }
  });

  // Save / Update Inspection + Calculate Negotiation Offer
  app.post('/api/inspections', (req: Request, res: Response) => {
    const parsed = saveInspectionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid inspection data', details: parsed.error.flatten() });
      return;
    }

    const deviceId = getDeviceId(req);
    const data = parsed.data;
    const currency: Currency = data.region === 'UK' ? 'GBP' : 'USD';
    const linkedReport = store.getVehicleByLookupId(data.lookupId);

    const negotiation = calculateNegotiationSummary({
      askingPrice: data.askingPrice,
      currency,
      checklistState: data.checklistState as Record<string, CheckStatus>,
      risk: linkedReport?.risk,
    });

    const existing = data.id ? store.getInspection(data.id) : null;
    const nowIso = new Date().toISOString();

    const record: InspectionRecord = {
      id: existing?.id || crypto.randomUUID(),
      deviceId,
      lookupId: data.lookupId,
      region: data.region as Region,
      identifier: data.identifier,
      vehicleLabel: data.vehicleLabel,
      riskScore: linkedReport?.risk.score ?? existing?.riskScore ?? 20,
      riskLevel: linkedReport?.risk.level ?? existing?.riskLevel ?? 'LOW_RISK',
      askingPrice: data.askingPrice,
      currency,
      checklistState: data.checklistState as Record<string, CheckStatus>,
      notes: data.notes,
      negotiation,
      createdAt: existing?.createdAt || nowIso,
      updatedAt: nowIso,
    };

    const saved = store.saveInspection(record);
    res.status(existing ? 200 : 201).json(saved);
  });

  // List saved inspections for side-by-side comparison
  app.get('/api/inspections', (req: Request, res: Response) => {
    const deviceId = getDeviceId(req);
    const items = store.listInspections(deviceId);
    res.json({ items });
  });

  // Delete a saved inspection
  app.delete('/api/inspections/:id', (req: Request, res: Response) => {
    const deviceId = getDeviceId(req);
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    store.deleteInspection(id, deviceId);
    res.json({ deleted: true });
  });

  // Printable / Save-as-PDF Buyer Negotiation Report
  app.get('/api/inspections/:id/report', (req: Request, res: Response) => {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const inspection = store.getInspection(id);
    if (!inspection) {
      res.status(404).send('Inspection report not found');
      return;
    }
    const report = store.getVehicleByLookupId(inspection.lookupId);
    const html = renderBuyerReportHtml(inspection, report);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  });

  return app;
}

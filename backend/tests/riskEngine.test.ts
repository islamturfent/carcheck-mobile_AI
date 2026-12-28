import { describe, expect, it } from 'vitest';
import {
  calculateNegotiationSummary,
  extractVehicleIdentifierFromText,
  INSPECTION_CHECKLIST,
  validateIdentifier,
} from '@carcheck/shared';
import { analyzeVehicleRisk } from '../src/engine/riskEngine';

describe('Risk Scoring Engine & Negotiation Calculator', () => {
  it('flags UK odometer rollback (clocking) as CRITICAL risk and recommends walking away', () => {
    const result = analyzeVehicleRisk({
      region: 'UK',
      specs: { make: 'VW', model: 'Golf', year: 2016, motStatus: 'Valid' },
      motHistory: [
        {
          completedDate: '2026-02-15',
          testResult: 'PASSED',
          odometerValue: 64200,
          odometerUnit: 'mi',
          advisories: ['Rear subframe corroded'],
          failures: [],
        },
        {
          completedDate: '2025-02-10',
          testResult: 'FAILED',
          odometerValue: 91450,
          odometerUnit: 'mi',
          advisories: ['Rear subframe corroded surface rust'],
          failures: ['Brake pads worn below limit'],
        },
      ],
      recalls: [],
      complaintSummary: [],
      totalComplaints: 0,
    });

    expect(result.risk.odometerRollbackDetected).toBe(true);
    expect(result.risk.score).toBeGreaterThanOrEqual(75);
    expect(result.risk.level).toBe('CRITICAL_RISK');
    expect(result.risk.repeatAdvisoryThemes).toContain('Structural Rust / Corrosion');
    expect(result.mileageHistory[1].anomaly).toBe('ROLLBACK');

    const negotiation = calculateNegotiationSummary({
      askingPrice: 8500,
      currency: 'GBP',
      checklistState: { eng_oil_leaks: 'MAJOR' },
      risk: result.risk,
    });
    expect(negotiation.walkAwayRecommended).toBe(true);
    expect(negotiation.suggestedOffer).toBeLessThan(8500);
  });

  it('scores US high-complaint powertrain models accurately', () => {
    const result = analyzeVehicleRisk({
      region: 'US',
      specs: { make: 'NISSAN', model: 'Altima', year: 2015 },
      motHistory: [],
      recalls: [
        {
          campaignNumber: '20V315000',
          component: 'LATCHES',
          summary: 'Hood latch corrosion',
        },
      ],
      complaintSummary: [
        {
          component: 'POWER TRAIN',
          count: 84,
          crashCount: 3,
          fireCount: 0,
          severity: 'CRITICAL',
        },
      ],
      totalComplaints: 145,
    });

    expect(result.risk.score).toBeGreaterThanOrEqual(50);
    expect(result.risk.currency).toBe('USD');
    expect(result.risk.estimatedUpcomingRepairMin).toBeGreaterThan(0);
  });

  it('contains exactly 40 inspection checklist items and validates US/UK identifiers', () => {
    expect(INSPECTION_CHECKLIST.length).toBe(40);
    expect(validateIdentifier('US', '1HGCM82633A004352').valid).toBe(true);
    expect(validateIdentifier('US', '1HGCM82633A00435I').valid).toBe(false);
    expect(validateIdentifier('UK', 'AB12 CDE').valid).toBe(true);
    expect(validateIdentifier('UK', 'AB12 CDE').normalized).toBe('AB12CDE');
  });

  it('extracts US VIN (repairing I/O/Q OCR typos) and UK plates from noisy camera text', () => {
    const usOcr = extractVehicleIdentifierFromText('MFD BY HONDA VIN: IHGCM82633AOO4352 GVWR', 'US');
    expect(usOcr.found).toBe(true);
    expect(usOcr.identifier).toBe('1HGCM82633A004352');

    const ukOcr = extractVehicleIdentifierFromText('AutoTrader 2020 Mazda REG AB12CDE Clean', 'UK');
    expect(ukOcr.found).toBe(true);
    expect(ukOcr.identifier).toBe('AB12 CDE');

    const ukPersonalized = extractVehicleIdentifierFromText(
      'AUTO TRADER LISTING - 2016 VW GOLF REG: CLOCK99 - FULL HISTORY',
      'UK'
    );
    expect(ukPersonalized.found).toBe(true);
    expect(ukPersonalized.identifier).toBe('CLOCK99');
  });
});

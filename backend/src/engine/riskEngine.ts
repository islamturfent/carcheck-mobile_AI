import {
  ComplaintCategorySummary,
  Currency,
  MileagePoint,
  MotRecord,
  RecallItem,
  Region,
  RiskAnalysis,
  RiskFlag,
  RiskLevel,
  VehicleSpecs,
} from '@carcheck/shared';

interface RiskEngineInput {
  region: Region;
  specs: VehicleSpecs;
  motHistory: MotRecord[];
  recalls: RecallItem[];
  complaintSummary: ComplaintCategorySummary[];
  totalComplaints: number;
}

interface AdvisoryThemeRule {
  theme: string;
  pattern: RegExp;
  minUsd: number;
  maxUsd: number;
  minGbp: number;
  maxGbp: number;
  scoreImpact: number;
}

const ADVISORY_THEME_RULES: AdvisoryThemeRule[] = [
  {
    theme: 'Structural Rust / Corrosion',
    pattern: /corrod|rust|subframe|sill|structural/i,
    minUsd: 600,
    maxUsd: 2200,
    minGbp: 450,
    maxGbp: 1700,
    scoreImpact: 20,
  },
  {
    theme: 'Brake Discs / Pads / Lines',
    pattern: /brake|disc|pad|caliper|hydraulic/i,
    minUsd: 300,
    maxUsd: 900,
    minGbp: 240,
    maxGbp: 720,
    scoreImpact: 10,
  },
  {
    theme: 'Suspension / Shock Absorbers / Bushings',
    pattern: /suspension|shock|spring|bush|ball joint|wishbone|drop link|strut/i,
    minUsd: 350,
    maxUsd: 1200,
    minGbp: 260,
    maxGbp: 900,
    scoreImpact: 12,
  },
  {
    theme: 'Oil / Fluid Leaks',
    pattern: /oil leak|fluid leak|coolant|steering fluid/i,
    minUsd: 350,
    maxUsd: 1400,
    minGbp: 280,
    maxGbp: 1100,
    scoreImpact: 14,
  },
  {
    theme: 'Tires / Steering Alignment',
    pattern: /tyre|tire|tread|steering rack|track rod|cv boot/i,
    minUsd: 250,
    maxUsd: 750,
    minGbp: 200,
    maxGbp: 600,
    scoreImpact: 8,
  },
  {
    theme: 'Exhaust / Emissions / DPF',
    pattern: /exhaust|emissions|catalytic|dpf|smoke/i,
    minUsd: 400,
    maxUsd: 1600,
    minGbp: 300,
    maxGbp: 1200,
    scoreImpact: 12,
  },
];

export function buildMileageHistory(motHistory: MotRecord[]): {
  mileageHistory: MileagePoint[];
  rollbackDetected: boolean;
  suspiciousJumpDetected: boolean;
} {
  // Sort ascending by date
  const sorted = [...motHistory]
    .filter((m) => m.odometerValue !== null && m.odometerValue >= 0)
    .sort((a, b) => new Date(a.completedDate).getTime() - new Date(b.completedDate).getTime());

  let rollbackDetected = false;
  let suspiciousJumpDetected = false;
  const points: MileagePoint[] = [];

  for (let i = 0; i < sorted.length; i += 1) {
    const current = sorted[i];
    const mileage = current.odometerValue ?? 0;
    let anomaly: MileagePoint['anomaly'] = null;

    if (i > 0) {
      const prev = points[i - 1];
      const delta = mileage - prev.mileage;
      const daysDiff = Math.max(
        1,
        (new Date(current.completedDate).getTime() - new Date(prev.date).getTime()) /
          (1000 * 60 * 60 * 24)
      );
      const annualizedMiles = (delta / daysDiff) * 365;

      // Ignore tiny <100 mi variance from unit conversion; flag genuine drops
      if (delta < -100) {
        anomaly = 'ROLLBACK';
        rollbackDetected = true;
      } else if (delta > 35000 && annualizedMiles > 45000) {
        anomaly = 'SUSPICIOUS_JUMP';
        suspiciousJumpDetected = true;
      }
    }

    points.push({
      date: current.completedDate.slice(0, 10),
      mileage,
      unit: current.odometerUnit,
      testResult: current.testResult,
      anomaly,
      advisoryCount: current.advisories.length,
    });
  }

  return { mileageHistory: points, rollbackDetected, suspiciousJumpDetected };
}

function classifyRiskLevel(score: number): RiskLevel {
  if (score >= 75) return 'CRITICAL_RISK';
  if (score >= 50) return 'HIGH_RISK';
  if (score >= 25) return 'MODERATE_RISK';
  return 'LOW_RISK';
}

export function analyzeVehicleRisk(input: RiskEngineInput): {
  risk: RiskAnalysis;
  mileageHistory: MileagePoint[];
} {
  const currency: Currency = input.region === 'UK' ? 'GBP' : 'USD';
  const flags: RiskFlag[] = [];
  const negotiationTips: string[] = [];
  const repeatAdvisoryThemes: string[] = [];

  let score = 8; // baseline inherent risk of any used vehicle
  let repairMin = 0;
  let repairMax = 0;

  // 1. Mileage & MOT History Analysis (UK)
  const { mileageHistory, rollbackDetected, suspiciousJumpDetected } = buildMileageHistory(
    input.motHistory
  );

  if (rollbackDetected) {
    score += 48;
    flags.push({
      code: 'ODOMETER_ROLLBACK',
      title: 'Odometer Rollback Detected (Clocking Risk)',
      description:
        'Recorded mileage decreased between consecutive official inspections. Verify service invoices or walk away.',
      severity: 'CRITICAL',
      scoreImpact: 48,
    });
    negotiationTips.push(
      'Do NOT buy unless the seller provides official DVSA correction paperwork for the mileage drop.'
    );
  } else if (suspiciousJumpDetected) {
    score += 12;
    flags.push({
      code: 'HIGH_ANNUAL_MILEAGE',
      title: 'Unusually High Annual Mileage Spike',
      description:
        'A sharp mileage spike (>35,000 mi/year) suggests possible fleet, rideshare, or commercial use.',
      severity: 'WARNING',
      scoreImpact: 12,
    });
    negotiationTips.push(
      'Ask for full fleet/service records—high annual usage accelerates clutch, turbo, and suspension wear.'
    );
  }

  if (input.motHistory.length > 0) {
    const failedMots = input.motHistory.filter((m) => m.testResult === 'FAILED');
    const failRate = failedMots.length / input.motHistory.length;

    if (failedMots.length >= 2 || failRate >= 0.4) {
      const impact = Math.min(18, 6 + failedMots.length * 4);
      score += impact;
      flags.push({
        code: 'FREQUENT_MOT_FAILURES',
        title: `Frequent Inspection Failures (${failedMots.length} of ${input.motHistory.length} tests)`,
        description:
          'Repeated MOT failures often indicate reactive/deferred maintenance rather than preventative care.',
        severity: failedMots.length >= 3 ? 'CRITICAL' : 'WARNING',
        scoreImpact: impact,
      });
      negotiationTips.push(
        `Cite the ${failedMots.length} previous MOT failures to ask for workshop receipts proving repairs were done properly.`
      );
    }

    // Check repeat advisory patterns across recent MOTs
    const recentMots = [...input.motHistory]
      .sort((a, b) => new Date(b.completedDate).getTime() - new Date(a.completedDate).getTime())
      .slice(0, 4);

    const allRecentNotes = recentMots.flatMap((m) => [...m.advisories, ...m.failures]);

    for (const rule of ADVISORY_THEME_RULES) {
      const matchingNotes = allRecentNotes.filter((txt) => rule.pattern.test(txt));
      if (matchingNotes.length >= 2) {
        repeatAdvisoryThemes.push(rule.theme);
        const minCost = currency === 'GBP' ? rule.minGbp : rule.minUsd;
        const maxCost = currency === 'GBP' ? rule.maxGbp : rule.maxUsd;
        repairMin += minCost;
        repairMax += maxCost;
        score += rule.scoreImpact;

        flags.push({
          code: `REPEAT_${rule.theme.toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`,
          title: `Recurring Issue: ${rule.theme}`,
          description: `Mentioned ${matchingNotes.length} times across recent MOT inspections (e.g., "${matchingNotes[0]}").`,
          severity: rule.scoreImpact >= 15 ? 'CRITICAL' : 'WARNING',
          scoreImpact: rule.scoreImpact,
          estimatedRepairMin: minCost,
          estimatedRepairMax: maxCost,
        });
        negotiationTips.push(
          `Use recurring "${rule.theme}" advisories to negotiate ${currency === 'GBP' ? '£' : '$'}${minCost}–${maxCost} off the asking price.`
        );
      }
    }

    // Check expired MOT or untaxed status
    if (input.specs.motStatus && /not valid|expired/i.test(input.specs.motStatus)) {
      score += 15;
      flags.push({
        code: 'MOT_EXPIRED',
        title: 'MOT Status Invalid or Expired',
        description: 'Vehicle does not currently hold a valid MOT certificate.',
        severity: 'CRITICAL',
        scoreImpact: 15,
      });
      negotiationTips.push('Insist the seller puts a fresh 12-month MOT on the car before handover.');
    }
  }

  // 2. Recalls Analysis (US)
  if (input.recalls.length > 0) {
    const impact = Math.min(20, 5 + input.recalls.length * 4);
    score += impact;
    flags.push({
      code: 'SAFETY_RECALLS',
      title: `${input.recalls.length} Official Safety Recall${input.recalls.length > 1 ? 's' : ''} for This Model`,
      description: `Top recall component: ${input.recalls[0].component}. Verify with a franchised dealer whether remedies were completed.`,
      severity: input.recalls.length >= 3 ? 'CRITICAL' : 'WARNING',
      scoreImpact: impact,
    });
    negotiationTips.push(
      'Ask the seller for dealer recall completion paperwork—recall repairs are free at brand dealers, but uncompleted ones mean downtime.'
    );
  }

  // 3. Chronic Owner Complaint Analysis (US NHTSA)
  if (input.totalComplaints > 0) {
    const highRiskComponents = input.complaintSummary.filter(
      (c) =>
        /ENGINE|POWER TRAIN|TRANSMISSION|AIR BAG|BRAKE|ELECTRICAL/i.test(c.component) &&
        c.count >= 5
    );

    if (input.totalComplaints >= 40 || highRiskComponents.length > 0) {
      const top = highRiskComponents[0] || input.complaintSummary[0];
      const isPowertrain = /ENGINE|POWER TRAIN|TRANSMISSION/i.test(top.component);
      const minCost = isPowertrain ? 1200 : 450;
      const maxCost = isPowertrain ? 3800 : 1400;
      const crashBonus = top.crashCount > 0 ? 6 : 0;
      const fireBonus = top.fireCount > 0 ? 10 : 0;
      const impact =
        (input.totalComplaints >= 100 ? 24 : input.totalComplaints >= 40 ? 16 : 10) +
        crashBonus +
        fireBonus;

      score += impact;
      repairMin += minCost;
      repairMax += maxCost;

      flags.push({
        code: 'CHRONIC_MODEL_COMPLAINTS',
        title: `Elevated Owner Complaints (${input.totalComplaints} NHTSA filings)`,
        description: `Highest complaint cluster is "${top.component}" (${top.count} reports${
          top.crashCount > 0 ? `, ${top.crashCount} crash-linked` : ''
        }). Inspect this system thoroughly during test drive.`,
        severity: impact >= 20 || top.fireCount > 0 ? 'CRITICAL' : 'WARNING',
        scoreImpact: impact,
        estimatedRepairMin: minCost,
        estimatedRepairMax: maxCost,
      });

      negotiationTips.push(
        `This model year has ${top.count} owner complaints around ${top.component}. Ask specifically for service/replacement invoices for it.`
      );
    }
  }

  // 4. Vehicle Age Risk Adjustment
  const currentYear = new Date().getFullYear();
  if (input.specs.year && currentYear - input.specs.year >= 10) {
    const age = currentYear - input.specs.year;
    score += 8;
    const minCost = currency === 'GBP' ? 250 : 350;
    const maxCost = currency === 'GBP' ? 750 : 950;
    repairMin += minCost;
    repairMax += maxCost;
    flags.push({
      code: 'VEHICLE_AGE_WEAR',
      title: `Age-Related Maintenance Buffer (${age} years old)`,
      description:
        'Vehicles 10+ years old commonly require timing belt/chain checks, rubber bushing renewal, and fluid flushes.',
      severity: 'INFO',
      scoreImpact: 8,
      estimatedRepairMin: minCost,
      estimatedRepairMax: maxCost,
    });
  }

  if (flags.length === 0) {
    flags.push({
      code: 'CLEAN_HISTORY_BASELINE',
      title: 'No Major Red Flags in Public Records',
      description:
        'Official records show no severe anomalies. Still complete the 40-point physical inspection and test drive.',
      severity: 'INFO',
      scoreImpact: 0,
    });
    negotiationTips.push(
      'Public records look clean—focus on tire tread, brake wear, and service history to find fair negotiation room.'
    );
  }

  const finalScore = Math.max(0, Math.min(100, Math.round(score)));
  const level = classifyRiskLevel(finalScore);

  const headlineMap: Record<RiskLevel, string> = {
    LOW_RISK: 'Solid History — Proceed to Physical Inspection',
    MODERATE_RISK: 'Inspect Carefully — Factor Repairs Into Offer',
    HIGH_RISK: 'High Risk Signals — Strong Negotiation or PPI Required',
    CRITICAL_RISK: 'Critical Red Flags — Walk Away Unless Proven Otherwise',
  };

  return {
    mileageHistory,
    risk: {
      score: finalScore,
      level,
      headline: headlineMap[level],
      flags: flags.sort((a, b) => b.scoreImpact - a.scoreImpact),
      estimatedUpcomingRepairMin: repairMin,
      estimatedUpcomingRepairMax: repairMax,
      currency,
      negotiationTips,
      odometerRollbackDetected: rollbackDetected,
      repeatAdvisoryThemes,
    },
  };
}

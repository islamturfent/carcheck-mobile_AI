export type Region = 'US' | 'UK';
export type Currency = 'USD' | 'GBP';

export type RiskLevel = 'LOW_RISK' | 'MODERATE_RISK' | 'HIGH_RISK' | 'CRITICAL_RISK';
export type Severity = 'INFO' | 'WARNING' | 'CRITICAL';
export type DataSourceMode = 'LIVE_GOV_API' | 'DEMO_SANDBOX' | 'CACHED_GOV_API';

export interface VehicleSpecs {
  make: string;
  model: string;
  year: number | null;
  trim?: string | null;
  bodyClass?: string | null;
  fuelType?: string | null;
  engineSize?: string | null;
  transmission?: string | null;
  driveType?: string | null;
  color?: string | null;
  doors?: string | null;
  plantCountry?: string | null;
  taxStatus?: string | null;
  motStatus?: string | null;
  motExpiryDate?: string | null;
  co2Emissions?: number | null;
}

export interface MileagePoint {
  date: string;
  mileage: number;
  unit: 'mi' | 'km';
  testResult: 'PASSED' | 'FAILED' | 'RECORDED';
  anomaly?: 'ROLLBACK' | 'SUSPICIOUS_JUMP' | null;
  advisoryCount?: number;
}

export interface MotRecord {
  completedDate: string;
  testResult: 'PASSED' | 'FAILED';
  expiryDate?: string | null;
  odometerValue: number | null;
  odometerUnit: 'mi' | 'km';
  advisories: string[];
  failures: string[];
}

export interface RecallItem {
  campaignNumber: string;
  component: string;
  summary: string;
  consequence?: string;
  remedy?: string;
  reportDate?: string;
}

export interface ComplaintCategorySummary {
  component: string;
  count: number;
  crashCount: number;
  fireCount: number;
  severity: Severity;
  sampleSummary?: string;
}

export interface RiskFlag {
  code: string;
  title: string;
  description: string;
  severity: Severity;
  scoreImpact: number;
  estimatedRepairMin?: number;
  estimatedRepairMax?: number;
}

export interface RiskAnalysis {
  score: number; // 0 (safest) to 100 (highest risk)
  level: RiskLevel;
  headline: string;
  flags: RiskFlag[];
  estimatedUpcomingRepairMin: number;
  estimatedUpcomingRepairMax: number;
  currency: Currency;
  negotiationTips: string[];
  odometerRollbackDetected: boolean;
  repeatAdvisoryThemes: string[];
}

export interface VehicleReport {
  lookupId: string;
  region: Region;
  identifier: string;
  normalizedIdentifier: string;
  dataSource: DataSourceMode;
  fetchedAt: string;
  cached: boolean;
  specs: VehicleSpecs;
  risk: RiskAnalysis;
  mileageHistory: MileagePoint[];
  motHistory: MotRecord[];
  recalls: RecallItem[];
  complaintSummary: ComplaintCategorySummary[];
  totalComplaints: number;
  disclaimer: string;
  sourceAttribution: {
    name: string;
    url: string;
  }[];
}

export type ChecklistCategory =
  | 'EXTERIOR'
  | 'ENGINE'
  | 'CHASSIS_TIRES'
  | 'INTERIOR'
  | 'TEST_DRIVE'
  | 'DOCUMENTS';

export type CheckStatus = 'UNCHECKED' | 'PASS' | 'MINOR' | 'MAJOR';

export interface ChecklistItemDef {
  id: string;
  category: ChecklistCategory;
  title: string;
  hint: string;
  minorCostUsd: number;
  majorCostUsd: number;
  minorCostGbp: number;
  majorCostGbp: number;
  safetyCritical?: boolean;
}

export interface NegotiationSummary {
  askingPrice: number;
  currency: Currency;
  checkedCount: number;
  totalItems: number;
  passCount: number;
  minorCount: number;
  majorCount: number;
  safetyIssuesCount: number;
  inspectionDefectCost: number;
  riskHistoryBuffer: number;
  totalRecommendedDeduction: number;
  suggestedOffer: number;
  walkAwayRecommended: boolean;
  walkAwayReason?: string;
}

export interface InspectionRecord {
  id: string;
  deviceId: string;
  lookupId: string;
  region: Region;
  identifier: string;
  vehicleLabel: string;
  riskScore: number;
  riskLevel: RiskLevel;
  askingPrice: number;
  currency: Currency;
  checklistState: Record<string, CheckStatus>;
  notes: string;
  negotiation: NegotiationSummary;
  createdAt: string;
  updatedAt: string;
}

export interface EntitlementStatus {
  deviceId: string;
  hasActivePass: boolean;
  passExpiresAt: string | null;
  dailyFreeLimit: number;
  dailyFreeUsed: number;
  dailyFreeRemaining: number;
  rewardedCredits: number;
  totalLookupsAvailable: number; // -1 if unlimited
  adsRemoved: boolean;
  canUnlockDeepReport: boolean;
}

export interface AffiliateOffer {
  id: string;
  region: Region;
  category: 'HISTORY_CHECK' | 'INSURANCE' | 'FINANCE';
  title: string;
  subtitle: string;
  ctaText: string;
  partnerName: string;
  urlTemplate: string;
  badge?: string;
}

export interface MonetizationConfig {
  admob: {
    usingTestIds: boolean;
    androidBannerUnitId: string;
    iosBannerUnitId: string;
    androidRewardedUnitId: string;
    iosRewardedUnitId: string;
  };
  pass: {
    productId: string;
    durationDays: number;
    priceUsd: string;
    priceGbp: string;
    title: string;
    benefits: string[];
  };
  affiliates: Record<Region, AffiliateOffer[]>;
}

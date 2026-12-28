import {
  ComplaintCategorySummary,
  DataSourceMode,
  MotRecord,
  RecallItem,
  Region,
  VehicleSpecs,
} from '@carcheck/shared';

export interface ProviderLookupResult {
  region: Region;
  identifier: string;
  normalizedIdentifier: string;
  dataSource: DataSourceMode;
  specs: VehicleSpecs;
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

export interface VehicleProvider {
  region: Region;
  lookup(normalizedIdentifier: string): Promise<ProviderLookupResult>;
}

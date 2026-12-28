import { ComplaintCategorySummary, RecallItem, Severity, VehicleSpecs } from '@carcheck/shared';
import { ProviderLookupResult, VehicleProvider } from './types';

interface NhtsaVpicResult {
  Make?: string;
  Model?: string;
  ModelYear?: string;
  Trim?: string;
  BodyClass?: string;
  FuelTypePrimary?: string;
  DisplacementL?: string;
  EngineCylinders?: string;
  TransmissionStyle?: string;
  DriveType?: string;
  Doors?: string;
  PlantCountry?: string;
  ErrorCode?: string;
  ErrorText?: string;
}

interface NhtsaRecallRaw {
  NHTSACampaignNumber?: string;
  Component?: string;
  Summary?: string;
  Consequence?: string;
  Remedy?: string;
  ReportReceivedDate?: string;
}

interface NhtsaComplaintRaw {
  components?: string;
  summary?: string;
  crash?: boolean;
  fire?: boolean;
}

const US_DISCLAIMER =
  'CarCheck is an independent tool and is NOT affiliated with, endorsed by, or an official app of NHTSA or the U.S. Department of Transportation. Data is aggregated from public NHTSA datasets for informational purposes only and does not replace a pre-purchase mechanical inspection.';

const US_SOURCES = [
  { name: 'NHTSA vPIC VIN Decoder API', url: 'https://vpic.nhtsa.dot.gov/api/' },
  { name: 'NHTSA Recalls & Complaints API', url: 'https://www.nhtsa.gov/nhtsa-datasets-and-apis' },
];

function buildUsDemoVehicle(vin: string): ProviderLookupResult | null {
  if (vin === 'DEMO1CLEAN0000001') {
    return {
      region: 'US',
      identifier: vin,
      normalizedIdentifier: vin,
      dataSource: 'DEMO_SANDBOX',
      specs: {
        make: 'TOYOTA',
        model: 'Camry',
        year: 2021,
        trim: 'SE',
        bodyClass: 'Sedan/Saloon',
        fuelType: 'Gasoline',
        engineSize: '2.5L 4-Cyl',
        transmission: 'Automatic (8-Speed)',
        driveType: 'FWD',
        doors: '4',
        plantCountry: 'UNITED STATES (USA)',
      },
      motHistory: [],
      recalls: [],
      complaintSummary: [
        {
          component: 'ELECTRICAL SYSTEM',
          count: 3,
          crashCount: 0,
          fireCount: 0,
          severity: 'INFO',
          sampleSummary: 'Infotainment screen occasionally reboots after software update.',
        },
      ],
      totalComplaints: 3,
      disclaimer: `${US_DISCLAIMER} (Demo sandbox sample vehicle.)`,
      sourceAttribution: US_SOURCES,
    };
  }

  if (vin === 'DEMO2RISKY0000002') {
    return {
      region: 'US',
      identifier: vin,
      normalizedIdentifier: vin,
      dataSource: 'DEMO_SANDBOX',
      specs: {
        make: 'NISSAN',
        model: 'Altima',
        year: 2015,
        trim: '2.5 SV',
        bodyClass: 'Sedan/Saloon',
        fuelType: 'Gasoline',
        engineSize: '2.5L 4-Cyl',
        transmission: 'CVT',
        driveType: 'FWD',
        doors: '4',
        plantCountry: 'UNITED STATES (USA)',
      },
      motHistory: [],
      recalls: [
        {
          campaignNumber: '20V315000',
          component: 'LATCHES/LOCKS/LINKAGES',
          summary: 'Secondary hood latch may corrode and fail to hold the hood closed.',
          consequence: 'Hood may open unexpectedly while driving, obstructing driver view.',
          remedy: 'Dealers will replace the secondary hood latch free of charge.',
          reportDate: '2020-05-28',
        },
        {
          campaignNumber: '16V244000',
          component: 'AIR BAGS',
          summary: 'Occupant Classification System may misclassify front passenger seat.',
          consequence: 'Front passenger airbag may fail to deploy in a crash.',
          remedy: 'Dealers will reprogram or replace the OCS sensor.',
          reportDate: '2016-04-26',
        },
      ],
      complaintSummary: [
        {
          component: 'POWER TRAIN',
          count: 84,
          crashCount: 3,
          fireCount: 0,
          severity: 'CRITICAL',
          sampleSummary: 'CVT transmission juddering and losing acceleration power on highway merge.',
        },
        {
          component: 'EXTERIOR LIGHTING',
          count: 42,
          crashCount: 1,
          fireCount: 0,
          severity: 'WARNING',
          sampleSummary: 'Low-beam headlights dim severely due to reflector delamination.',
        },
        {
          component: 'ENGINE',
          count: 19,
          crashCount: 0,
          fireCount: 0,
          severity: 'WARNING',
          sampleSummary: 'Catalytic converter efficiency code and intermittent stalling.',
        },
      ],
      totalComplaints: 145,
      disclaimer: `${US_DISCLAIMER} (Demo sandbox sample vehicle.)`,
      sourceAttribution: US_SOURCES,
    };
  }

  return null;
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 8000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json', 'User-Agent': 'CarCheck-App/1.0' },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${url}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

function summarizeComplaints(raw: NhtsaComplaintRaw[]): ComplaintCategorySummary[] {
  const map = new Map<
    string,
    { count: number; crashCount: number; fireCount: number; sampleSummary?: string }
  >();

  for (const item of raw) {
    const comp = (item.components || 'OTHER / UNSPECIFIED').split(',')[0].trim().toUpperCase();
    const existing = map.get(comp) || {
      count: 0,
      crashCount: 0,
      fireCount: 0,
      sampleSummary: item.summary?.slice(0, 180),
    };
    existing.count += 1;
    if (item.crash) existing.crashCount += 1;
    if (item.fire) existing.fireCount += 1;
    if (!existing.sampleSummary && item.summary) {
      existing.sampleSummary = item.summary.slice(0, 180);
    }
    map.set(comp, existing);
  }

  return [...map.entries()]
    .map(([component, stats]) => {
      let severity: Severity = 'INFO';
      if (stats.fireCount > 0 || stats.crashCount >= 2 || stats.count >= 25) {
        severity = 'CRITICAL';
      } else if (stats.count >= 8 || stats.crashCount >= 1) {
        severity = 'WARNING';
      }
      return {
        component,
        count: stats.count,
        crashCount: stats.crashCount,
        fireCount: stats.fireCount,
        severity,
        sampleSummary: stats.sampleSummary,
      };
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);
}

export class UsNhtsaProvider implements VehicleProvider {
  region = 'US' as const;

  async lookup(normalizedVin: string): Promise<ProviderLookupResult> {
    const demo = buildUsDemoVehicle(normalizedVin);
    if (demo) return demo;

    // 1. Decode VIN via official free NHTSA vPIC API
    const vpicUrl = `https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValuesExtended/${encodeURIComponent(
      normalizedVin
    )}?format=json`;

    const vpicData = await fetchJsonWithTimeout<{ Results?: NhtsaVpicResult[] }>(vpicUrl);
    const row = vpicData.Results?.[0];

    if (!row || !row.Make || !row.ModelYear) {
      throw new Error(
        `Could not decode VIN ${normalizedVin} from NHTSA. Please double-check all 17 characters.`
      );
    }

    const year = Number(row.ModelYear) || null;
    const engineParts = [
      row.DisplacementL ? `${Number(row.DisplacementL).toFixed(1)}L` : null,
      row.EngineCylinders ? `${row.EngineCylinders}-Cyl` : null,
    ].filter(Boolean);

    const specs: VehicleSpecs = {
      make: row.Make.trim(),
      model: (row.Model || 'Unknown Model').trim(),
      year,
      trim: row.Trim || null,
      bodyClass: row.BodyClass || null,
      fuelType: row.FuelTypePrimary || null,
      engineSize: engineParts.length > 0 ? engineParts.join(' ') : null,
      transmission: row.TransmissionStyle || null,
      driveType: row.DriveType || null,
      doors: row.Doors || null,
      plantCountry: row.PlantCountry || null,
    };

    // 2. Fetch Recalls & Complaints in parallel when make/model/year are known
    let recalls: RecallItem[] = [];
    let complaintSummary: ComplaintCategorySummary[] = [];
    let totalComplaints = 0;

    if (specs.make && specs.model && specs.year) {
      const qs = `make=${encodeURIComponent(specs.make)}&model=${encodeURIComponent(
        specs.model
      )}&modelYear=${encodeURIComponent(String(specs.year))}`;

      const [recallsRes, complaintsRes] = await Promise.allSettled([
        fetchJsonWithTimeout<{ results?: NhtsaRecallRaw[] }>(
          `https://api.nhtsa.gov/recalls/recallsByVehicle?${qs}`
        ),
        fetchJsonWithTimeout<{ results?: NhtsaComplaintRaw[] }>(
          `https://api.nhtsa.gov/complaints/complaintsByVehicle?${qs}`
        ),
      ]);

      if (recallsRes.status === 'fulfilled' && Array.isArray(recallsRes.value.results)) {
        recalls = recallsRes.value.results.slice(0, 12).map((r) => ({
          campaignNumber: r.NHTSACampaignNumber || 'N/A',
          component: r.Component || 'General',
          summary: r.Summary || 'Recall issued for this vehicle.',
          consequence: r.Consequence,
          remedy: r.Remedy,
          reportDate: r.ReportReceivedDate,
        }));
      }

      if (complaintsRes.status === 'fulfilled' && Array.isArray(complaintsRes.value.results)) {
        totalComplaints = complaintsRes.value.results.length;
        complaintSummary = summarizeComplaints(complaintsRes.value.results);
      }
    }

    return {
      region: 'US',
      identifier: normalizedVin,
      normalizedIdentifier: normalizedVin,
      dataSource: 'LIVE_GOV_API',
      specs,
      motHistory: [],
      recalls,
      complaintSummary,
      totalComplaints,
      disclaimer: US_DISCLAIMER,
      sourceAttribution: US_SOURCES,
    };
  }
}

import { formatUkPlate, MotRecord, VehicleSpecs } from '@carcheck/shared';
import { config } from '../config';
import { ProviderLookupResult, VehicleProvider } from './types';

const UK_DISCLAIMER =
  'CarCheck is an independent tool and is NOT affiliated with, endorsed by, or an official app of DVSA or DVLA. MOT and vehicle tax data is sourced from UK public sector datasets (Open Government Licence v3.0) for informational use only.';

const UK_SOURCES = [
  { name: 'DVSA MOT History API', url: 'https://documentation.history.mot.api.gov.uk/' },
  {
    name: 'DVLA Vehicle Enquiry Service',
    url: 'https://developer-portal.driver-vehicle-licensing.api.gov.uk/',
  },
];

interface DvsaMotComment {
  text: string;
  type: string;
}

interface DvsaMotTest {
  completedDate: string;
  testResult: string;
  expiryDate?: string;
  odometerValue?: string | number;
  odometerUnit?: string;
  defects?: DvsaMotComment[];
  rfrAndComments?: DvsaMotComment[];
}

interface DvsaVehicleResponse {
  registration?: string;
  make?: string;
  model?: string;
  firstUsedDate?: string;
  fuelType?: string;
  primaryColour?: string;
  engineSize?: string;
  motTests?: DvsaMotTest[];
}

interface DvlaVehicleResponse {
  taxStatus?: string;
  motStatus?: string;
  motExpiryDate?: string;
  co2Emissions?: number;
  engineCapacity?: number;
  colour?: string;
  yearOfManufacture?: number;
  make?: string;
  fuelType?: string;
}

function buildUkSandboxVehicle(plate: string): ProviderLookupResult {
  const formatted = formatUkPlate(plate);

  if (plate === 'CLOCK99') {
    return {
      region: 'UK',
      identifier: formatted,
      normalizedIdentifier: plate,
      dataSource: 'DEMO_SANDBOX',
      specs: {
        make: 'VOLKSWAGEN',
        model: 'Golf 1.6 TDI Match',
        year: 2016,
        fuelType: 'Diesel',
        engineSize: '1598 cc',
        color: 'SILVER',
        taxStatus: 'Taxed',
        motStatus: 'Valid',
        motExpiryDate: '2027-02-14',
        co2Emissions: 103,
      },
      motHistory: [
        {
          completedDate: '2026-02-15',
          testResult: 'PASSED',
          expiryDate: '2027-02-14',
          odometerValue: 64200,
          odometerUnit: 'mi',
          advisories: [
            'Nearside rear brake disc worn, pitted or scored',
            'Rear subframe corroded but not seriously weakened',
            'Oil leak, but not excessive',
          ],
          failures: [],
        },
        {
          completedDate: '2025-02-10',
          testResult: 'FAILED',
          odometerValue: 91450,
          odometerUnit: 'mi',
          advisories: [
            'Rear subframe corroded surface rust',
            'Offside front suspension arm pin or bush worn',
          ],
          failures: [
            'Offside front brake pad(s) less than 1.5 mm thick',
            'Exhaust emissions exceed manufacturer specified limit',
          ],
        },
        {
          completedDate: '2024-02-12',
          testResult: 'PASSED',
          expiryDate: '2025-02-11',
          odometerValue: 78300,
          odometerUnit: 'mi',
          advisories: ['Oil leak around sump pan', 'Front brake discs slightly worn'],
          failures: [],
        },
        {
          completedDate: '2023-02-11',
          testResult: 'PASSED',
          expiryDate: '2024-02-10',
          odometerValue: 63900,
          odometerUnit: 'mi',
          advisories: [],
          failures: [],
        },
      ],
      recalls: [],
      complaintSummary: [],
      totalComplaints: 0,
      disclaimer: `${UK_DISCLAIMER} (Demo sandbox data—add free DVSA_API_KEY in backend/.env for live UK plates.)`,
      sourceAttribution: UK_SOURCES,
    };
  }

  if (plate === 'WARN20') {
    return {
      region: 'UK',
      identifier: formatted,
      normalizedIdentifier: plate,
      dataSource: 'DEMO_SANDBOX',
      specs: {
        make: 'FORD',
        model: 'Focus 1.0 EcoBoost Titanium',
        year: 2017,
        fuelType: 'Petrol',
        engineSize: '998 cc',
        color: 'BLUE',
        taxStatus: 'Taxed',
        motStatus: 'Valid',
        motExpiryDate: '2027-05-01',
        co2Emissions: 108,
      },
      motHistory: [
        {
          completedDate: '2026-05-02',
          testResult: 'PASSED',
          expiryDate: '2027-05-01',
          odometerValue: 72400,
          odometerUnit: 'mi',
          advisories: [
            'Front shock absorbers have light misting of oil',
            'Nearside front tyre worn close to legal limit on inner edge',
            'Front brake pads wearing thin',
          ],
          failures: [],
        },
        {
          completedDate: '2025-04-28',
          testResult: 'FAILED',
          odometerValue: 61800,
          odometerUnit: 'mi',
          advisories: [
            'Suspension arm pin or bush worn but not resulting in excessive movement',
            'Front brake discs slightly lipped',
          ],
          failures: ['Nearside front coil spring fractured'],
        },
        {
          completedDate: '2024-04-29',
          testResult: 'PASSED',
          expiryDate: '2025-04-28',
          odometerValue: 51200,
          odometerUnit: 'mi',
          advisories: ['Rear tyres perished slightly'],
          failures: [],
        },
      ],
      recalls: [],
      complaintSummary: [],
      totalComplaints: 0,
      disclaimer: `${UK_DISCLAIMER} (Demo sandbox data—add free DVSA_API_KEY in backend/.env for live UK plates.)`,
      sourceAttribution: UK_SOURCES,
    };
  }

  // Default clean UK sample (e.g. AB12CDE or any plate while DVSA keys are not configured)
  return {
    region: 'UK',
    identifier: formatted,
    normalizedIdentifier: plate,
    dataSource: 'DEMO_SANDBOX',
    specs: {
      make: 'MAZDA',
      model: 'CX-5 2.0 Skyactiv-G Sport',
      year: 2020,
      fuelType: 'Petrol',
      engineSize: '1998 cc',
      color: 'SOUL RED',
      taxStatus: 'Taxed',
      motStatus: 'Valid',
      motExpiryDate: '2027-09-18',
      co2Emissions: 146,
    },
    motHistory: [
      {
        completedDate: '2026-09-19',
        testResult: 'PASSED',
        expiryDate: '2027-09-18',
        odometerValue: 44120,
        odometerUnit: 'mi',
        advisories: ['Nearside rear tyre approaching 3mm tread'],
        failures: [],
      },
      {
        completedDate: '2025-09-16',
        testResult: 'PASSED',
        expiryDate: '2026-09-18',
        odometerValue: 35890,
        odometerUnit: 'mi',
        advisories: [],
        failures: [],
      },
      {
        completedDate: '2024-09-14',
        testResult: 'PASSED',
        expiryDate: '2025-09-18',
        odometerValue: 26410,
        odometerUnit: 'mi',
        advisories: [],
        failures: [],
      },
    ],
    recalls: [],
    complaintSummary: [],
    totalComplaints: 0,
    disclaimer: `${UK_DISCLAIMER} (Demo sandbox data—add free DVSA_API_KEY in backend/.env for live UK plates.)`,
    sourceAttribution: UK_SOURCES,
  };
}

let cachedDvsaToken: { token: string; expiresAt: number } | null = null;

async function getDvsaBearerToken(): Promise<string> {
  if (cachedDvsaToken && Date.now() < cachedDvsaToken.expiresAt) {
    return cachedDvsaToken.token;
  }

  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: config.dvsa.clientId,
    client_secret: config.dvsa.clientSecret,
    scope: config.dvsa.scopeUrl,
  });

  const res = await fetch(config.dvsa.tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!res.ok) {
    throw new Error(`DVSA OAuth token request failed with HTTP ${res.status}`);
  }

  const json = (await res.json()) as { access_token: string; expires_in?: number };
  const ttlSec = Math.max(60, (json.expires_in ?? 3600) - 60);
  cachedDvsaToken = {
    token: json.access_token,
    expiresAt: Date.now() + ttlSec * 1000,
  };
  return json.access_token;
}

export class UkDvsaProvider implements VehicleProvider {
  region = 'UK' as const;

  private isLiveConfigured(): boolean {
    return Boolean(
      config.dvsa.apiKey &&
        config.dvsa.clientId &&
        config.dvsa.clientSecret &&
        config.dvsa.tokenUrl
    );
  }

  async lookup(normalizedPlate: string): Promise<ProviderLookupResult> {
    // Allow demo plates at any time, or fall back to sandbox when DVSA credentials are not configured yet
    if (
      normalizedPlate === 'CLOCK99' ||
      normalizedPlate === 'WARN20' ||
      normalizedPlate === 'AB12CDE' ||
      !this.isLiveConfigured()
    ) {
      return buildUkSandboxVehicle(normalizedPlate);
    }

    const token = await getDvsaBearerToken();

    const [dvsaRes, dvlaRes] = await Promise.allSettled([
      fetch(
        `https://history.mot.api.gov.uk/v1/trade/vehicles/registration/${encodeURIComponent(
          normalizedPlate
        )}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'X-API-Key': config.dvsa.apiKey,
            Accept: 'application/json',
          },
        }
      ),
      config.dvla.apiKey
        ? fetch(
            'https://driver-vehicle-licensing.api.gov.uk/vehicle-enquiry/v1/vehicles',
            {
              method: 'POST',
              headers: {
                'x-api-key': config.dvla.apiKey,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ registrationNumber: normalizedPlate }),
            }
          )
        : Promise.reject(new Error('DVLA API key not configured')),
    ]);

    if (dvsaRes.status !== 'fulfilled' || !dvsaRes.value.ok) {
      const code = dvsaRes.status === 'fulfilled' ? dvsaRes.value.status : 500;
      throw new Error(`UK DVSA lookup failed (HTTP ${code}) for plate ${normalizedPlate}.`);
    }

    const dvsaData = (await dvsaRes.value.json()) as DvsaVehicleResponse;
    let dvlaData: DvlaVehicleResponse | null = null;
    if (dvlaRes.status === 'fulfilled' && dvlaRes.value.ok) {
      dvlaData = (await dvlaRes.value.json()) as DvlaVehicleResponse;
    }

    const yearFromDate = dvsaData.firstUsedDate
      ? Number(dvsaData.firstUsedDate.slice(0, 4))
      : null;

    const specs: VehicleSpecs = {
      make: dvsaData.make || dvlaData?.make || 'Unknown',
      model: dvsaData.model || 'Unknown',
      year: dvlaData?.yearOfManufacture || yearFromDate,
      fuelType: dvsaData.fuelType || dvlaData?.fuelType || null,
      engineSize: dvlaData?.engineCapacity
        ? `${dvlaData.engineCapacity} cc`
        : dvsaData.engineSize
          ? `${dvsaData.engineSize} cc`
          : null,
      color: dvsaData.primaryColour || dvlaData?.colour || null,
      taxStatus: dvlaData?.taxStatus || null,
      motStatus: dvlaData?.motStatus || null,
      motExpiryDate: dvlaData?.motExpiryDate || dvsaData.motTests?.[0]?.expiryDate || null,
      co2Emissions: dvlaData?.co2Emissions ?? null,
    };

    const motHistory: MotRecord[] = (dvsaData.motTests || []).map((t) => {
      const comments = t.defects || t.rfrAndComments || [];
      const advisories = comments
        .filter((c) => /ADVISORY|MINOR/i.test(c.type))
        .map((c) => c.text);
      const failures = comments
        .filter((c) => /FAIL|MAJOR|DANGEROUS|PRS/i.test(c.type))
        .map((c) => c.text);

      return {
        completedDate: t.completedDate,
        testResult: t.testResult === 'PASSED' ? 'PASSED' : 'FAILED',
        expiryDate: t.expiryDate || null,
        odometerValue: t.odometerValue !== undefined ? Number(t.odometerValue) : null,
        odometerUnit: t.odometerUnit === 'km' ? 'km' : 'mi',
        advisories,
        failures,
      };
    });

    return {
      region: 'UK',
      identifier: formatUkPlate(normalizedPlate),
      normalizedIdentifier: normalizedPlate,
      dataSource: 'LIVE_GOV_API',
      specs,
      motHistory,
      recalls: [],
      complaintSummary: [],
      totalComplaints: 0,
      disclaimer: UK_DISCLAIMER,
      sourceAttribution: UK_SOURCES,
    };
  }
}

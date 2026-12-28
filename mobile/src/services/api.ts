import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import {
  CheckStatus,
  EntitlementStatus,
  InspectionRecord,
  MonetizationConfig,
  OcrExtractionResult,
  Region,
  VehicleReport,
} from '@carcheck/shared';

const DEVICE_ID_KEY = 'carcheck_device_id_v1';

// Android emulator maps localhost -> 10.0.2.2; Web & iOS simulator use localhost.
// For a physical phone on Wi-Fi, set EXPO_PUBLIC_API_URL=http://<YOUR_LAN_IP>:4000
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  (Platform.OS === 'android' ? 'http://10.0.2.2:4000' : 'http://localhost:4000');

let cachedDeviceId: string | null = null;

export async function getOrCreateDeviceId(): Promise<string> {
  if (cachedDeviceId) return cachedDeviceId;
  try {
    const existing = await AsyncStorage.getItem(DEVICE_ID_KEY);
    if (existing) {
      cachedDeviceId = existing;
      return existing;
    }
    const generated = `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    await AsyncStorage.setItem(DEVICE_ID_KEY, generated);
    cachedDeviceId = generated;
    return generated;
  } catch {
    cachedDeviceId = `web_${Date.now().toString(36)}`;
    return cachedDeviceId;
  }
}

export class ApiError extends Error {
  status: number;
  code?: string;
  entitlements?: EntitlementStatus;

  constructor(message: string, status: number, code?: string, entitlements?: EntitlementStatus) {
    super(message);
    this.status = status;
    this.code = code;
    this.entitlements = entitlements;
  }
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const deviceId = await getOrCreateDeviceId();
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'X-Device-Id': deviceId,
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      data.error || `Request failed (${res.status})`,
      res.status,
      data.code,
      data.entitlements
    );
  }
  return data as T;
}

export async function fetchEntitlements(): Promise<EntitlementStatus> {
  return apiFetch<EntitlementStatus>('/api/entitlements');
}

export async function fetchMonetizationConfig(): Promise<MonetizationConfig> {
  return apiFetch<MonetizationConfig>('/api/config/monetization');
}

export async function lookupVehicle(
  region: Region,
  identifier: string
): Promise<{ report: VehicleReport; entitlements: EntitlementStatus }> {
  return apiFetch('/api/vehicles/lookup', {
    method: 'POST',
    body: JSON.stringify({ region, identifier }),
  });
}

export async function claimRewardedAdCredit(): Promise<{
  granted: number;
  entitlements: EntitlementStatus;
}> {
  return apiFetch('/api/entitlements/reward', { method: 'POST' });
}

export async function activateDevHuntingPass(): Promise<{
  activated: boolean;
  entitlements: EntitlementStatus;
}> {
  return apiFetch('/api/entitlements/dev-activate-pass', { method: 'POST' });
}

export async function saveInspection(payload: {
  id?: string;
  lookupId: string;
  region: Region;
  identifier: string;
  vehicleLabel: string;
  askingPrice: number;
  checklistState: Record<string, CheckStatus>;
  notes: string;
}): Promise<InspectionRecord> {
  return apiFetch<InspectionRecord>('/api/inspections', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function listInspections(): Promise<InspectionRecord[]> {
  const res = await apiFetch<{ items: InspectionRecord[] }>('/api/inspections');
  return res.items;
}

export async function deleteInspection(id: string): Promise<void> {
  await apiFetch(`/api/inspections/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function getBuyerReportUrl(inspectionId: string): string {
  return `${API_BASE_URL}/api/inspections/${encodeURIComponent(inspectionId)}/report`;
}

export async function extractVehicleOcr(payload: {
  region: Region;
  rawText?: string;
  imageBase64?: string;
}): Promise<OcrExtractionResult & { provider: string }> {
  return apiFetch('/api/ocr/extract', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

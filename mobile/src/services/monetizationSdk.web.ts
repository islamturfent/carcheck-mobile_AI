export interface PrivacySdkStatus {
  runtimeMode: 'NATIVE_EAS' | 'EXPO_GO_OR_WEB';
  attStatus: string;
  umpConsentStatus: string;
  adMobInitialized: boolean;
}

export function getGoogleMobileAdsModule(): any | null {
  return null;
}

export async function initializePrivacyAndAds(): Promise<PrivacySdkStatus> {
  return {
    runtimeMode: 'EXPO_GO_OR_WEB',
    attStatus: 'N/A (Web Preview — iOS ATT Ready)',
    umpConsentStatus: 'Configured for EAS Native',
    adMobInitialized: false,
  };
}

export async function showNativeRewardedAd(
  _unitId: string
): Promise<'EARNED' | 'DISMISSED' | 'UNAVAILABLE'> {
  return 'UNAVAILABLE';
}

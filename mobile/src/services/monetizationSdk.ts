import { Platform } from 'react-native';

export interface PrivacySdkStatus {
  runtimeMode: 'NATIVE_EAS' | 'EXPO_GO_OR_WEB';
  attStatus: string;
  umpConsentStatus: string;
  adMobInitialized: boolean;
}

// Runtime dynamic loader so Expo Go and Web never crash on native-only modules
function tryRequire<T>(loader: () => T): T | null {
  try {
    return loader();
  } catch {
    return null;
  }
}

export function getGoogleMobileAdsModule(): any | null {
  if (Platform.OS === 'web') return null;
  return tryRequire(() => require('react-native-google-mobile-ads'));
}

/**
 * Runs the store-compliant initialization order required for US/EU/UK global mobile apps:
 * 1. iOS ATT (App Tracking Transparency) prompt on iOS 14.5+
 * 2. Google UMP (User Messaging Platform) GDPR consent check for EU/UK users
 * 3. Google Mobile Ads SDK initialization
 */
export async function initializePrivacyAndAds(): Promise<PrivacySdkStatus> {
  if (Platform.OS === 'web') {
    return {
      runtimeMode: 'EXPO_GO_OR_WEB',
      attStatus: 'N/A (Web Preview)',
      umpConsentStatus: 'Configured for EAS Native',
      adMobInitialized: false,
    };
  }

  let attStatus = 'NOT_REQUIRED';
  if (Platform.OS === 'ios') {
    const tracking = tryRequire(() => require('expo-tracking-transparency')) as any;
    if (tracking?.requestTrackingPermissionsAsync) {
      try {
        const res = await tracking.requestTrackingPermissionsAsync();
        attStatus = String(res?.status || 'UNKNOWN').toUpperCase();
      } catch {
        attStatus = 'UNAVAILABLE_IN_EXPO_GO';
      }
    }
  }

  const gma = getGoogleMobileAdsModule();
  if (!gma) {
    return {
      runtimeMode: 'EXPO_GO_OR_WEB',
      attStatus,
      umpConsentStatus: 'Ready for EAS Build',
      adMobInitialized: false,
    };
  }

  let umpConsentStatus = 'UNKNOWN';
  try {
    if (gma.AdsConsent?.requestInfoUpdate) {
      const consentInfo = await gma.AdsConsent.requestInfoUpdate();
      if (consentInfo.isConsentFormAvailable && consentInfo.status === 'REQUIRED') {
        await gma.AdsConsent.showForm();
      }
      umpConsentStatus = String(consentInfo.status || 'OBTAINED');
    }
  } catch {
    umpConsentStatus = 'BYPASSED_DEV';
  }

  let adMobInitialized = false;
  try {
    const mobileAdsFactory = gma.default || gma.mobileAds;
    if (typeof mobileAdsFactory === 'function') {
      await mobileAdsFactory().initialize();
      adMobInitialized = true;
    }
  } catch {
    adMobInitialized = false;
  }

  return {
    runtimeMode: 'NATIVE_EAS',
    attStatus,
    umpConsentStatus,
    adMobInitialized,
  };
}

/**
 * Attempts to display a real native AdMob Rewarded Ad in EAS builds.
 * Returns 'EARNED' if user finished watching, 'DISMISSED' if closed early, or 'UNAVAILABLE' in Expo Go/Web.
 */
export async function showNativeRewardedAd(
  unitId: string
): Promise<'EARNED' | 'DISMISSED' | 'UNAVAILABLE'> {
  const gma = getGoogleMobileAdsModule();
  if (!gma?.RewardedAd || !gma?.RewardedAdEventType) {
    return 'UNAVAILABLE';
  }

  return new Promise((resolve) => {
    try {
      const rewarded = gma.RewardedAd.createForAdRequest(unitId, {
        keywords: ['used cars', 'auto insurance', 'car finance', 'car history'],
      });

      let earned = false;
      const unsubLoaded = rewarded.addAdEventListener(gma.RewardedAdEventType.LOADED, () => {
        rewarded.show();
      });
      const unsubEarned = rewarded.addAdEventListener(
        gma.RewardedAdEventType.EARNED_REWARD,
        () => {
          earned = true;
        }
      );
      const unsubClosed = rewarded.addAdEventListener(gma.AdEventType.CLOSED, () => {
        cleanup();
        resolve(earned ? 'EARNED' : 'DISMISSED');
      });
      const unsubErr = rewarded.addAdEventListener(gma.AdEventType.ERROR, () => {
        cleanup();
        resolve('UNAVAILABLE');
      });

      const cleanup = () => {
        unsubLoaded?.();
        unsubEarned?.();
        unsubClosed?.();
        unsubErr?.();
      };

      rewarded.load();
    } catch {
      resolve('UNAVAILABLE');
    }
  });
}

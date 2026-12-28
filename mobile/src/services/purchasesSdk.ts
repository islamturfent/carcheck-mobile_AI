import { Platform } from 'react-native';

export interface PurchasesSdkStatus {
  mode: 'REVENUECAT_NATIVE' | 'DEV_SANDBOX_FALLBACK';
  configured: boolean;
}

function getPurchasesModule(): any | null {
  if (Platform.OS === 'web') return null;
  try {
    const mod = require('react-native-purchases');
    return mod?.default || mod;
  } catch {
    return null;
  }
}

export async function initializeRevenueCat(deviceId: string): Promise<PurchasesSdkStatus> {
  const Purchases = getPurchasesModule();
  const apiKey =
    Platform.OS === 'ios'
      ? process.env.EXPO_PUBLIC_RC_IOS_KEY
      : process.env.EXPO_PUBLIC_RC_ANDROID_KEY;

  if (!Purchases || !apiKey) {
    return { mode: 'DEV_SANDBOX_FALLBACK', configured: false };
  }

  try {
    Purchases.configure({ apiKey, appUserID: deviceId });
    return { mode: 'REVENUECAT_NATIVE', configured: true };
  } catch {
    return { mode: 'DEV_SANDBOX_FALLBACK', configured: false };
  }
}

/**
 * Triggers native App Store / Google Play purchase for `carcheck_hunting_pass_7d` via RevenueCat.
 * Returns true if handled natively, false if running in Expo Go / Web (caller falls back to dev activation).
 */
export async function purchaseNativeHuntingPass(productId: string): Promise<boolean> {
  const Purchases = getPurchasesModule();
  const apiKey =
    Platform.OS === 'ios'
      ? process.env.EXPO_PUBLIC_RC_IOS_KEY
      : process.env.EXPO_PUBLIC_RC_ANDROID_KEY;

  if (!Purchases || !apiKey) {
    return false;
  }

  const offerings = await Purchases.getOfferings();
  const pkg = offerings?.current?.availablePackages?.find(
    (p: any) => p?.product?.identifier === productId
  );

  if (pkg) {
    await Purchases.purchasePackage(pkg);
    return true;
  }

  const products = await Purchases.getProducts([productId]);
  if (products?.[0]) {
    await Purchases.purchaseStoreProduct(products[0]);
    return true;
  }

  return false;
}

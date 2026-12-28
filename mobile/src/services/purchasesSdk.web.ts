export interface PurchasesSdkStatus {
  mode: 'REVENUECAT_NATIVE' | 'DEV_SANDBOX_FALLBACK';
  configured: boolean;
}

export async function initializeRevenueCat(_deviceId: string): Promise<PurchasesSdkStatus> {
  return { mode: 'DEV_SANDBOX_FALLBACK', configured: false };
}

export async function purchaseNativeHuntingPass(_productId: string): Promise<boolean> {
  return false;
}

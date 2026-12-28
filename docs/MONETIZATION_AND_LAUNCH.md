# CarCheck — Monetization, Live API & Store Launch Playbook

## 1. Free Official Government APIs (0 Monthly Cost)
- **US NHTSA (Already LIVE out of the box!)**
  - Uses NHTSA vPIC VIN Decoder, Recalls, and Complaints APIs with **zero API key required**.
  - Test immediately with any real 17-character US VIN (e.g., `1HGCM82633A004352`).
- **UK DVSA MOT History API (Free — 1-day approval)**
  1. Apply at https://documentation.history.mot.api.gov.uk/
  2. Fill `DVSA_API_KEY`, `DVSA_CLIENT_ID`, `DVSA_CLIENT_SECRET`, `DVSA_TOKEN_URL` in `backend/.env`.
- **UK DVLA Vehicle Enquiry Service API (Free)**
  1. Apply at https://developer-portal.driver-vehicle-licensing.api.gov.uk/
  2. Fill `DVLA_API_KEY` in `backend/.env`.
- Until UK keys are added, `CLOCK99`, `WARN20`, and `AB12CDE` run in realistic `DEMO_SANDBOX` mode.

## 2. Google AdMob + GDPR (UMP) + iOS ATT Setup
1. **Never click live ads on your own device.** By default, `backend/src/config.ts` serves Google's official Test Ad Unit IDs (`ca-app-pub-3940256099942544/...`) until you set production IDs in `.env`.
2. When building native iOS/Android binaries with **Expo EAS Build**:
   ```bash
   cd mobile
   npx expo install react-native-google-mobile-ads expo-tracking-transparency
   ```
3. Add the `react-native-google-mobile-ads` config plugin with your App IDs into `mobile/app.json`.
4. **EU/UK GDPR Consent:** Request Google UMP consent (`AdsConsent.requestInfoUpdate()` + `AdsConsent.showForm()`) on first launch before initializing Mobile Ads.
5. **iOS ATT:** `NSUserTrackingUsageDescription` is already configured in `mobile/app.json`. Call `requestTrackingPermissionsAsync()` before loading personalized ads on iOS 14.5+.

## 3. RevenueCat 7-Day Hunting Pass ($6.99 / £5.99 — No Subscription Fatigue)
1. Create a **Non-Renewing Subscription** or **Consumable** product `carcheck_hunting_pass_7d` in App Store Connect and Google Play Console.
2. Connect both stores to **RevenueCat** (free up to \$2,500/month tracked revenue).
3. Point RevenueCat Webhook URL to `https://your-api-domain.com/api/webhooks/revenuecat` with `Authorization: Bearer <REVENUECAT_WEBHOOK_SECRET>`.
4. Pass the anonymous `deviceId` from `getOrCreateDeviceId()` as RevenueCat's `appUserID`.

## 4. High-Margin Affiliate Partners (\$10–\$35 per conversion)
Replace the default URLs in `backend/.env` with your affiliate tracking links:
- **US Accident / Title Check:** CarVertical Affiliate Program or Bumper (via Impact/CJ).
- **UK Full HPI / Finance / Write-Off Check:** MotorCheck / CarVertical UK / TotalCarCheck.
- **Auto Insurance Quotes:** The Zebra / Insurify (US) and Compare the Market / Confused.com (UK).

## 5. ASO Store Metadata (Ready to Paste)
- **App Name (iOS/Android):** `CarCheck: UK MOT & US VIN Risk`
- **Subtitle:** `Used Car Check, Mileage & Offer`
- **Primary Keywords:** `mot history check, vin decoder, used car inspection checklist, odometer rollback, carfax alternative, car negotiation`

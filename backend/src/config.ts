import dotenv from 'dotenv';
import path from 'path';
import { MonetizationConfig } from '@carcheck/shared';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

// Official Google AdMob Test Ad Unit IDs (safe for development/testing)
const GOOGLE_TEST_ADS = {
  androidBanner: 'ca-app-pub-3940256099942544/6300978111',
  iosBanner: 'ca-app-pub-3940256099942544/2934735716',
  androidRewarded: 'ca-app-pub-3940256099942544/5224354917',
  iosRewarded: 'ca-app-pub-3940256099942544/1712485313',
};

export const config = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  dbPath: process.env.DB_PATH || path.resolve(__dirname, '../data/carcheck.sqlite'),
  cacheTtlHours: Number(process.env.CACHE_TTL_HOURS || 24),
  dailyFreeLookups: Number(process.env.DAILY_FREE_LOOKUPS || 1),
  dvsa: {
    apiKey: process.env.DVSA_API_KEY || '',
    clientId: process.env.DVSA_CLIENT_ID || '',
    clientSecret: process.env.DVSA_CLIENT_SECRET || '',
    tokenUrl: process.env.DVSA_TOKEN_URL || '',
    scopeUrl: process.env.DVSA_SCOPE_URL || 'https://tapi.dvsa.gov.uk/.default',
  },
  dvla: {
    apiKey: process.env.DVLA_API_KEY || '',
  },
  revenueCatWebhookSecret: process.env.REVENUECAT_WEBHOOK_SECRET || 'dev-webhook-secret',
  monetization: {
    admob: {
      usingTestIds:
        !process.env.ADMOB_ANDROID_BANNER_ID &&
        !process.env.ADMOB_IOS_BANNER_ID &&
        !process.env.ADMOB_ANDROID_REWARDED_ID &&
        !process.env.ADMOB_IOS_REWARDED_ID,
      androidBannerUnitId: process.env.ADMOB_ANDROID_BANNER_ID || GOOGLE_TEST_ADS.androidBanner,
      iosBannerUnitId: process.env.ADMOB_IOS_BANNER_ID || GOOGLE_TEST_ADS.iosBanner,
      androidRewardedUnitId:
        process.env.ADMOB_ANDROID_REWARDED_ID || GOOGLE_TEST_ADS.androidRewarded,
      iosRewardedUnitId: process.env.ADMOB_IOS_REWARDED_ID || GOOGLE_TEST_ADS.iosRewarded,
    },
    pass: {
      productId: 'carcheck_hunting_pass_7d',
      durationDays: 7,
      priceUsd: '$6.99',
      priceGbp: '£5.99',
      title: '7-Day Car Hunting Pass',
      benefits: [
        'Unlimited US VIN & UK Plate lookups for 7 days',
        'Zero ads (all banners & video gates removed)',
        'Full chronic failure breakdown & negotiation PDF reports',
        'One-time purchase — no auto-renewing subscription',
      ],
    },
    affiliates: {
      US: [
        {
          id: 'us_history',
          region: 'US',
          category: 'HISTORY_CHECK',
          title: 'Check Salvage, Flood & Accident History',
          subtitle: 'Verify insurance write-offs, auction photos, and title liens before paying.',
          ctaText: 'Check Title & Accidents',
          partnerName: 'CarVertical',
          urlTemplate:
            process.env.AFFILIATE_US_HISTORY_URL || 'https://www.carvertical.com/?vin={identifier}',
          badge: 'Recommended before buying',
        },
        {
          id: 'us_insurance',
          region: 'US',
          category: 'INSURANCE',
          title: 'Estimate Auto Insurance for This Car',
          subtitle: 'Compare quotes across top US carriers before you sign the bill of sale.',
          ctaText: 'Compare US Quotes',
          partnerName: 'The Zebra',
          urlTemplate:
            process.env.AFFILIATE_US_INSURANCE_URL || 'https://www.thezebra.com/auto-insurance/',
          badge: 'Save avg. $440/yr',
        },
      ],
      UK: [
        {
          id: 'uk_history',
          region: 'UK',
          category: 'HISTORY_CHECK',
          title: 'Check Outstanding Finance, Stolen & Cat S/N',
          subtitle: 'DVSA MOT data does not show finance or insurance write-offs. Check HPI status.',
          ctaText: 'Run Full HPI Check',
          partnerName: 'MotorCheck',
          urlTemplate:
            process.env.AFFILIATE_UK_HISTORY_URL ||
            'https://www.motorcheck.co.uk/?vrm={identifier}',
          badge: 'Essential UK Check',
        },
        {
          id: 'uk_insurance',
          region: 'UK',
          category: 'INSURANCE',
          title: 'Check UK Insurance Group & Quote',
          subtitle: 'Verify your insurance cost on this registration before viewing the car.',
          ctaText: 'Compare UK Insurance',
          partnerName: 'Compare the Market',
          urlTemplate:
            process.env.AFFILIATE_UK_INSURANCE_URL ||
            'https://www.comparethemarket.com/car-insurance/',
          badge: 'Instant Quote',
        },
      ],
    },
  } satisfies MonetizationConfig,
};

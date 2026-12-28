import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { CarCheckStore } from '../src/storage/store';

describe('CarCheck REST API (Quota, Lookup, Inspections & Report)', () => {
  let app: ReturnType<typeof createApp>;

  beforeEach(async () => {
    const store = new CarCheckStore(':memory:', false);
    await store.init();
    app = createApp(store);
  });

  it('enforces daily free quota, unlocks via rewarded ad, and activates 7-day pass', async () => {
    const deviceId = 'test-device-001';

    // 1st lookup succeeds using daily free credit
    const first = await request(app)
      .post('/api/vehicles/lookup')
      .set('X-Device-Id', deviceId)
      .send({ region: 'UK', identifier: 'CLOCK99' });

    expect(first.status).toBe(200);
    expect(first.body.report.risk.odometerRollbackDetected).toBe(true);
    expect(first.body.entitlements.dailyFreeRemaining).toBe(0);

    // 2nd lookup hits 402 Quota Exceeded
    const second = await request(app)
      .post('/api/vehicles/lookup')
      .set('X-Device-Id', deviceId)
      .send({ region: 'US', identifier: 'DEMO1CLEAN0000001' });

    expect(second.status).toBe(402);
    expect(second.body.code).toBe('QUOTA_EXCEEDED');

    // Rewarded Ad grants +1 credit
    const reward = await request(app)
      .post('/api/entitlements/reward')
      .set('X-Device-Id', deviceId);

    expect(reward.status).toBe(200);
    expect(reward.body.entitlements.rewardedCredits).toBe(1);

    // 3rd lookup now succeeds
    const third = await request(app)
      .post('/api/vehicles/lookup')
      .set('X-Device-Id', deviceId)
      .send({ region: 'US', identifier: 'DEMO1CLEAN0000001' });

    expect(third.status).toBe(200);
    expect(third.body.report.specs.make).toBe('TOYOTA');

    // RevenueCat webhook activates 7-day pass
    const webhook = await request(app)
      .post('/api/webhooks/revenuecat')
      .set('Authorization', 'Bearer dev-webhook-secret')
      .send({
        event: {
          type: 'NON_RENEWING_PURCHASE',
          app_user_id: deviceId,
          product_id: 'carcheck_hunting_pass_7d',
        },
      });

    expect(webhook.status).toBe(200);
    expect(webhook.body.entitlements.hasActivePass).toBe(true);
    expect(webhook.body.entitlements.adsRemoved).toBe(true);
  });

  it('saves inspections, lists comparisons, and renders printable HTML buyer report', async () => {
    const deviceId = 'test-device-002';

    const lookup = await request(app)
      .post('/api/vehicles/lookup')
      .set('X-Device-Id', deviceId)
      .send({ region: 'UK', identifier: 'WARN20' });

    const lookupId = lookup.body.report.lookupId;

    const saved = await request(app)
      .post('/api/inspections')
      .set('X-Device-Id', deviceId)
      .send({
        lookupId,
        region: 'UK',
        identifier: 'WARN20',
        vehicleLabel: '2017 FORD Focus',
        askingPrice: 9500,
        checklistState: {
          chs_tire_tread: 'MAJOR',
          chs_brake_pads_rotors: 'MINOR',
          eng_cold_start: 'PASS',
        },
        notes: 'Front tires close to wear indicator.',
      });

    expect(saved.status).toBe(201);
    expect(saved.body.negotiation.suggestedOffer).toBeLessThan(9500);

    const list = await request(app).get('/api/inspections').set('X-Device-Id', deviceId);
    expect(list.status).toBe(200);
    expect(list.body.items).toHaveLength(1);

    const htmlReport = await request(app).get(`/api/inspections/${saved.body.id}/report`);
    expect(htmlReport.status).toBe(200);
    expect(htmlReport.text).toContain('CarCheck Buyer Inspection & Negotiation Report');
    expect(htmlReport.text).toContain('WARN20');
  });
});

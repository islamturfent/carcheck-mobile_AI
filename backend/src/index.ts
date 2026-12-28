import { config } from './config';
import { createApp } from './app';
import { CarCheckStore } from './storage/store';

async function main() {
  const store = new CarCheckStore(config.dbPath, true);
  await store.init();

  const app = createApp(store);
  app.listen(config.port, '0.0.0.0', () => {
    console.log(`[CarCheck API] Running on http://localhost:${config.port}`);
    console.log(
      `[CarCheck API] AdMob Mode: ${
        config.monetization.admob.usingTestIds ? 'GOOGLE TEST ADS (Safe)' : 'PRODUCTION'
      }`
    );
  });
}

main().catch((err) => {
  console.error('[CarCheck API] Fatal startup error:', err);
  process.exit(1);
});

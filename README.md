<p align="center">
  <img src="docs/assets/github-banner.jpg" alt="CarCheck — Avoid Lemons. Negotiate With Proof." width="100%" />
</p>

<h1 align="center">CarCheck — Used Car Risk Engine & Buyer Negotiator</h1>

<p align="center">
  <strong>Global Mobile Full-Stack App (US VIN & UK MOT)</strong><br />
  Detect odometer rollbacks, uncover chronic safety complaints & recalls, inspect 40 mechanical checkpoints, and calculate your exact fair counter-offer in seconds.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Expo_React_Native-SDK_52-000020?style=for-the-badge&logo=expo&logoColor=white" alt="Expo" />
  <img src="https://img.shields.io/badge/Node.js_Express-API-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/SQLite_%7C_PostgreSQL-Cache_%26_Store-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="Database" />
  <img src="https://img.shields.io/badge/Tests-Vitest_Passing-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest" />
  <img src="https://img.shields.io/badge/License-MIT-10B981?style=for-the-badge" alt="MIT License" />
</p>

---

## App Showcase

<p align="center">
  <img src="docs/assets/mobile-showcase.jpg" alt="CarCheck Mobile App Showcase — Search OCR, Risk Report & 40-Point Negotiator" width="100%" />
</p>

<details>
  <summary><strong>View Live Expo Web Preview Screenshot</strong></summary>
  <br />
  <p align="center">
    <img src="docs/assets/live-web-preview.png" alt="CarCheck Live Web Preview" width="760" />
  </p>
</details>

---

## Why CarCheck?

Used car buyers in the **US** and **UK** either overpay **\$40+** per single history report or walk into dealerships blind to hidden mileage rollbacks, structural rust advisories, and chronic powertrain defects.

**CarCheck** aggregates **official free government datasets** behind a fast caching backend, computes a deterministic **0–100 Risk Score**, and pairs it with an interactive **40-point physical inspection checklist** that deducts real-world repair estimates from the seller's asking price live on the lot.

---

## Core Features

| Module | Capabilities |
| :--- | :--- |
| **US VIN Risk Engine (Live NHTSA)** | Decodes 17-char ISO 3779 VINs via free **NHTSA vPIC**, pulls official **Safety Recalls**, and clusters **Owner Complaints** (with crash/fire severity weighting). Works live out of the box with zero API key. |
| **UK MOT & Tax Engine (DVSA / DVLA)** | Pluggable **DVSA MOT History API (OAuth2)** & **DVLA VES** integration with built-in sandbox plates (`CLOCK99`, `WARN20`, `AB12CDE`). Detects **odometer rollbacks (clocking)**, abnormal mileage spikes, frequent MOT failures, and recurring corrosion/brake/suspension advisories. |
| **Camera Barcode & OCR Scanner** | `expo-camera` (`CameraView`) scans windshield/door-jamb VIN barcodes (`Code39`, `PDF417`, `QR`), supports cloud photo OCR (`POST /api/ocr/extract`), and auto-repairs common VIN OCR misreads (`I/O/Q` → `1/0`) plus UK plate extraction from copied listings. |
| **40-Point Inspection & Live Negotiator** | 6 mechanical categories with localized **USD** and **GBP** minor/major repair estimates, automatic **Walk-Away Alerts**, live **Suggested Counter-Offer**, side-by-side car comparison, and printable **HTML / Save-as-PDF Buyer Negotiation Reports**. |
| **Hybrid Global Monetization** | Zero-friction anonymous Device ID quotas (1 free lookup/day), **Google AdMob** Adaptive Banner + Rewarded Video (`+1` credit), **RevenueCat** one-time **7-Day Car Hunting Pass** (no subscription fatigue) with webhook sync, **iOS ATT + EU/UK GDPR UMP** compliance flow, and region-aware **History / Auto Insurance Affiliates**. |

---

## System Architecture

```mermaid
flowchart LR
    subgraph Mobile["Expo Mobile App (iOS / Android / Web)"]
        UI["Search & Camera OCR\nRisk Report • 40-Pt Checklist • Compare"]
        SDK["Platform Adapters\nAdMob + UMP + ATT • RevenueCat"]
    end

    subgraph Shared["@carcheck/shared"]
        DOM["Types • VIN/UK Validators\n40-Point Checklist • Negotiation Math • OCR Parser"]
    end

    subgraph Backend["Node.js + Express TypeScript API"]
        API["REST Gateway & Quota Guard"]
        RISK["0-100 Risk & Clocking Engine"]
        PDF["Printable PDF Buyer Report Renderer"]
        DB[("SQLite (sql.js) / PostgreSQL\n24h Cache • Entitlements • Inspections")]
    end

    subgraph External["Official Data & Monetization"]
        NHTSA["US NHTSA vPIC\nRecalls & Complaints"]
        UK["UK DVSA MOT &\nDVLA VES APIs"]
        RC["RevenueCat Webhooks"]
    end

    UI --> API
    SDK --> RC
    UI -.-> DOM
    API -.-> DOM
    API --> RISK
    API --> PDF
    API --> DB
    API --> NHTSA
    API --> UK
    RC --> API
```

---

## Monorepo Structure

```text
.
├── packages/
│   └── shared/                 # Shared TypeScript contracts, 40-point checklist, negotiation & OCR utils
├── backend/
│   ├── src/
│   │   ├── engine/             # 0-100 risk scoring, clocking detection & advisory clustering
│   │   ├── providers/          # Strategy pattern providers (US NHTSA live + UK DVSA/DVLA)
│   │   ├── services/           # Printable HTML/PDF report renderer & OCR service
│   │   └── storage/            # Persistent SQLite (sql.js) cache, quotas & inspections store
│   ├── migrations/             # Production PostgreSQL schema (Supabase / Neon / RDS ready)
│   └── tests/                  # Vitest unit & Supertest API integration tests
├── mobile/
│   ├── src/
│   │   ├── screens/            # Search, Risk Report, 40-Point Checklist, Compare
│   │   ├── components/         # RiskGauge, MileageTimeline, ScannerModal, AdBannerSlot, RewardedAdModal
│   │   └── services/           # API client + native & .web.ts AdMob/UMP/ATT/RevenueCat adapters
│   ├── app.json                # Expo SDK 52 config (ATT, Camera, AdMob plugins)
│   └── eas.json                # EAS Build profiles (development, preview APK, production)
└── docs/
    ├── assets/                 # GitHub banner, showcase & live preview images
    ├── MONETIZATION_AND_LAUNCH.md
    └── GITHUB_METADATA.md
```

---

## REST API Overview

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health & AdMob mode check (`GOOGLE TEST ADS` vs `PRODUCTION`) |
| `POST` | `/api/vehicles/lookup` | US VIN or UK Plate lookup with 24h cache, quota check & 0–100 Risk Analysis |
| `POST` | `/api/ocr/extract` | Extracts and normalizes US VIN or UK Plate from camera snapshot or listing text |
| `GET` | `/api/checklist` | Returns the full 40-point inspection checklist with USD/GBP repair estimates |
| `POST` | `/api/inspections` | Saves inspection state & calculates live negotiation summary |
| `GET` | `/api/inspections` | Lists saved vehicles for side-by-side comparison |
| `GET` | `/api/inspections/:id/report` | Renders printable / Save-as-PDF Buyer Negotiation Report |
| `GET` | `/api/entitlements` | Returns remaining daily free quota, rewarded credits & 7-Day Pass status |
| `POST` | `/api/entitlements/reward` | Grants `+1` lookup credit upon completed AdMob Rewarded Video |
| `POST` | `/api/webhooks/revenuecat` | Activates 7-Day Hunting Pass via authenticated RevenueCat webhook |
| `GET` | `/api/config/monetization` | Returns AdMob unit IDs, pass offer details & US/UK affiliate offers |

---

## Quick Start

### Prerequisites
* **Node.js 20+** and **npm 10+**

### 1. Install & Build
```bash
npm install
npm run build
```

### 2. Configure Environment (Optional)
US NHTSA lookups work **live immediately** without any API key, and UK plates (`CLOCK99`, `WARN20`, `AB12CDE`) run in sandbox mode. To enable live UK DVSA/DVLA lookups or production AdMob/RevenueCat keys:
```bash
cp backend/.env.example backend/.env
```

### 3. Run Locally
```bash
# Terminal 1 — Start Backend API (http://localhost:4000)
npm run dev:backend

# Terminal 2 — Start Expo Web Preview (http://localhost:8081)
npm run dev:web

# Or launch Expo Go / iOS Simulator / Android Emulator
npm run dev:mobile
```

### 4. Run Typechecks & Automated Tests
```bash
npm run typecheck
npm test
```

### 5. Build Native iOS & Android Binaries (EAS)
See [docs/MONETIZATION_AND_LAUNCH.md](docs/MONETIZATION_AND_LAUNCH.md) for the complete AdMob, Google UMP GDPR, iOS ATT, RevenueCat, Affiliate, and ASO store checklist.
```bash
cd mobile
npx eas login
npx eas build --platform android --profile preview
npx eas build --platform all --profile production
```

---

## Official Data & Legal Disclaimer

CarCheck is an independent tool and is **not affiliated with, endorsed by, or an official application of NHTSA, the U.S. Department of Transportation, DVSA, or DVLA**. Public vehicle data is aggregated for informational use only and does not replace a certified pre-purchase mechanical inspection or formal HPI/title lien check.

---

## License

Released under the [MIT License](LICENSE).

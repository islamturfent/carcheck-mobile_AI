# GitHub Repository Publishing & Showcase Kit

Use the copy-paste snippets below when creating and polishing your GitHub repository for **CarCheck**.

---

## 1. Repository Name Suggestions
- `carcheck-mobile` *(Recommended — clean, clear, portfolio-friendly)*
- `carcheck-vin-mot-risk`
- `carcheck-used-car-negotiator`

## 2. GitHub "About" Description (Max 350 chars)

**English (Recommended for Global Visibility):**
> Full-stack Expo React Native & Node.js TypeScript app for US VIN (NHTSA) & UK Plate (DVSA/DVLA) risk scoring, odometer rollback detection, camera OCR, 40-point inspection price negotiation, and AdMob/RevenueCat monetization.

**Turkish (Türkçe):**
> US VIN (NHTSA) ve UK Plaka (DVSA/DVLA) verileriyle kilometre düşürme tespiti, 0-100 risk skoru, kamera OCR, 40 maddelik canlı pazarlık hesaplayıcısı ve AdMob/RevenueCat monetizasyon mimarisine sahip full-stack Expo & TypeScript mobil uygulama.

## 3. GitHub Topics (Tags)
Copy and paste these into **Repository → About → Topics**:
```text
react-native, expo, typescript, nodejs, express, full-stack, monorepo, used-cars, nhtsa-api, dvsa-mot, vin-decoder, ocr, admob, revenuecat, mobile-app
```

## 4. Social Preview Image (Open Graph Card)
1. Go to your GitHub Repository → **Settings** → **General** → **Social preview**.
2. Click **Edit → Upload an image...**
3. Upload `docs/assets/github-banner.jpg` (16:9 dark automotive hero banner).
   This banner will automatically render whenever you share your repo link on LinkedIn, X/Twitter, Discord, or Slack.

## 5. Visual Assets Included in Repo
- `docs/assets/github-banner.jpg` — 16:9 Hero Banner & GitHub Social Preview
- `docs/assets/mobile-showcase.jpg` — 3-Phone Mobile Showcase (Search/OCR, Risk Report & Rollback Timeline, 40-Point Negotiator)
- `docs/assets/live-web-preview.png` — Live Expo Web verification screenshot

---

## 6. First Release Notes (`v1.0.0`)
Copy into **Releases → Draft a new release → Tag `v1.0.0`**:

```markdown
## CarCheck v1.0.0 — Global Used Car Risk Engine & Buyer Negotiator

Initial full-stack release targeting **US (VIN)** and **UK (Registration Plate)** used-car buyers.

### Highlights
- **Live US NHTSA Integration:** Free VIN decoding (vPIC), safety recalls, and crash/fire-weighted owner complaint clustering.
- **UK DVSA MOT & DVLA Provider:** OAuth2 MOT history provider with odometer rollback (clocking) detection, recurring advisory clustering, and realistic sandbox test plates (`CLOCK99`, `WARN20`, `AB12CDE`).
- **Camera VIN/Plate OCR Scanner:** `expo-camera` barcode + photo capture with automatic VIN `I/O/Q` typo correction and listing text extractor.
- **40-Point Inspection & Live Price Negotiator:** Localized USD/GBP repair cost deductions, Walk-Away Alerts, side-by-side car comparison, and printable PDF Buyer Reports.
- **Global Monetization & Compliance Ready:** Google AdMob (Test IDs by default), EU/UK GDPR UMP, iOS ATT, RevenueCat 7-Day Pass webhook, and EAS Build profiles.
```

---

## 7. Push to GitHub Commands
```powershell
git init
git add .
git commit -m "feat: initial CarCheck full-stack US/UK used car risk & negotiation app"
git branch -M main
git remote add origin https://github.com/<KULLANICI_ADIN>/carcheck-mobile.git
git push -u origin main
```

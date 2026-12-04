# DirectStay PMS Mobile Admin App — Engineering Handover

## What Was Delivered
A brand-new, production-architected **React Native + Expo** mobile application inside **`mobile-app/`** providing exact functional parity with the DirectStay web `/admin` portal — **without touching a single file in the existing web UI (`src/`, `server.ts`, `index.html`) or touching production data.**

## Quick Start for Developers & QA

### 1. Run Locally Against Local Backend (`hotel_local`)
```powershell
# Terminal 1: Ensure backend is running on http://localhost:3000
# Terminal 2: Start Mobile App (Web preview or Expo Go)
Set-Location "D:\hotel-property-management-system (11)\mobile-app"
$env:TEMP='D:\npm-tmp'; $env:TMP='D:\npm-tmp'
npx expo start --web --port 8082
```
- Open `http://localhost:8082` (or scan QR with Expo Go on Android/iOS).
- Use the **Local Test / Production** toggle on the Login screen (or `Settings -> App & Account`) to switch between `http://localhost:3000` (staging) and `https://directstay.online` (production).

### 2. Build Installable Android APK / AAB
```powershell
Set-Location "D:\hotel-property-management-system (11)\mobile-app"
npx eas login
npx eas build --platform android --profile preview
```
- `eas.json` is pre-configured with `preview` (internal APK) and `production` (Play Store AAB pointing to `https://directstay.online`).

### 3. Run Verification Checks Anytime
```powershell
Set-Location "D:\hotel-property-management-system (11)\mobile-app"
npm run typecheck
npx tsx tests/api-and-parity.test.ts
```

## Documentation Index (`mobile-app/docs/`)
1. `MOBILE_ARCHITECTURE.md` — System architecture, folder structure, SecureStore & Live Sync
2. `WEB_ADMIN_MODULE_INVENTORY.md` — Audited web `/admin` modules & submodules
3. `MOBILE_MODULE_INVENTORY.md` — All mobile feature screens & submodule tabs
4. `WEB_TO_MOBILE_FEATURE_MAPPING.md` — Master feature-by-feature parity table
5. `NAVIGATION_STRUCTURE.md` — 5-tab Bottom Nav, More Hub, `All (N)` subtab jump sheet & RBAC guard
6. `API_INTEGRATION_MAP.md` — Complete Express backend endpoint & header contract map
7. `FEATURE_PARITY_REPORT.md` — Honest verified parity matrix & explicit hardware caveats
8. `UI_SCREENSHOT_REPORT.md` — `390×844` visual QA findings & screenshot references
9. `MOBILE_TESTING_GUIDE.md` — Commands for typecheck, E2E API suite, Android export & EAS build
10. `PERFORMANCE_REPORT.md` — Bundle size (`2322 modules`), React Query caching & FlatList tuning
11. `BUG_REPORT.md` — Bugs caught during live testing & visual QA + exact fixes
12. `IMPLEMENTATION_PROGRESS.md` — Phase-by-phase completion tracker
13. `HANDOVER.md` — This engineering handover guide

## Open Items Requiring Physical Hardware / External Accounts
- **EAS Cloud Build Signing**: Run `npx eas login` with your Expo account to generate signed Android `.apk`/`.aab` and iOS `.ipa` binaries.
- **Physical ESC/POS Thermal Printer**: If direct Bluetooth thermal KOT printing (bypassing Android/iOS print services) is desired later, add a native Expo Dev Client Bluetooth ESC/POS module and test against the hotel's specific printer model.

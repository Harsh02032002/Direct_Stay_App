# DirectStay Mobile App — Testing & Verification Guide

## 1. Prerequisites
- Local DirectStay Express backend running on `http://localhost:3000` pointed at `hotel_local` test database (never run automated write tests against production!).
- Node.js 20+ installed.
- On Windows junctions, always execute Expo/Metro commands from the real drive path (`D:\hotel-property-management-system (11)\mobile-app`) so Metro SHA-1 hashing succeeds cleanly.

## 2. Static TypeScript Verification
```powershell
Set-Location "D:\hotel-property-management-system (11)\mobile-app"
npm run typecheck
```
Expected result: Exit code `0` with 0 errors.

## 3. Live 18-Point End-to-End API & Financial Parity Suite
```powershell
Set-Location "D:\hotel-property-management-system (11)\mobile-app"
npx tsx tests/api-and-parity.test.ts
```
Covers:
1. `/api/health` + MongoDB status
2. `POST /api/auth/login` + `GET /api/auth/session`
3. `GET /api/db/state` tenant isolation
4. `POST /api/billing/preview` (`booking_quote` authoritative GST math)
5. `POST /api/billing/stays/checkin` + GRC allocation + **Idempotency key replay protection**
6. `POST /api/pos/orders` (Room Service order attached to active stay)
7. `POST /api/billing/checkout/finalize` (verifies Room Service food bill rolled into authoritative Tax Invoice)
8. `POST /api/billing/checkout/:stayId/undo` (verifies stay restored + Credit Note issued)
9. `GET /api/finance/hub-summary`, `GET /api/reports/daily-collection`, `GET /api/audit-logs`, `GET /api/notifications`
10. Automatic cleanup of synthetic test records + `POST /api/auth/logout`

## 4. Android Bundle Export Verification
```powershell
Set-Location "D:\hotel-property-management-system (11)\mobile-app"
$env:TEMP='D:\npm-tmp'; $env:TMP='D:\npm-tmp'
npx expo export --platform android --no-bytecode --output-dir dist-android
```

## 5. Interactive Mobile Preview (Expo Web / Expo Go)
```powershell
Set-Location "D:\hotel-property-management-system (11)\mobile-app"
$env:TEMP='D:\npm-tmp'; $env:TMP='D:\npm-tmp'
npx expo start --web --port 8082
```
Open `http://localhost:8082` in Chrome DevTools at `390×844` or scan QR in Expo Go (for Android Emulator, `staging` automatically targets `http://10.0.2.2:3000`; for live production switch environment toggle to `Production` -> `https://directstay.online`).

## 6. Production APK / AAB Build (EAS)
```powershell
Set-Location "D:\hotel-property-management-system (11)\mobile-app"
npx eas build --platform android --profile preview
```

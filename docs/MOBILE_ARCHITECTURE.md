# DirectStay PMS — Mobile Architecture (`mobile-app/`)

## 1. Architectural Overview
- **Stack**: React Native `0.76.6` + Expo `52` + TypeScript `5.8` + TanStack React Query `5.62` + `lucide-react-native` + `expo-secure-store` + `expo-print` + `expo-sharing` + `expo-image-picker`.
- **Rendering Strategy**: 100% Native React Native components (zero WebView wrapping). Cross-platform ready for Android, iOS, and Expo Web preview.
- **Authoritative Backend Rule**: All financial math, tax calculations (CGST/SGST), invoice numbering, GRC allocation, checkout finalization, credit notes, undo checkout, POS billing, Finance Hub metrics, and Daily Collection Reports are fetched from and committed through DirectStay's authoritative Express backend (`server.ts` + `src/server/*`). Zero independent billing engine exists in the mobile client.

## 2. Folder Structure
```text
mobile-app/
├── App.tsx                       # Root shell, QueryClientProvider, AuthProvider, RBAC guard, BackHandler
├── app.json / eas.json           # Expo & EAS Build configuration (staging + production profiles)
├── src/
│   ├── config/env.ts             # Staging (localhost/10.0.2.2:3000) & Production (directstay.online)
│   ├── theme/                    # Exact DirectStay 7-color Executive Design System (#17120F, #C49A3A, #F4F6F9)
│   ├── types/                    # Strong TypeScript contracts (navigation.ts, pms.ts)
│   ├── services/                 # auth.service.ts (SecureStore), print.service.ts, upload.service.ts
│   ├── data/
│   │   ├── apiClient.ts          # Authenticated fetch wrapper, headers, idempotency, 401 handler
│   │   ├── queryClient.ts        # TanStack QueryClient config
│   │   ├── queryKeys.ts          # Hotel-scoped query key factory
│   │   ├── liveSync.ts           # SSE (/api/notifications/stream) + AppState focus + revision probe
│   │   ├── queries/              # Read hooks (usePmsQueries.ts)
│   │   └── mutations/            # Authoritative idempotent write hooks (usePmsMutations.ts)
│   ├── shared/
│   │   ├── components/           # AppHeader, BottomNavigation, ModuleTabs, RecordCard, FormInput, SearchBar, StateViews
│   │   └── utils/                # formatters.ts, documentHtmlTemplates.ts (Classic Invoice & GRC)
│   └── features/                 # Modular domain screens
│       ├── auth/                 # AuthContext, LoginScreen (with Email OTP), rbac.ts (16-module RBAC)
│       ├── dashboard/            # Operations Dashboard & Live Room Rack
│       ├── front-desk/           # 13-subtab Front Office, 5-section CheckInFormTab, CheckoutModal
│       ├── stay-overview/        # Room × Date Tape Chart, Forecast, Unallocated
│       ├── pos/                  # POS Terminal, Tables, KDS/KOT, History, Advance Food, Menu, QR
│       ├── billing/              # Invoices, Credit Notes, Superseded, Reissue, Payment, Refund
│       ├── finance/              # 12-subtab Financial Hub
│       ├── reports/              # Reports Hub + Authoritative Daily Collection, Night Audit, GSTR-1, C-Form
│       ├── rooms/                # Rooms CRUD, Bulk Range, Categories, Floors, Blocked, Room QR
│       ├── housekeeping/         # HK Board, Task Queue, Laundry, Lost & Found
│       ├── inventory/            # Products, Reorder Alerts, POs, Suppliers, Valuation
│       ├── guests/               # Guest Directory & CRM
│       ├── hrm/                  # Staff Directory, Onboarding, 16-Module RBAC, Attendance, Payroll, Roster, Leaves
│       ├── ota/                  # Channels, Mappings, Push, Feed, Settlements, Logs, Aiosell, Booking Engine
│       ├── settings/             # Master Setup, Tax & Invoice Series, UPI, WhatsApp, Coupons, Subscription
│       ├── admin/                # Immutable Audit Logs & Notifications Center
│       └── more/                 # Permission-filtered More Hub
├── tests/api-and-parity.test.ts  # 18-point live end-to-end integration test suite
└── docs/                         # All 13 mandatory engineering & handover deliverables
```

## 3. State Management, Security & Live Sync
- **Authentication**: Tokens stored in hardware-backed `expo-secure-store` (`WHEN_UNLOCKED_THIS_DEVICE_ONLY`) on Android/iOS, validated via `GET /api/auth/session` (`x-session-token` + `Authorization: Bearer`), cleared completely along with TanStack Query cache on logout or HTTP `401`.
- **RBAC Enforcement**: `src/features/auth/rbac.ts` enforces exact 16-module permissions on Bottom Navigation, More Hub, and programmatic deep-links (`navigate()`).
- **Real-time Web ↔ Mobile Sync**: `useLivePmsSync` subscribes to Server-Sent Events (`/api/notifications/stream`) on web, polls lightweight `/api/db/revision` on native, and triggers instant query invalidation on `AppState -> active`.
- **Idempotency & Concurrency**: Financial mutations attach unique `x-idempotency-key` + `body.idempotencyKey` (`mob_<scope>_<ts>_<rand>`), and state patches attach `expectedRevision` with automatic HTTP `409` conflict retry.

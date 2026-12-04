# Performance & Optimization Report (`mobile-app/`)

## Measured Build & Runtime Metrics
- **TypeScript Strict Check (`tsc --noEmit`)**: `0` errors
- **Android Metro Production Bundle (`dist-android`)**:
  - Modules bundled: `2,322`
  - Uncompressed JS bundle size: `3.18 MB` (plain JS `--no-bytecode`; shrinks substantially with Hermes bytecode + gzip/APK compression on EAS Build)
- **Live E2E API Suite (`18` full workflow assertions)**: Completed end-to-end in `< 4` seconds against local MongoDB (`hotel_local`)
- **Browser Visual Audit (`390×844`)**: `0` console errors, `0` uncaught promise rejections, `0` layout overflow warnings

## Engineering Optimizations Applied
1. **TanStack React Query Caching (`staleTime: 15s`, `gcTime: 10m`)**: Eliminates redundant network round-trips when switching between bottom tabs (`Dashboard`, `Front Desk`, `POS`, `Finance`, `More`) while guaranteeing fresh data via targeted invalidation after mutations.
2. **Lightweight Multi-Device Live Sync**: Uses Server-Sent Events (`/api/notifications/stream`) on web and tiny ~40-byte `GET /api/db/revision` probes on native — full state is only re-fetched when `_stateRevision` actually advances.
3. **Virtualized Lists & Debounced Search**: High-volume lists (`Reservations`, `In-House`, `POS Orders`, `Invoices`, `Guests`, `Audit Logs`, `Notifications`) render via React Native `FlatList` with `200ms` debounced search (`SearchBar.tsx`) and server-side pagination (`GET /api/audit-logs?page=N&limit=50`).
4. **Memoized Derived Selectors**: Dashboard KPIs, Room Rack filters, POS category/item filtering, Guest aggregation, and Tape Chart columns are wrapped in `useMemo` to avoid redundant recalculations during typing or scroll.
5. **Modular Feature Architecture**: 17 cleanly separated feature modules under `src/features/` instead of a monolithic file — fast Metro Fast Refresh and easy maintenance.

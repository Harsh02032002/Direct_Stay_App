# DirectStay Mobile App — Backend API Integration Map

Verified directly against `server.ts` and `src/server/*.ts`.

## Required Session & Security Headers (`src/data/apiClient.ts`)
- `Authorization: Bearer <token>`
- `x-session-token: <token>` *(required by `GET /api/auth/session` and `POST /api/auth/logout`)*
- `x-hotel-id: <hotelId>` & `x-target-hotel-id: <hotelId>`
- `x-user-role: <role>` & `x-user-name: <username>`
- `x-idempotency-key: <unique_key>` *(on all financial & stay mutations)*

## Integrated Endpoints

| Domain | Method & Path | Purpose | Mobile Hook |
|---|---|---|---|
| Auth | `POST /api/auth/login` | Credential verify + 12h session token | `AuthContext.login` |
| Auth | `GET /api/auth/session` | Validate stored SecureStore session | `AuthContext` hydration |
| Auth | `POST /api/auth/logout` | Server-side token revocation | `AuthContext.logout` |
| Auth | `POST /api/auth/forgot-password/request-otp` | Dispatch 6-digit email OTP | `LoginScreen` |
| Auth | `POST /api/auth/forgot-password/verify-reset` | Verify OTP & update password hash | `LoginScreen` |
| State & Sync | `GET /api/db/state?hotelId=` | Load tenant-isolated PMS snapshot | `usePmsStateQuery` |
| State & Sync | `POST /api/db/sync` | Optimistic revision-checked state sync (`expectedRevision`) | `useSyncPatchMutation` |
| State & Sync | `GET /api/db/revision` | Lightweight cross-device revision check | `useLivePmsSync` |
| Realtime | `GET /api/notifications/stream?token=` | SSE stream (`state_changed`, `notification`) | `useLivePmsSync` |
| Billing | `POST /api/billing/preview` | Non-mutating authoritative tax/folio preview (`booking_quote`, `checkout`) | `useBillingPreviewMutation` |
| Front Desk | `POST /api/billing/stays/checkin` | Authoritative Check-In + atomic GRC allocation | `useCheckInMutation` |
| Front Desk | `POST /api/billing/checkout/finalize` | Combined/Split checkout + authoritative Invoice | `useCheckoutFinalizeMutation` |
| Front Desk | `POST /api/billing/checkout/:stayId/undo` | Undo checkout + Credit Note + room restore | `useCheckoutUndoMutation` |
| Front Desk | `POST /api/billing/checkout/:stayId/revise` | Revise checked-out stay + supersede old invoice | `useCheckoutReviseMutation` |
| Billing | `POST /api/billing/invoices/:id/reissue` | Protected edit/scoped invoice reissue | `useInvoiceReissueMutation` |
| Billing | `POST /api/invoices/generate` | Manual / separate invoice generation | `useInvoiceGenerateMutation` |
| Billing | `GET/PUT /api/hotels/:hotelId/invoice-numbering-settings` | Dynamic GST / Non-GST invoice numbering series | `useInvoiceNumberingQuery/Mutation` |
| Payments | `POST /api/payments/record` | Authoritative payment collection + ledger write | `useRecordPaymentMutation` |
| Payments | `POST /api/payments/refund` | Role-gated authoritative refund | `useRefundPaymentMutation` |
| POS | `POST /api/pos/orders` | Create POS order + Room Service folio attach | `usePosOrderMutation` |
| POS | `POST /api/pos/orders/:id/settle` | Settle POS order (Cash/UPI/Card/Bank) | `usePosSettleMutation` |
| POS | `POST /api/pos/tables/:tableId/settle` | Settle all open orders for a restaurant table | `usePosTableSettleMutation` |
| Finance | `GET /api/finance/hub-summary` | Authoritative Finance Hub KPIs, Cash Drawer, Counters | `useFinanceHubQuery` |
| Finance | `POST /api/finance/expenses` | Idempotent expense creation | `useCreateExpenseMutation` |
| Finance | `POST /api/finance/expenses/:id/approve` | Manager/Admin/Owner expense approval | `useApproveExpenseMutation` |
| Finance | `POST /api/finance/expenses/:id/pay` | Expense settlement | `usePayExpenseMutation` |
| Finance | `POST /api/finance/owner-transactions` | Owner drawings & capital injection | `useOwnerTransactionMutation` |
| Reports | `GET /api/reports/daily-collection` | Authoritative Single-Day & Date-Range Collection Sheet | `useDailyCollectionQuery` |
| Reports | `POST /api/reports/daily-closing` | Authoritative Daily Shift Closing | `useDailyClosingMutation` |
| Reports | `POST /api/reports/night-audit` | Authoritative Night Audit Business Day Close | `useDailyClosingMutation('night_audit')` |
| Reports | `GET /api/reports/daily-sales-email/schedule` & `POST .../send-now` | Daily sales email automation & manual trigger | `useDailySalesEmailScheduleQuery`, `useEmailDispatchMutation` |
| Services | `GET/POST /api/guest-services`, `POST /api/guest-services/allocate` | Custom hotel services catalog & room posting | `useGuestServicesQuery`, `useGuestServiceMutation` |
| OTA | `GET /api/ota/state`, `POST /api/ota/*`, `GET/POST /api/ota/aiosell/*` | Channel credentials, test, toggle, push, Aiosell bridge | `useOtaStateQuery`, `useOtaActionMutation` |
| Admin | `GET /api/audit-logs` | Paginated immutable MongoDB audit logs | `useAuditLogsQuery` |
| Admin | `GET /api/notifications`, `/unread-count`, `PATCH .../:id/read`, `/read-all` | Live notification inbox & read sync | `useNotificationsQuery`, `useMarkNotificationReadMutation` |
| Subscription | `POST /api/subscriptions/renew-request` | Server-priced SaaS renewal with unique UTR | `useSubscriptionRenewMutation` |
| Email | `POST /api/email/dispatch-invoice`, `/staff-credentials`, `/salary-payslip` | Transactional SMTP dispatch | `useEmailDispatchMutation` |
| Media | `GET /api/media/:hash` | Automatic binary offload of base64 Guest ID photos (>2 KB) | `resolveMediaUrl` + `uploadService` |

# DirectStay Mobile App — Complete Module Inventory

| Module Key | Mobile Entry File | Nav Location | Submodule Tabs Implemented |
|---|---|---|---|
| `auth` | `src/features/auth/LoginScreen.tsx` | Pre-Auth Gate | Sign In, Forgot Password Email OTP (Request + Verify/Reset), Staging/Production Switcher |
| `dashboard` | `src/features/dashboard/DashboardScreen.tsx` | Bottom Tab 1 | Global Search, 6 KPIs, Quick Actions, 4 Summary Cards, Live Room Rack (6 filters + Room Action Modal + Room Transfer), Today's Arrivals & Departures |
| `front-desk` | `src/features/front-desk/FrontDeskModule.tsx` (+ `CheckInFormTab.tsx`, `CheckoutModal.tsx`) | Bottom Tab 2 | 13 Subtabs: Reservations (7 filters), Check-In / New (5-section v3 form), In-House Guests, Today's/Tomorrow's Arrivals, Today's/Tomorrow's Departures, Pending Checkout, Checkout & Undo, Water Bottles, Guest Services, Travel Agents, Cancelled/Trash |
| `pos` | `src/features/pos/PosModuleScreen.tsx` | Bottom Tab 3 | 8 Subtabs: POS Terminal (Dine-In/Room Service/Takeaway, Variants, Sticky Cart), Tables & Table Settle, Current Orders, KDS/KOT, Order History, Advance Food, Menu Master, Digital QR & Sales |
| `finance` | `src/features/finance/FinanceModuleScreen.tsx` | Bottom Tab 4 | 12 Subtabs: Finance Overview, Income Ledger, Expense Register, Petty Cash, Cash & Bank A/c, Payment Vouchers, Receipt Vouchers, Vendor Payments, Owner/Director, Reimbursements, Daily Shift Closing, P&L & GST Summary |
| `more` | `src/features/more/MoreHubScreen.tsx` | Bottom Tab 5 | RBAC-filtered grouped hub (Operations, Revenue & Distribution, Management & Admin) |
| `stay-overview` | `src/features/stay-overview/StayOverviewScreen.tsx` | More -> Operations | 3 Subtabs: Room × Date Tape Chart (7D/14D, Prev/Today/Next, tap cell to book), Occupancy Forecast, Unallocated Stays |
| `billing` | `src/features/billing/BillingModuleScreen.tsx` | More -> Operations | 7 Subtabs: All Invoices, Pending Dues, GST, Non-GST, Corporate B2B, Credit Notes, Superseded (+ Print/PDF/Share/Email/Pay/Refund/Reissue) |
| `rooms` | `src/features/rooms/RoomsModuleScreen.tsx` | More -> Operations | 7 Subtabs: Rooms List, Add Single Room, Bulk Range, Categories & Rates, Buildings & Floors, Blocked Rooms, Room QR |
| `housekeeping` / `lost-and-found` | `src/features/housekeeping/HousekeepingModuleScreen.tsx` | More -> Operations | 4 Subtabs: HK Board, Task Queue, Laundry & Linen, Lost & Found |
| `inventory` | `src/features/inventory/InventoryModuleScreen.tsx` | More -> Operations | 5 Subtabs: Products & Stock IN/OUT, Reorder Alerts, Purchase Orders, Suppliers, Valuation |
| `guests` | `src/features/guests/GuestsScreen.tsx` | More -> Revenue | 3 Subtabs: All Guests, In-House, Repeat Guests (+ Call & WhatsApp) |
| `reports` | `src/features/reports/ReportsModuleScreen.tsx` | More -> Revenue | 11 Subtabs: Reports Hub (12 cards), Daily Collection (Single Day + Date Range + Presets + PDF/Email), Daily Sales, Night Audit, Arrivals & Dep, In-House, Pending Dues, GSTR-1 CSV, Police/C-Form, OTA Payouts, Water Logs |
| `ota` / `booking-engine` | `src/features/ota/OtaModuleScreen.tsx` | More -> Revenue | 8 Subtabs: Channels, Room Mapping, Two-Way Push, OTA Feed, Settlements, Sync Logs, Aiosell CM, Direct Booking Engine |
| `hrm` / `users` | `src/features/hrm/HrmModuleScreen.tsx` | More -> Admin | 7 Subtabs: Staff Directory, Add Staff (+ 16-Module RBAC), Roles & RBAC, Attendance, Payroll (+ Payslip Email), Shift Roster, Leaves |
| `audit-logs` | `src/features/admin/AuditAndNotificationsScreens.tsx` | More -> Admin | Paginated Immutable Server Audit Logs + Search + CSV Export |
| `notifications` | `src/features/admin/AuditAndNotificationsScreens.tsx` | Header Bell / More | Live Notifications List + Mark Read / Mark All Read |
| `settings` / `subscription` | `src/features/settings/SettingsModuleScreen.tsx` | More -> Admin | 7 Subtabs: Master Setup, Tax & Dynamic Invoice Series, Payment & UPI, WhatsApp Template, Coupons, SaaS Subscription Renewal, App & Account (Env Switch + Sign Out) |

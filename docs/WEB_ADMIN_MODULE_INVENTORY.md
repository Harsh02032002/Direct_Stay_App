# Web `/admin` Complete Module & Submodule Inventory

Audited directly from `src/components/Sidebar.tsx`, `src/pms-integrated/IntegratedAdminHub.tsx`, `src/components/*`, and `server.ts`.

| # | Web Main Module | Primary Web Component(s) | Submodules / Tabs Discovered |
|---|---|---|---|
| 1 | Dashboard | `DashboardModule` | Global Search, Operational Date, 6 KPIs, 4 Summary Cards, Live Room Rack + Filters, Room Actions (Check-In, Assign, Move, Clean/Dirty, Block), Arrivals & Departures |
| 2 | Stay Overview | `CalendarBookingView` | Monthly/Weekly Tape Chart, Daily Board, Occupancy Forecast, Unallocated Bookings, Quick Create/Edit |
| 3 | Front Office | `FrontDeskView`, `ReservationView`, `CheckInFormView` | Reservations (All/Individual/Group/Corporate/Event/OTA/Walk-In), Check-In / New (5-section v3 form: Multi-room, Backdated, Open Stay, Extra Bed/Person, Meal Plan, ID Upload, Foreign C-Form, 3 GST modes, NC ₹0, B2B GSTIN, Split Payment, GRC), In-House Guests, Today's/Tomorrow's Arrivals, Today's/Tomorrow's Departures, Pending Checkout, Checkout & Undo / Revise / Credit Notes, Water Bottles, Guest Services, Travel Agents, Deleted / Cancelled |
| 4 | Point of Sale (POS) | `PosModule`, `FoodAdvanceBookingPanel` | POS Terminal (Dine-In, Room Service, Takeaway, Categories, Variants, Cart, Discounts), Tables & Table Settle, Current Orders, Order History, Kitchen Display (KDS / KOT), Advance Food Booking, Menu Master, Digital Menu QR & F&B Sales |
| 5 | Billing & Invoices | `InvoiceManagementView`, `FrontDeskView` | All Invoices, Unpaid / Pending Dues, GST Invoices, Non-GST Bills of Supply, Corporate B2B, Credit Notes, Superseded Protection, Collect Payment, Refund, Edit & Reissue, Classic Invoice PDF/Print/Email |
| 6 | Financial Hub | `FinanceModule` | 12 Subtabs: Finance Overview, Income Ledger, Expense Register (Create/Approve/Pay), Petty Cash, Cash & Bank A/c, Payment Vouchers, Receipt Vouchers, Vendor Payments, Owner/Director Drawings, Staff Reimbursements, Daily Shift Closing, P&L & GST Summary |
| 7 | Reports & Graphs | `ReportsHub`, `ReportsModule`, `DailyCollectionSheet` | Reports Hub Catalog, Authoritative Daily Collection Sheet (Single Day & Date Range + Presets), Daily Sales, Cash Drawer, Night Audit & Close Business Day, Arrivals & Departures, In-House List, Pending Dues, GSTR-1 CSV, Police Sarai / Form C, OTA Payouts, Water Logs, Daily Sales Email |
| 8 | Guests & CRM | `GuestUserListView` | All Guests, In-House, Repeat Guests, Spend Summary, KYC Proof, Call & WhatsApp |
| 9 | Property & Rooms | `RoomManagementView`, `BuildingFloorView` | Rooms Dashboard, Add Single Room, Bulk Room Range, Categories & Rack Rates, Buildings & Floors, Blocked Rooms, Room QR Codes |
| 10 | Housekeeping | `HousekeepingModule` | HK Status Board (`Dirty -> Inspection -> Clean`), Attendant Task Queue, Laundry & Linen Orders |
| 11 | Lost & Found | `LostAndFoundWorkspace` | Register Found Item, Stored Items Inventory, Mark Returned |
| 12 | Inventory & Store | `InventoryModule`, `InventoryView` | Products & Stock IN/OUT, Low Stock Reorder Alerts, Purchase Orders, Suppliers, Stock Valuation |
| 13 | HRM & Users | `StaffManagementView` | Staff Directory, Onboarding & Login Credentials (Email/WhatsApp), 16-Module RBAC Matrix, Daily Attendance, Monthly Payroll & Payslip Email, Shift Roster, Leaves |
| 14 | OTA Channel Manager | `OtaManagerModule`, `AiosellChannelPanel` | Channels & Test/Toggle Connection, Room Mapping, Two-Way Rates & Inventory Push, OTA Booking Feed, Settlements, Sync Logs, Aiosell Config & Push |
| 15 | Direct Booking Engine | `PublicBookingModule` | Direct Zero-Commission Property Booking Link & Share |
| 16 | Configuration & Subscription | `ProfileSettingsView` | Master Setup, Tax & Dynamic Invoice Numbering Series, Payment & UPI Config, WhatsApp Template, Coupons, SaaS Subscription Renewal (UTR Submission), Personal Profile (Non-Admin) |
| 17 | Administration | `AuditLogsView`, `NotificationsPanel` | Immutable Audit Logs (`/api/audit-logs`, Search, Pagination, CSV Export) & Real-Time Notifications Center (`/api/notifications`, SSE, Mark Read / All Read) |

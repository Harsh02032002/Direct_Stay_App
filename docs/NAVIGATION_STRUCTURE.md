# Mobile Navigation Architecture

## 1. Persistent 5-Tab Bottom Navigation (`BottomNavigation.tsx`)
Designed specifically for hotel receptionists, managers, and owners — zero desktop sidebar clutter and zero giant 17-tile scroll wall on the Dashboard:

1. **Dashboard** (`dashboard`) — Executive KPIs, Quick Actions, Operational Summary, Live Room Rack, Today's Arrivals & Departures
2. **Front Desk** (`front-desk`) — All 13 Front Office submodules (Reservations, Check-In / New, In-House, Arrivals, Departures, Checkout & Undo, Water, Services, Agents, Trash)
3. **POS** (`pos`) — Mobile POS Terminal, Tables, Current Orders, KDS/KOT, History, Advance Food, Menu Master, Digital QR
4. **Finance** (`finance`) — All 12 Financial Hub subtabs (Overview, Income, Expenses, Petty Cash, Cash & Bank, Vouchers, Vendors, Owner Drawings, Reimbursements, Daily Closing, P&L & GST)
5. **More** (`more`) — Clean grouped launcher displaying all remaining RBAC-authorized modules:
   - **Operations**: Stay Overview & Tape Chart, Billing & Invoices, Property & Rooms, Housekeeping & Laundry, Lost & Found, Inventory & Store
   - **Revenue & Distribution**: Guest Directory & CRM, Reports & Graphs, OTA Channel Manager, Direct Booking Engine
   - **Management & Admin**: HRM Staff & Users, Audit Logs, Notifications Center, Configuration & Settings, Subscription & Billing, Sign Out

## 2. Submodule Navigation (`ModuleTabs.tsx`)
- Every main module displays its exact heading + horizontal scrollable submodule tabs preserving exact `/admin` names and logical order.
- Modules with more than 4 subtabs automatically display an accessible **`All (N) ▾`** quick-jump bottom sheet modal so staff can jump to any subtab in one tap without excessive horizontal scrolling.

## 3. Navigation Guards & Hardware Back Handling
- **RBAC Route Guard**: `App.tsx` checks `canAccessModule(nextModule, session, state)` before any navigation transition and filters both `BottomNavigation` and `MoreHubScreen`.
- **Android Hardware Back Button**: `BackHandler` pops the navigation history stack cleanly back to the previous module or Dashboard instead of exiting the app unexpectedly.
- **Contextual Prefills**: Tapping any room on the Live Room Rack or any empty cell on the Stay Overview Tape Chart navigates directly into `Front Desk -> Check-In / New` with `roomNumber`, `checkInDate`, `checkOutDate`, `rate`, and `mode` pre-populated.

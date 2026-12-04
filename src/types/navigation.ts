export type PrimaryTabId = 'dashboard' | 'front-desk' | 'pos' | 'finance' | 'more';

export type AdminModuleKey =
  | 'dashboard'
  | 'stay-overview'
  | 'front-desk'
  | 'pos'
  | 'finance'
  | 'billing'
  | 'reports'
  | 'guests'
  | 'rooms'
  | 'housekeeping'
  | 'inventory'
  | 'hrm'
  | 'lost-and-found'
  | 'ota'
  | 'booking-engine'
  | 'users'
  | 'audit-logs'
  | 'notifications'
  | 'settings'
  | 'subscription'
  | 'more';

export interface RoutePrefill {
  roomNumber?: string;
  checkInDate?: string;
  checkOutDate?: string;
  rate?: number;
  bookingId?: string;
  bookingType?: 'Individual' | 'Group' | 'Corporate' | 'Event / Banquet';
  guestName?: string;
  mobile?: string;
  email?: string;
  companyName?: string;
  gstNumber?: string;
  mode?: 'checkin' | 'advance';
}

export interface NavigationContextState {
  activeModule: AdminModuleKey;
  activeSubTab: string;
  prefill?: RoutePrefill;
  history: Array<{ module: AdminModuleKey; subTab: string }>;
  navigate: (module: AdminModuleKey, subTab?: string, prefill?: RoutePrefill) => void;
  goBack: () => boolean;
}

import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../apiClient';
import { pmsQueryKeys } from '../queryKeys';
import {
  PmsStateSnapshot,
  AuditLogItem,
  AppNotificationItem,
  HotelProfile,
} from '../../types/pms';

const EMPTY_STATE: PmsStateSnapshot = {
  _stateRevision: 0,
  hotels: [],
  rooms: [],
  bookings: [],
  checkins: [],
  invoices: [],
  posItems: [],
  posCategories: [],
  posTables: [],
  posOrders: [],
  posAdvanceBookings: [],
  cleaningLogs: [],
  laundryOrders: [],
  lostAndFound: [],
  inventoryProducts: [],
  inventoryPurchases: [],
  vendors: [],
  otaChannels: [],
  travelAgents: [],
  expenses: [],
  pettyCash: [],
  cashBankAccounts: [],
  vouchers: [],
  handovers: [],
  ownerPayments: [],
  reimbursements: [],
  otherIncome: [],
  dailyClosings: [],
  waterBottles: [],
  staff: [],
  rolePermissions: [],
  auditLogs: [],
  notifications: [],
  packages: [],
  systemWebsite: undefined,
};

function filterByHotel<T = any>(items: any[] | undefined, hotelId: string): T[] {
  if (!Array.isArray(items)) return [];
  if (!hotelId || hotelId === 'SUPERADMIN') return items as T[];
  return items.filter((item) => !item?.hotelId || String(item.hotelId) === String(hotelId)) as T[];
}

export function normalizeStateForHotel(raw: any, hotelId: string): PmsStateSnapshot {
  if (!raw || typeof raw !== 'object') return EMPTY_STATE;
  return {
    _stateRevision: Number(raw._stateRevision || 0),
    hotels: Array.isArray(raw.hotels) ? raw.hotels : [],
    rooms: filterByHotel(raw.rooms, hotelId),
    bookings: filterByHotel(raw.bookings, hotelId),
    checkins: filterByHotel(raw.checkins, hotelId),
    invoices: filterByHotel(raw.invoices, hotelId),
    posItems: filterByHotel(raw.posItems, hotelId),
    posCategories: filterByHotel(raw.posCategories, hotelId),
    posTables: filterByHotel(raw.posTables, hotelId),
    posOrders: filterByHotel(raw.posOrders, hotelId),
    posAdvanceBookings: filterByHotel(raw.posAdvanceBookings, hotelId),
    cleaningLogs: filterByHotel(raw.cleaningLogs, hotelId),
    laundryOrders: filterByHotel(raw.laundryOrders, hotelId),
    lostAndFound: filterByHotel(raw.lostAndFound, hotelId),
    inventoryProducts: filterByHotel(raw.inventoryProducts, hotelId),
    inventoryPurchases: filterByHotel(raw.inventoryPurchases, hotelId),
    vendors: filterByHotel(raw.vendors, hotelId),
    otaChannels: filterByHotel(raw.otaChannels, hotelId),
    travelAgents: filterByHotel(raw.travelAgents, hotelId),
    expenses: filterByHotel(raw.expenses, hotelId),
    pettyCash: filterByHotel(raw.pettyCash, hotelId),
    cashBankAccounts: filterByHotel(raw.cashBankAccounts, hotelId),
    vouchers: filterByHotel(raw.vouchers, hotelId),
    handovers: filterByHotel(raw.handovers, hotelId),
    ownerPayments: filterByHotel(raw.ownerPayments, hotelId),
    reimbursements: filterByHotel(raw.reimbursements, hotelId),
    otherIncome: filterByHotel(raw.otherIncome, hotelId),
    dailyClosings: filterByHotel(raw.dailyClosings, hotelId),
    waterBottles: filterByHotel(raw.waterBottles, hotelId),
    staff: filterByHotel(raw.staff, hotelId),
    rolePermissions: filterByHotel(raw.rolePermissions, hotelId),
    auditLogs: filterByHotel(raw.auditLogs, hotelId),
    notifications: filterByHotel(raw.notifications, hotelId),
    packages: Array.isArray(raw.packages) ? raw.packages : [],
    systemWebsite: raw.systemWebsite,
  };
}

export function usePmsStateQuery(hotelId?: string) {
  return useQuery({
    queryKey: pmsQueryKeys.state(hotelId || ''),
    enabled: Boolean(hotelId),
    queryFn: async (): Promise<{ state: PmsStateSnapshot; rawData: any; hotel: HotelProfile | null; updatedAt?: string }> => {
      const res = await apiRequest<{ success: boolean; data: any; updatedAt?: string }>(
        `/api/db/state?hotelId=${encodeURIComponent(hotelId || '')}`
      );
      const rawData = res?.data || {};
      const state = normalizeStateForHotel(rawData, hotelId || '');
      const hotel =
        state.hotels.find((h) => String(h.id) === String(hotelId)) ||
        state.hotels[0] ||
        null;
      return { state, rawData, hotel, updatedAt: res?.updatedAt };
    },
  });
}

export function useDailyCollectionQuery(
  hotelId: string | undefined,
  fromDate: string,
  toDate: string,
  search = ''
) {
  return useQuery({
    queryKey: pmsQueryKeys.dailyCollection(hotelId || '', fromDate, toDate, search),
    enabled: Boolean(hotelId && fromDate && toDate),
    queryFn: async () => {
      const params = new URLSearchParams({
        hotelId: hotelId || '',
        date: toDate,
        fromDate,
        toDate,
      });
      if (search.trim()) params.set('search', search.trim());
      return apiRequest<any>(`/api/reports/daily-collection?${params.toString()}`);
    },
  });
}

export function useFinanceHubQuery(
  hotelId: string | undefined,
  fromDate: string,
  toDate: string,
  date: string
) {
  return useQuery({
    queryKey: pmsQueryKeys.financeHub(hotelId || '', fromDate, toDate, date),
    enabled: Boolean(hotelId && fromDate && toDate),
    queryFn: async () => {
      const params = new URLSearchParams({
        hotelId: hotelId || '',
        fromDate,
        toDate,
        date,
        includePreviousDay: '1',
      });
      return apiRequest<any>(`/api/finance/hub-summary?${params.toString()}`);
    },
  });
}

export function useAuditLogsQuery(
  hotelId: string | undefined,
  filters: { page?: number; limit?: number; search?: string; action?: string; from?: string; to?: string } = {}
) {
  return useQuery({
    queryKey: pmsQueryKeys.auditLogs(hotelId || '', filters),
    enabled: Boolean(hotelId),
    queryFn: async () => {
      const params = new URLSearchParams({
        hotelId: hotelId || '',
        page: String(filters.page || 1),
        limit: String(filters.limit || 50),
      });
      if (filters.search?.trim()) params.set('search', filters.search.trim());
      if (filters.action && filters.action !== 'All') params.set('action', filters.action);
      if (filters.from) params.set('from', filters.from);
      if (filters.to) params.set('to', filters.to);
      return apiRequest<{
        success: boolean;
        total: number;
        page: number;
        totalPages: number;
        logs: AuditLogItem[];
      }>(`/api/audit-logs?${params.toString()}`);
    },
  });
}

export function useNotificationsQuery(hotelId?: string, unreadOnly = false) {
  return useQuery({
    queryKey: pmsQueryKeys.notifications(hotelId || '', unreadOnly),
    enabled: Boolean(hotelId),
    queryFn: async () => {
      const params = new URLSearchParams({
        page: '1',
        limit: '20',
        unreadOnly: unreadOnly ? 'true' : 'false',
      });
      return apiRequest<{
        success: boolean;
        unreadCount: number;
        totalCount: number;
        notifications: AppNotificationItem[];
      }>(`/api/notifications?${params.toString()}`);
    },
  });
}

export function useUnreadNotificationsCount(hotelId?: string) {
  return useQuery({
    queryKey: pmsQueryKeys.unreadCount(hotelId || ''),
    enabled: Boolean(hotelId),
    queryFn: async () => {
      const res = await apiRequest<{ success: boolean; unreadCount: number }>(
        '/api/notifications/unread-count'
      );
      return Number(res?.unreadCount || 0);
    },
  });
}

export function useOtaStateQuery(hotelId?: string) {
  return useQuery({
    queryKey: pmsQueryKeys.otaState(hotelId || ''),
    enabled: Boolean(hotelId),
    queryFn: async () =>
      apiRequest<any>(`/api/ota/state?hotelId=${encodeURIComponent(hotelId || '')}`),
  });
}

export function useAiosellConfigQuery(hotelId?: string) {
  return useQuery({
    queryKey: pmsQueryKeys.aiosellConfig(hotelId || ''),
    enabled: Boolean(hotelId),
    queryFn: async () =>
      apiRequest<any>(`/api/ota/aiosell/config?hotelId=${encodeURIComponent(hotelId || '')}`),
  });
}

export function useInvoiceNumberingQuery(hotelId?: string) {
  return useQuery({
    queryKey: pmsQueryKeys.invoiceNumbering(hotelId || ''),
    enabled: Boolean(hotelId),
    queryFn: async () =>
      apiRequest<any>(
        `/api/hotels/${encodeURIComponent(hotelId || '')}/invoice-numbering-settings`
      ),
  });
}

export function useInvoiceConditionsQuery(hotelId?: string) {
  return useQuery({
    queryKey: pmsQueryKeys.invoiceConditions(hotelId || ''),
    enabled: Boolean(hotelId),
    queryFn: async () =>
      apiRequest<any>(`/api/invoices/conditions?hotelId=${encodeURIComponent(hotelId || '')}`),
  });
}

export function useCustomGuestsQuery(hotelId?: string) {
  return useQuery({
    queryKey: pmsQueryKeys.customGuests(hotelId || ''),
    enabled: Boolean(hotelId),
    queryFn: async () =>
      apiRequest<any>(`/api/custom-guests?hotelId=${encodeURIComponent(hotelId || '')}`),
  });
}

export function useGuestServicesQuery(hotelId?: string) {
  return useQuery({
    queryKey: pmsQueryKeys.guestServices(hotelId || ''),
    enabled: Boolean(hotelId),
    queryFn: async () =>
      apiRequest<any>(`/api/guest-services?hotelId=${encodeURIComponent(hotelId || '')}`),
  });
}

export function useDailySalesEmailScheduleQuery(hotelId?: string) {
  return useQuery({
    queryKey: pmsQueryKeys.dailyEmailSchedule(hotelId || ''),
    enabled: Boolean(hotelId),
    queryFn: async () =>
      apiRequest<any>(
        `/api/reports/daily-sales-email/schedule?hotelId=${encodeURIComponent(hotelId || '')}`
      ),
  });
}

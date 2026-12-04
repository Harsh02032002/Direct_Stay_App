export const pmsQueryKeys = {
  all: (hotelId: string) => ['pms', hotelId] as const,
  state: (hotelId: string) => ['pms', hotelId, 'state'] as const,
  dailyCollection: (hotelId: string, fromDate: string, toDate: string, search = '') =>
    ['pms', hotelId, 'daily-collection', fromDate, toDate, search] as const,
  financeHub: (hotelId: string, fromDate: string, toDate: string, date: string) =>
    ['pms', hotelId, 'finance-hub', fromDate, toDate, date] as const,
  auditLogs: (hotelId: string, filters: { page?: number; search?: string; action?: string; from?: string; to?: string }) =>
    ['pms', hotelId, 'audit-logs', filters] as const,
  notifications: (hotelId: string, unreadOnly = false) =>
    ['pms', hotelId, 'notifications', unreadOnly] as const,
  unreadCount: (hotelId: string) => ['pms', hotelId, 'notifications-unread'] as const,
  otaState: (hotelId: string) => ['pms', hotelId, 'ota-state'] as const,
  aiosellConfig: (hotelId: string) => ['pms', hotelId, 'aiosell-config'] as const,
  invoiceNumbering: (hotelId: string) => ['pms', hotelId, 'invoice-numbering'] as const,
  invoiceConditions: (hotelId: string) => ['pms', hotelId, 'invoice-conditions'] as const,
  customGuests: (hotelId: string) => ['pms', hotelId, 'custom-guests'] as const,
  guestServices: (hotelId: string) => ['pms', hotelId, 'guest-services'] as const,
  dailyEmailSchedule: (hotelId: string) => ['pms', hotelId, 'daily-email-schedule'] as const,
};

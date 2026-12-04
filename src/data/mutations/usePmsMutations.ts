import { useMutation } from '@tanstack/react-query';
import { apiRequest, makeIdempotencyKey } from '../apiClient';
import { queryClient } from '../queryClient';
import { pmsQueryKeys } from '../queryKeys';
import { PmsStateSnapshot } from '../../types/pms';

function invalidateHotelScope(hotelId: string) {
  if (!hotelId) return;
  queryClient.invalidateQueries({ queryKey: pmsQueryKeys.all(hotelId) });
}

/**
 * Authoritative billing preview (non-mutating server math)
 */
export function useBillingPreviewMutation() {
  return useMutation({
    mutationFn: async (payload: Record<string, any>) =>
      apiRequest<any>('/api/billing/preview', { method: 'POST', body: payload }),
  });
}

/**
 * Authoritative Stay Check-In / Walk-In / Reservation conversion
 */
export function useCheckInMutation(hotelId: string) {
  return useMutation({
    mutationFn: async (payload: Record<string, any>) => {
      const key = payload.idempotencyKey || makeIdempotencyKey('checkin');
      return apiRequest<any>('/api/billing/stays/checkin', {
        method: 'POST',
        idempotencyKey: key,
        body: { ...payload, hotelId, idempotencyKey: key },
      });
    },
    onSuccess: () => invalidateHotelScope(hotelId),
  });
}

/**
 * Authoritative Checkout Finalize (Combined or Split Room + Food Bill)
 */
export function useCheckoutFinalizeMutation(hotelId: string) {
  return useMutation({
    mutationFn: async (payload: Record<string, any>) => {
      const key = payload.idempotencyKey || makeIdempotencyKey('checkout');
      return apiRequest<any>('/api/billing/checkout/finalize', {
        method: 'POST',
        idempotencyKey: key,
        body: { ...payload, hotelId, idempotencyKey: key },
      });
    },
    onSuccess: () => invalidateHotelScope(hotelId),
  });
}

/**
 * Authoritative Undo Checkout (restores stay, generates Credit Note)
 */
export function useCheckoutUndoMutation(hotelId: string) {
  return useMutation({
    mutationFn: async (payload: { stayId: string; checkinId?: string; bookingId?: string }) => {
      const key = makeIdempotencyKey('undo_checkout');
      return apiRequest<any>(
        `/api/billing/checkout/${encodeURIComponent(payload.stayId)}/undo`,
        {
          method: 'POST',
          idempotencyKey: key,
          body: {
            hotelId,
            checkinId: payload.checkinId,
            bookingId: payload.bookingId,
            idempotencyKey: key,
          },
        }
      );
    },
    onSuccess: () => invalidateHotelScope(hotelId),
  });
}

/**
 * Authoritative Revise Checked-Out Stay (supersedes old invoice & issues revised)
 */
export function useCheckoutReviseMutation(hotelId: string) {
  return useMutation({
    mutationFn: async (payload: { stayId: string; [k: string]: any }) => {
      const key = makeIdempotencyKey('revise_checkout');
      return apiRequest<any>(
        `/api/billing/checkout/${encodeURIComponent(payload.stayId)}/revise`,
        {
          method: 'POST',
          idempotencyKey: key,
          body: { ...payload, hotelId, idempotencyKey: key },
        }
      );
    },
    onSuccess: () => invalidateHotelScope(hotelId),
  });
}

/**
 * Authoritative Invoice Edit / Scoped Reissue (protects superseded bills)
 */
export function useInvoiceReissueMutation(hotelId: string) {
  return useMutation({
    mutationFn: async (payload: { invoiceId: string; [k: string]: any }) => {
      const key = makeIdempotencyKey('inv_reissue');
      return apiRequest<any>(
        `/api/billing/invoices/${encodeURIComponent(payload.invoiceId)}/reissue`,
        {
          method: 'POST',
          idempotencyKey: key,
          body: { ...payload, hotelId, idempotencyKey: key },
        }
      );
    },
    onSuccess: () => invalidateHotelScope(hotelId),
  });
}

/**
 * Authoritative Invoice Generate (manual / separate invoice)
 */
export function useInvoiceGenerateMutation(hotelId: string) {
  return useMutation({
    mutationFn: async (payload: Record<string, any>) =>
      apiRequest<any>('/api/invoices/generate', {
        method: 'POST',
        body: { ...payload, hotelId },
      }),
    onSuccess: () => invalidateHotelScope(hotelId),
  });
}

/**
 * Authoritative Payment Collection (/api/payments/record)
 */
export function useRecordPaymentMutation(hotelId: string) {
  return useMutation({
    mutationFn: async (payload: Record<string, any>) => {
      const key = payload.idempotencyKey || makeIdempotencyKey('pay');
      return apiRequest<any>('/api/payments/record', {
        method: 'POST',
        idempotencyKey: key,
        body: { ...payload, hotelId, idempotencyKey: key },
      });
    },
    onSuccess: () => invalidateHotelScope(hotelId),
  });
}

/**
 * Authoritative Refund (/api/payments/refund)
 */
export function useRefundPaymentMutation(hotelId: string) {
  return useMutation({
    mutationFn: async (payload: Record<string, any>) => {
      const key = payload.idempotencyKey || makeIdempotencyKey('refund');
      return apiRequest<any>('/api/payments/refund', {
        method: 'POST',
        idempotencyKey: key,
        body: { ...payload, hotelId, idempotencyKey: key },
      });
    },
    onSuccess: () => invalidateHotelScope(hotelId),
  });
}

/**
 * Authoritative POS Order Create/Update (/api/pos/orders)
 */
export function usePosOrderMutation(hotelId: string) {
  return useMutation({
    mutationFn: async (payload: Record<string, any>) => {
      const key = payload.idempotencyKey || makeIdempotencyKey('pos_order');
      return apiRequest<any>('/api/pos/orders', {
        method: 'POST',
        idempotencyKey: key,
        body: { ...payload, hotelId, idempotencyKey: key },
      });
    },
    onSuccess: () => invalidateHotelScope(hotelId),
  });
}

/**
 * Authoritative POS Order Settle (/api/pos/orders/:id/settle)
 */
export function usePosSettleMutation(hotelId: string) {
  return useMutation({
    mutationFn: async (payload: { orderId: string; payments: any[] }) => {
      const key = makeIdempotencyKey('pos_settle');
      return apiRequest<any>(
        `/api/pos/orders/${encodeURIComponent(payload.orderId)}/settle`,
        {
          method: 'POST',
          idempotencyKey: key,
          body: { hotelId, payments: payload.payments, idempotencyKey: key },
        }
      );
    },
    onSuccess: () => invalidateHotelScope(hotelId),
  });
}

/**
 * Authoritative POS Table Settle (/api/pos/tables/:tableId/settle)
 */
export function usePosTableSettleMutation(hotelId: string) {
  return useMutation({
    mutationFn: async (payload: { tableId: string; orderIds?: string[]; payments: any[] }) => {
      const key = makeIdempotencyKey('pos_table_settle');
      return apiRequest<any>(
        `/api/pos/tables/${encodeURIComponent(payload.tableId)}/settle`,
        {
          method: 'POST',
          idempotencyKey: key,
          body: {
            hotelId,
            orderIds: payload.orderIds,
            payments: payload.payments,
            idempotencyKey: key,
          },
        }
      );
    },
    onSuccess: () => invalidateHotelScope(hotelId),
  });
}

/**
 * Authoritative Finance Mutations (/api/finance/*)
 */
export function useCreateExpenseMutation(hotelId: string) {
  return useMutation({
    mutationFn: async (payload: Record<string, any>) => {
      const reqId = payload.requestId || makeIdempotencyKey('expense');
      return apiRequest<any>('/api/finance/expenses', {
        method: 'POST',
        body: { ...payload, hotelId, requestId: reqId, idempotencyKey: reqId },
      });
    },
    onSuccess: () => invalidateHotelScope(hotelId),
  });
}

export function useApproveExpenseMutation(hotelId: string) {
  return useMutation({
    mutationFn: async (payload: { expenseId: string; decision: 'Approved' | 'Rejected'; notes?: string }) =>
      apiRequest<any>(
        `/api/finance/expenses/${encodeURIComponent(payload.expenseId)}/approve`,
        {
          method: 'POST',
          body: { hotelId, decision: payload.decision, notes: payload.notes },
        }
      ),
    onSuccess: () => invalidateHotelScope(hotelId),
  });
}

export function usePayExpenseMutation(hotelId: string) {
  return useMutation({
    mutationFn: async (payload: { expenseId: string; amount?: number; paymentMethod?: string; referenceNo?: string; notes?: string }) =>
      apiRequest<any>(
        `/api/finance/expenses/${encodeURIComponent(payload.expenseId)}/pay`,
        {
          method: 'POST',
          body: { ...payload, hotelId, requestId: makeIdempotencyKey('exp_pay') },
        }
      ),
    onSuccess: () => invalidateHotelScope(hotelId),
  });
}

export function useOwnerTransactionMutation(hotelId: string) {
  return useMutation({
    mutationFn: async (payload: Record<string, any>) =>
      apiRequest<any>('/api/finance/owner-transactions', {
        method: 'POST',
        body: { ...payload, hotelId, requestId: makeIdempotencyKey('owner_tx') },
      }),
    onSuccess: () => invalidateHotelScope(hotelId),
  });
}

/**
 * Authoritative Daily Closing & Night Audit (/api/reports/daily-closing & /api/reports/night-audit)
 */
export function useDailyClosingMutation(hotelId: string, mode: 'daily_closing' | 'night_audit' = 'daily_closing') {
  return useMutation({
    mutationFn: async (payload: Record<string, any>) => {
      const key = makeIdempotencyKey(mode);
      const path = mode === 'night_audit' ? '/api/reports/night-audit' : '/api/reports/daily-closing';
      return apiRequest<any>(path, {
        method: 'POST',
        idempotencyKey: key,
        body: { ...payload, hotelId, requestId: key, idempotencyKey: key },
      });
    },
    onSuccess: () => invalidateHotelScope(hotelId),
  });
}

/**
 * Authoritative State Sync (/api/db/sync) with revision conflict auto-retry
 * Used for operational mutations (Rooms, Housekeeping, Laundry, Lost & Found, Inventory, HRM,
 * Settings, Petty Cash, Vouchers, Cash/Bank, Travel Agents, Reservations, POS Menu/Tables).
 */
export function useSyncPatchMutation(hotelId: string) {
  return useMutation({
    mutationFn: async (
      patcher: (currentRaw: any, scopedState: PmsStateSnapshot) => Partial<Record<string, any>>
    ) => {
      const attempt = async (retryCount: number): Promise<any> => {
        const fresh = await apiRequest<{ success: boolean; data: any }>(
          `/api/db/state?hotelId=${encodeURIComponent(hotelId)}`
        );
        const currentRaw = fresh?.data || {};
        const expectedRevision = Number(currentRaw._stateRevision || 0);
        const patch = patcher(currentRaw, currentRaw as PmsStateSnapshot);
        const nextData = {
          ...currentRaw,
          ...patch,
          _stateRevision: expectedRevision,
        };
        try {
          return await apiRequest<any>('/api/db/sync', {
            method: 'POST',
            body: { data: nextData, expectedRevision },
          });
        } catch (err: any) {
          if (err?.status === 409 && retryCount < 2) {
            return attempt(retryCount + 1);
          }
          throw err;
        }
      };
      return attempt(0);
    },
    onSuccess: () => invalidateHotelScope(hotelId),
  });
}

export function useGuestServiceMutation(hotelId: string) {
  return useMutation({
    mutationFn: async (payload: { mode: 'create' | 'allocate'; body: Record<string, any> }) => {
      const reqId = makeIdempotencyKey('guest_svc');
      const path = payload.mode === 'create' ? '/api/guest-services' : '/api/guest-services/allocate';
      return apiRequest<any>(path, {
        method: 'POST',
        body: { ...payload.body, hotelId, requestId: reqId },
      });
    },
    onSuccess: () => invalidateHotelScope(hotelId),
  });
}

export function useOtaActionMutation(hotelId: string) {
  return useMutation({
    mutationFn: async (payload: { path: string; method?: 'POST' | 'DELETE'; body?: Record<string, any> }) =>
      apiRequest<any>(payload.path, {
        method: payload.method || 'POST',
        body: payload.body ? { ...payload.body, hotelId } : undefined,
      }),
    onSuccess: () => invalidateHotelScope(hotelId),
  });
}

export function useInvoiceNumberingMutation(hotelId: string) {
  return useMutation({
    mutationFn: async (settings: Record<string, any>) =>
      apiRequest<any>(
        `/api/hotels/${encodeURIComponent(hotelId)}/invoice-numbering-settings`,
        { method: 'PUT', body: settings }
      ),
    onSuccess: () => invalidateHotelScope(hotelId),
  });
}

export function useSubscriptionRenewMutation(hotelId: string) {
  return useMutation({
    mutationFn: async (payload: { plan: string; utrNumber: string; paymentMethod?: string }) =>
      apiRequest<any>('/api/subscriptions/renew-request', {
        method: 'POST',
        body: { ...payload, hotelId },
      }),
    onSuccess: () => invalidateHotelScope(hotelId),
  });
}

export function useMarkNotificationReadMutation(hotelId: string) {
  return useMutation({
    mutationFn: async (id?: string) => {
      if (!id) {
        return apiRequest<any>('/api/notifications/read-all', { method: 'PATCH' });
      }
      return apiRequest<any>(`/api/notifications/${encodeURIComponent(id)}/read`, {
        method: 'PATCH',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: pmsQueryKeys.notifications(hotelId) });
      queryClient.invalidateQueries({ queryKey: pmsQueryKeys.unreadCount(hotelId) });
    },
  });
}

export function useEmailDispatchMutation() {
  return useMutation({
    mutationFn: async (payload: { path: string; body: Record<string, any> }) =>
      apiRequest<any>(payload.path, { method: 'POST', body: payload.body }),
  });
}

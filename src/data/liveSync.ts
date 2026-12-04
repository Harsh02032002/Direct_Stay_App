import { useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus, Platform } from 'react-native';
import { apiClientConfig, apiRequest } from './apiClient';
import { queryClient } from './queryClient';
import { pmsQueryKeys } from './queryKeys';

export type SyncStatus = 'live' | 'syncing' | 'reconnecting';

/**
 * Multi-device realtime synchronization:
 * - On Web: attaches native EventSource to /api/notifications/stream?token=...
 * - On Native (Android/iOS) & Web fallback: lightweight /api/db/revision probe every 12s
 *   plus immediate invalidation on AppState -> active (foreground resume).
 */
export function useLivePmsSync(hotelId?: string, token?: string) {
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('live');
  const [lastSyncedAt, setLastSyncedAt] = useState<Date>(new Date());
  const lastRevisionRef = useRef<number | null>(null);

  useEffect(() => {
    if (!hotelId || !token) return;
    let disposed = false;
    let eventSource: EventSource | null = null;
    let pollTimer: ReturnType<typeof setInterval> | null = null;

    const triggerRefresh = (reason: string) => {
      if (disposed) return;
      setSyncStatus('syncing');
      queryClient.invalidateQueries({ queryKey: pmsQueryKeys.all(hotelId) }).finally(() => {
        if (!disposed) {
          setLastSyncedAt(new Date());
          setSyncStatus('live');
        }
      });
      if (__DEV__ && reason === 'sse') {
        // silent in prod
      }
    };

    const probeRevision = async () => {
      if (disposed) return;
      try {
        const res = await apiRequest<{ success: boolean; revision: number }>('/api/db/revision', {
          timeoutMs: 8000,
        });
        if (typeof res?.revision === 'number') {
          if (lastRevisionRef.current !== null && res.revision !== lastRevisionRef.current) {
            lastRevisionRef.current = res.revision;
            triggerRefresh('revision');
          } else {
            lastRevisionRef.current = res.revision;
            setSyncStatus('live');
          }
        }
      } catch {
        if (!disposed) setSyncStatus('reconnecting');
      }
    };

    // Web EventSource SSE stream for sub-second Web <-> Mobile sync
    if (Platform.OS === 'web' && typeof EventSource !== 'undefined') {
      try {
        const base = apiClientConfig.getBaseUrl().replace(/\/+$/, '');
        const url = `${base}/api/notifications/stream?token=${encodeURIComponent(token)}`;
        eventSource = new EventSource(url);
        eventSource.addEventListener('connected', () => {
          if (!disposed) setSyncStatus('live');
        });
        eventSource.addEventListener('state_changed', (ev: any) => {
          try {
            const payload = JSON.parse(ev.data || '{}');
            if (payload?.hotelIds && Array.isArray(payload.hotelIds) && !payload.hotelIds.includes(hotelId)) {
              return;
            }
            if (typeof payload?.revision === 'number') {
              if (lastRevisionRef.current === payload.revision) return;
              lastRevisionRef.current = payload.revision;
            }
          } catch {
            // refresh anyway
          }
          triggerRefresh('sse');
        });
        eventSource.addEventListener('notification', () => {
          queryClient.invalidateQueries({ queryKey: pmsQueryKeys.notifications(hotelId) });
          queryClient.invalidateQueries({ queryKey: pmsQueryKeys.unreadCount(hotelId) });
        });
        eventSource.onerror = () => {
          if (!disposed) setSyncStatus('reconnecting');
        };
      } catch {
        // fallback to revision polling
      }
    }

    // Lightweight revision polling (12s on native, 25s backup on web)
    pollTimer = setInterval(probeRevision, Platform.OS === 'web' ? 25000 : 12000);
    probeRevision();

    // Foreground resume refresh
    const appSub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        probeRevision();
        queryClient.invalidateQueries({ queryKey: pmsQueryKeys.state(hotelId) });
        queryClient.invalidateQueries({ queryKey: pmsQueryKeys.unreadCount(hotelId) });
      }
    });

    return () => {
      disposed = true;
      if (eventSource) {
        try {
          eventSource.close();
        } catch {
          // ignore
        }
      }
      if (pollTimer) clearInterval(pollTimer);
      appSub.remove();
    };
  }, [hotelId, token]);

  return { syncStatus, lastSyncedAt };
}

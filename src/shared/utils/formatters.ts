export function todayIstYmd(): string {
  const now = new Date();
  const istMs = now.getTime() + 5.5 * 60 * 60 * 1000;
  return new Date(istMs).toISOString().slice(0, 10);
}

export const getTodayIso = todayIstYmd;

export function addDaysYmd(baseYmd: string, delta: number): string {
  const [y, m, d] = baseYmd.split('-').map(Number);
  if (!y || !m || !d) return baseYmd;
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + delta);
  return dt.toISOString().slice(0, 10);
}

export const addDaysIso = addDaysYmd;

export function formatDdmmyyyy(ymd?: string): string {
  if (!ymd) return '-';
  const clean = String(ymd).slice(0, 10);
  const parts = clean.split('-');
  if (parts.length === 3 && parts[0].length === 4) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }
  return clean;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDateShort(ymd?: string): string {
  if (!ymd) return '—';
  const clean = String(ymd).slice(0, 10);
  const parts = clean.split('-').map(Number);
  if (parts.length === 3 && parts[0] > 1900 && parts[1] >= 1 && parts[1] <= 12) {
    return `${parts[2]} ${MONTHS[parts[1] - 1]}`;
  }
  return clean;
}

export function formatDateTime(iso?: string): string {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(iso);
  }
}

export function safeNum(val: unknown, fallback = 0): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

export function formatINR(val?: number | string | null): string {
  const n = Number(val || 0);
  if (!Number.isFinite(n)) return '₹0';
  return `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export const formatCurrency = formatINR;

export function formatINRCompact(val?: number | string | null): string {
  const n = Math.round(Number(val || 0));
  if (!Number.isFinite(n)) return '₹0';
  return `₹${n.toLocaleString('en-IN')}`;
}

export function daysBetweenYmd(startYmd?: string, endYmd?: string): number {
  if (!startYmd || !endYmd) return 1;
  const a = new Date(`${startYmd.slice(0, 10)}T00:00:00Z`).getTime();
  const b = new Date(`${endYmd.slice(0, 10)}T00:00:00Z`).getTime();
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 1;
  return Math.max(1, Math.round((b - a) / 86400000));
}

export const calcNights = daysBetweenYmd;

export function createIdempotencyKey(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function isModuleAuthorized(
  allowedModules: string[] | undefined,
  role: string | undefined,
  rbacTab: string
): boolean {
  const r = String(role || '').toLowerCase();
  if (!r || r === 'admin' || r === 'owner' || r === 'superadmin') return true;
  if (!Array.isArray(allowedModules) || allowedModules.length === 0) return true;
  return allowedModules.includes(rbacTab) || allowedModules.includes('all');
}

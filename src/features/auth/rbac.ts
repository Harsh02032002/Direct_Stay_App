import { AdminModuleKey } from '../../types/navigation';
import { AdminSession, PmsStateSnapshot } from '../../types/pms';

/**
 * Maps mobile AdminModuleKey -> web /admin RBAC module IDs from Sidebar.tsx & StaffManagementView.tsx.
 * Strictly preserves exact web role and module permissions.
 */
const MODULE_TO_WEB_RBAC: Record<AdminModuleKey, string[]> = {
  dashboard: ['dashboard'],
  'stay-overview': ['stay-overview', 'front-office'],
  'front-desk': ['front-office', 'reservation', 'checkin', 'checkout'],
  pos: ['pos'],
  finance: ['finance'],
  billing: ['front-office', 'billing', 'invoices', 'finance'],
  reports: ['reports'],
  guests: ['guests', 'front-office', 'users'],
  rooms: ['rooms', 'property'],
  housekeeping: ['housekeeping'],
  'lost-and-found': ['housekeeping', 'lost-and-found'],
  inventory: ['inventory'],
  hrm: ['hrm', 'staff'],
  ota: ['ota'],
  'booking-engine': ['booking-engine', 'ota'],
  users: ['hrm', 'users', 'staff'],
  'audit-logs': ['audit-logs', 'admin-logs'],
  notifications: ['notifications', 'dashboard'],
  settings: ['settings', 'profile'],
  subscription: ['settings', 'subscription'],
  more: ['dashboard'],
};

export function isFullAdminRole(role?: string, rawRole?: string): boolean {
  const r = String(rawRole || role || '').trim().toLowerCase();
  return (
    r === 'superadmin' ||
    r === 'super_admin' ||
    r === 'owner' ||
    r === 'hotel_owner' ||
    r === 'hotelowner' ||
    r === 'admin' ||
    r === 'hotel_admin' ||
    r === 'hoteladmin'
  );
}

export function isFinanceApproverRole(role?: string, rawRole?: string): boolean {
  const r = String(rawRole || role || '').trim().toLowerCase();
  return isFullAdminRole(role, rawRole) || r === 'manager' || r === 'accounts' || r === 'accountant';
}

export function resolveAllowedModules(
  session: AdminSession | null,
  state?: PmsStateSnapshot | null
): Set<string> | 'ALL' {
  if (!session) return new Set();
  if (isFullAdminRole(session.role, session.rawRole)) {
    return 'ALL';
  }
  const staffAllowed = session.allowedModules || session.staff?.allowedModules;
  if (Array.isArray(staffAllowed) && staffAllowed.length > 0) {
    return new Set(staffAllowed.map((m) => String(m).toLowerCase()));
  }
  const roleName = String(session.rawRole || session.role || '').toLowerCase();
  const rolePerm = state?.rolePermissions?.find(
    (rp) => String(rp.roleName || '').toLowerCase() === roleName
  );
  if (rolePerm && Array.isArray(rolePerm.allowedModules) && rolePerm.allowedModules.length > 0) {
    return new Set(rolePerm.allowedModules.map((m) => String(m).toLowerCase()));
  }
  // Safe default operational defaults for staff without explicit role matrix
  if (roleName.includes('housekeeping')) {
    return new Set(['dashboard', 'housekeeping', 'lost-and-found', 'notifications', 'settings']);
  }
  if (roleName.includes('account')) {
    return new Set(['dashboard', 'finance', 'reports', 'billing', 'audit-logs', 'notifications', 'settings']);
  }
  if (roleName.includes('pos') || roleName.includes('kitchen') || roleName.includes('chef')) {
    return new Set(['dashboard', 'pos', 'inventory', 'notifications', 'settings']);
  }
  // Receptionist / Manager default operational set
  return new Set([
    'dashboard',
    'stay-overview',
    'front-office',
    'pos',
    'billing',
    'guests',
    'rooms',
    'housekeeping',
    'reports',
    'notifications',
    'settings',
  ]);
}

export function canAccessModule(
  moduleKey: AdminModuleKey,
  session: AdminSession | null,
  state?: PmsStateSnapshot | null
): boolean {
  if (!session) return false;
  if (moduleKey === 'more' || moduleKey === 'dashboard' || moduleKey === 'notifications' || moduleKey === 'settings') {
    return true;
  }
  const allowed = resolveAllowedModules(session, state);
  if (allowed === 'ALL') return true;
  const targets = MODULE_TO_WEB_RBAC[moduleKey] || [moduleKey];
  return targets.some((t) => allowed.has(t));
}

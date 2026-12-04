import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import {
  CalendarDays,
  Receipt,
  BarChart3,
  Users,
  BedDouble,
  Sparkles,
  SearchCheck,
  Boxes,
  UserCog,
  Globe,
  Link2,
  ShieldAlert,
  Bell,
  Settings,
  CreditCard,
  LogOut,
  ChevronRight,
} from 'lucide-react-native';
import { colors, radius, shadows } from '../../theme/theme';
import { AdminModuleKey } from '../../types/navigation';
import { AdminSession, HotelProfile, PmsStateSnapshot } from '../../types/pms';
import { canAccessModule } from '../auth/rbac';
import { useAuth } from '../auth/AuthContext';

interface MoreHubScreenProps {
  session: AdminSession;
  hotel: HotelProfile | null;
  state: PmsStateSnapshot;
  unreadNotifications: number;
  onSelectModule: (module: AdminModuleKey, subTab?: string) => void;
}

interface MoreItem {
  key: AdminModuleKey;
  subTab?: string;
  label: string;
  desc: string;
  group: 'Operations' | 'Revenue & Distribution' | 'Management & Admin';
  icon: any;
  badge?: string;
}

export function MoreHubScreen({
  session,
  hotel,
  state,
  unreadNotifications,
  onSelectModule,
}: MoreHubScreenProps) {
  const { logout } = useAuth();

  const items: MoreItem[] = [
    {
      key: 'stay-overview',
      subTab: 'tape-chart',
      label: 'Stay Overview & Tape Chart',
      desc: 'Room × Date matrix, forecast & unallocated stays',
      group: 'Operations',
      icon: CalendarDays,
    },
    {
      key: 'billing',
      subTab: 'all',
      label: 'Billing & Invoices',
      desc: 'Tax invoices, credit notes, reissue, PDF & refunds',
      group: 'Operations',
      icon: Receipt,
      badge: String(state.invoices.length),
    },
    {
      key: 'rooms',
      subTab: 'dashboard',
      label: 'Property & Rooms Setup',
      desc: 'Rooms, bulk range, categories, floors & QR codes',
      group: 'Operations',
      icon: BedDouble,
      badge: String(state.rooms.length),
    },
    {
      key: 'housekeeping',
      subTab: 'board',
      label: 'Housekeeping & Laundry',
      desc: 'Cleaning board, attendant queue & linen orders',
      group: 'Operations',
      icon: Sparkles,
      badge: String(state.rooms.filter((r) => r.status === 'Dirty').length || ''),
    },
    {
      key: 'lost-and-found',
      subTab: 'lost-found',
      label: 'Lost & Found',
      desc: 'Register found items, match & return to guests',
      group: 'Operations',
      icon: SearchCheck,
    },
    {
      key: 'inventory',
      subTab: 'products',
      label: 'Inventory & Store',
      desc: 'Stock IN/OUT, reorder alerts, POs & suppliers',
      group: 'Operations',
      icon: Boxes,
    },
    {
      key: 'guests',
      subTab: 'all',
      label: 'Guest Directory & CRM',
      desc: 'Guest history, KYC, call & WhatsApp',
      group: 'Revenue & Distribution',
      icon: Users,
    },
    {
      key: 'reports',
      subTab: 'hub',
      label: 'Reports & Graphs',
      desc: 'Daily Collection, Night Audit, GSTR-1, Sarai/C-Form',
      group: 'Revenue & Distribution',
      icon: BarChart3,
    },
    {
      key: 'ota',
      subTab: 'channels',
      label: 'OTA Channel Manager',
      desc: 'MakeMyTrip, Booking.com, Aiosell, two-way push',
      group: 'Revenue & Distribution',
      icon: Globe,
    },
    {
      key: 'booking-engine',
      subTab: 'booking-engine',
      label: 'Direct Booking Engine',
      desc: 'Commission-free hotel booking link & catalog',
      group: 'Revenue & Distribution',
      icon: Link2,
    },
    {
      key: 'hrm',
      subTab: 'directory',
      label: 'HRM, Staff & Users',
      desc: 'Onboarding, 16-module RBAC, attendance & payroll',
      group: 'Management & Admin',
      icon: UserCog,
      badge: String(state.staff.length),
    },
    {
      key: 'audit-logs',
      label: 'Audit Logs',
      desc: 'Immutable server-verified activity trail & CSV',
      group: 'Management & Admin',
      icon: ShieldAlert,
    },
    {
      key: 'notifications',
      label: 'Notifications Center',
      desc: 'Real-time booking, checkout & operational alerts',
      group: 'Management & Admin',
      icon: Bell,
      badge: unreadNotifications > 0 ? String(unreadNotifications) : undefined,
    },
    {
      key: 'settings',
      subTab: 'master',
      label: 'Configuration & Settings',
      desc: 'Master setup, GST, invoice series, UPI, coupons',
      group: 'Management & Admin',
      icon: Settings,
    },
    {
      key: 'subscription',
      subTab: 'subscription',
      label: 'Subscription & Billing',
      desc: 'Active DirectStay plan & UPI renewal submission',
      group: 'Management & Admin',
      icon: CreditCard,
    },
  ];

  const authorized = items.filter((item) => canAccessModule(item.key, session, state));
  const groups = ['Operations', 'Revenue & Distribution', 'Management & Admin'] as const;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Account Summary Strip */}
      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarTxt}>
            {(session.username || 'A').slice(0, 2).toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.hotelName}>{hotel?.name || 'DirectStay Property'}</Text>
          <Text style={styles.userMeta}>
            @{session.username} • {session.rawRole || session.role}
          </Text>
        </View>
      </View>

      {groups.map((grp) => {
        const grpItems = authorized.filter((i) => i.group === grp);
        if (grpItems.length === 0) return null;
        return (
          <View key={grp} style={styles.groupBlock}>
            <Text style={styles.groupTitle}>{grp}</Text>
            <View style={styles.groupCard}>
              {grpItems.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <TouchableOpacity
                    key={item.key}
                    style={[styles.row, idx > 0 && styles.rowBorder]}
                    onPress={() => onSelectModule(item.key, item.subTab)}
                    activeOpacity={0.75}
                  >
                    <View style={styles.iconBox}>
                      <Icon size={18} color={colors.espresso} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.rowTitle}>{item.label}</Text>
                      <Text style={styles.rowDesc} numberOfLines={1}>
                        {item.desc}
                      </Text>
                    </View>
                    {item.badge ? (
                      <View style={styles.badge}>
                        <Text style={styles.badgeTxt}>{item.badge}</Text>
                      </View>
                    ) : null}
                    <ChevronRight size={16} color={colors.textMuted} />
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        );
      })}

      <TouchableOpacity
        style={styles.logoutBtn}
        onPress={() =>
          Alert.alert('Sign Out', 'End your DirectStay Admin session?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Sign Out', style: 'destructive', onPress: () => logout() },
          ])
        }
      >
        <LogOut size={16} color={colors.danger} />
        <Text style={styles.logoutTxt}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 14, paddingBottom: 36 },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.espresso,
    borderRadius: radius.lg,
    padding: 14,
    marginBottom: 16,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarTxt: { fontSize: 16, fontWeight: '900', color: colors.espresso },
  hotelName: { fontSize: 16, fontWeight: '800', color: '#FFFFFF' },
  userMeta: { fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  groupBlock: { marginBottom: 16 },
  groupTitle: {
    fontSize: 11.5,
    fontWeight: '800',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
    marginLeft: 4,
  },
  groupCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadows.subtle,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 13,
    paddingVertical: 12,
  },
  rowBorder: { borderTopWidth: 1, borderTopColor: colors.borderLight },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.goldSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  rowDesc: { fontSize: 11.5, color: colors.textSecondary, marginTop: 1 },
  badge: {
    backgroundColor: colors.espresso,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  badgeTxt: { fontSize: 11, fontWeight: '800', color: colors.gold },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: '#FECDD3',
  },
  logoutTxt: { fontSize: 14, fontWeight: '800', color: colors.danger },
});

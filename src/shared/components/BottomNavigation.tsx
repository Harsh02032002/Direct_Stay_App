import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  LayoutDashboard,
  ConciergeBell,
  UtensilsCrossed,
  Wallet,
  LayoutGrid,
} from 'lucide-react-native';
import { AdminModuleKey, PrimaryTabId } from '../../types/navigation';
import { COLORS } from '../../theme/colors';
import { isModuleAuthorized } from '../utils/formatters';

export interface BottomNavigationProps {
  activeTab?: PrimaryTabId;
  activeModule?: AdminModuleKey;
  allowedTabs?: PrimaryTabId[];
  role?: string;
  allowedModules?: string[];
  frontDeskBadge?: number;
  posBadge?: number;
  moreBadge?: number;
  onSelectTab: (tab: PrimaryTabId) => void;
}

const PRIMARY_TABS: Array<{
  id: PrimaryTabId;
  label: string;
  rbacTab: string;
  Icon: any;
}> = [
  { id: 'dashboard', label: 'Dashboard', rbacTab: 'dashboard', Icon: LayoutDashboard },
  { id: 'front-desk', label: 'Front Desk', rbacTab: 'frontDesk', Icon: ConciergeBell },
  { id: 'pos', label: 'POS', rbacTab: 'pos', Icon: UtensilsCrossed },
  { id: 'finance', label: 'Finance', rbacTab: 'finance', Icon: Wallet },
  { id: 'more', label: 'More', rbacTab: 'dashboard', Icon: LayoutGrid },
];

export const BottomNavigation: React.FC<BottomNavigationProps> = ({
  activeTab,
  activeModule,
  allowedTabs,
  role,
  allowedModules,
  frontDeskBadge = 0,
  posBadge = 0,
  moreBadge = 0,
  onSelectTab,
}) => {
  const insets = useSafeAreaInsets();
  const current: AdminModuleKey = activeTab || activeModule || 'dashboard';
  const isMoreActive = !['dashboard', 'front-desk', 'pos', 'finance'].includes(current);

  const visibleTabs = PRIMARY_TABS.filter((t) => {
    if (allowedTabs) return allowedTabs.includes(t.id);
    return t.id === 'more' || isModuleAuthorized(allowedModules, role, t.rbacTab);
  });

  return (
    <View style={[styles.wrapper, { paddingBottom: Math.max(insets.bottom, 6) }]}>
      <View style={styles.topBorder} />
      <View style={styles.row}>
        {visibleTabs.map(({ id, label, Icon }) => {
          const isActive = id === 'more' ? isMoreActive : current === id;
          const badge =
            id === 'front-desk'
              ? frontDeskBadge
              : id === 'pos'
              ? posBadge
              : id === 'more'
              ? moreBadge
              : 0;

          return (
            <TouchableOpacity
              key={id}
              activeOpacity={0.8}
              onPress={() => onSelectTab(id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              testID={`bottom-tab-${id}`}
              style={[styles.tabBtn, isActive && styles.tabBtnActive]}
            >
              {isActive && <View style={styles.activeBar} />}
              <View style={styles.iconBox}>
                <Icon
                  size={20}
                  color={isActive ? COLORS.goldBright : COLORS.textOnDarkMuted}
                  strokeWidth={isActive ? 2.4 : 1.9}
                />
                {badge > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
                  </View>
                )}
              </View>
              <Text style={[styles.label, isActive && styles.labelActive]} numberOfLines={1}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: COLORS.espresso,
    elevation: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  topBorder: {
    height: 1.5,
    backgroundColor: COLORS.gold,
    opacity: 0.5,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 6,
    paddingTop: 6,
    paddingBottom: 2,
  },
  tabBtn: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    paddingVertical: 4,
    position: 'relative',
  },
  tabBtnActive: {
    backgroundColor: '#261D16',
  },
  activeBar: {
    position: 'absolute',
    top: -1,
    width: 28,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: COLORS.goldBright,
  },
  iconBox: {
    position: 'relative',
    marginBottom: 3,
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -10,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 4,
    borderRadius: 8,
    backgroundColor: COLORS.rose,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 8.5,
    fontWeight: '800',
  },
  label: {
    fontSize: 10.5,
    fontWeight: '600',
    color: COLORS.textOnDarkMuted,
  },
  labelActive: {
    color: COLORS.goldBright,
    fontWeight: '800',
  },
});

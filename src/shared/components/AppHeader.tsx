import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Bell,
  RefreshCw,
  LogOut,
  MessageCircle,
} from 'lucide-react-native';
import { COLORS } from '../../theme/colors';

export interface AppHeaderProps {
  title?: string;
  hotelName?: string;
  moduleTitle?: string;
  subtitle?: string;
  showBack?: boolean;
  canGoBack?: boolean;
  isRefreshing?: boolean;
  isSyncing?: boolean;
  unreadCount?: number;
  unreadAlerts?: number;
  onBack?: () => void;
  onGoBack?: () => void;
  onPressNotifications?: () => void;
  onOpenNotifications?: () => void;
  onRefresh?: () => void;
  onOpenWhatsApp?: () => void;
  onLogout?: () => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  title,
  hotelName,
  moduleTitle,
  subtitle,
  showBack,
  canGoBack,
  isRefreshing,
  isSyncing,
  unreadCount,
  unreadAlerts,
  onBack,
  onGoBack,
  onPressNotifications,
  onOpenNotifications,
  onRefresh,
  onOpenWhatsApp,
  onLogout,
}) => {
  const insets = useSafeAreaInsets();
  const displayTitle = title || hotelName || 'DirectStay PMS';
  const backVisible = Boolean(showBack || canGoBack);
  const handleBack = onBack || onGoBack;
  const handleNotif = onPressNotifications || onOpenNotifications;
  const alerts = unreadCount ?? unreadAlerts ?? 0;
  const syncing = Boolean(isRefreshing || isSyncing);

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 8) }]}>
      <View style={styles.left}>
        {backVisible && handleBack ? (
          <TouchableOpacity
            onPress={handleBack}
            accessibilityLabel="Go Back"
            style={styles.backBtn}
          >
            <ArrowLeft size={18} color={COLORS.espresso} strokeWidth={2.5} />
          </TouchableOpacity>
        ) : (
          <View style={styles.logoMark}>
            <Text style={styles.logoMarkText}>DS</Text>
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Text style={styles.hotelTitle} numberOfLines={1}>
            {displayTitle}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {syncing ? 'Syncing with server...' : subtitle || moduleTitle || 'Admin Portal'}
          </Text>
        </View>
      </View>

      <View style={styles.actions}>
        {onOpenWhatsApp ? (
          <TouchableOpacity
            onPress={onOpenWhatsApp}
            accessibilityLabel="WhatsApp Support"
            style={[styles.iconBtn, { backgroundColor: COLORS.whatsapp, borderColor: '#15803D' }]}
          >
            <MessageCircle size={15} color="#FFFFFF" />
          </TouchableOpacity>
        ) : null}
        {handleNotif ? (
          <TouchableOpacity
            onPress={handleNotif}
            accessibilityLabel="Notifications"
            style={styles.iconBtn}
          >
            <Bell size={16} color={COLORS.goldBright} />
            {alerts > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{alerts > 99 ? '99+' : alerts}</Text>
              </View>
            )}
          </TouchableOpacity>
        ) : null}
        {onRefresh ? (
          <TouchableOpacity
            onPress={onRefresh}
            accessibilityLabel="Refresh Data"
            style={styles.iconBtn}
          >
            <RefreshCw size={15} color={COLORS.goldBright} />
          </TouchableOpacity>
        ) : null}
        {onLogout ? (
          <TouchableOpacity
            onPress={onLogout}
            accessibilityLabel="Sign Out"
            style={styles.iconBtn}
          >
            <LogOut size={15} color="#FDA4AF" />
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.espresso,
    paddingHorizontal: 12,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(196, 154, 58, 0.35)',
  },
  left: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginRight: 8,
  },
  logoMark: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoMarkText: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.espresso,
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hotelTitle: {
    color: COLORS.textOnDark,
    fontSize: 14,
    fontWeight: '800',
  },
  subtitle: {
    color: COLORS.textOnDarkMuted,
    fontSize: 10.5,
    fontWeight: '600',
    marginTop: 1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.espressoLight,
    borderWidth: 1,
    borderColor: COLORS.espressoBorder,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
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
    fontWeight: '900',
  },
});

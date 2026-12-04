import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  BackHandler,
  StatusBar,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './src/data/queryClient';
import { AuthProvider, useAuth } from './src/features/auth/AuthContext';
import { LoginScreen } from './src/features/auth/LoginScreen';
import { canAccessModule, isFinanceApproverRole } from './src/features/auth/rbac';
import { usePmsStateQuery, useUnreadNotificationsCount } from './src/data/queries/usePmsQueries';
import { useLivePmsSync } from './src/data/liveSync';
import { AdminModuleKey, PrimaryTabId, RoutePrefill } from './src/types/navigation';
import { AppHeader } from './src/shared/components/AppHeader';
import { BottomNavigation } from './src/shared/components/BottomNavigation';
import { ErrorState, LoadingSkeleton } from './src/shared/components/StateViews';
import { colors } from './src/theme/theme';

// Feature Modules
import { DashboardScreen } from './src/features/dashboard/DashboardScreen';
import { FrontDeskModule } from './src/features/front-desk/FrontDeskModule';
import { StayOverviewScreen } from './src/features/stay-overview/StayOverviewScreen';
import { PosModuleScreen } from './src/features/pos/PosModuleScreen';
import { BillingModuleScreen } from './src/features/billing/BillingModuleScreen';
import { FinanceModuleScreen } from './src/features/finance/FinanceModuleScreen';
import { ReportsModuleScreen } from './src/features/reports/ReportsModuleScreen';
import { RoomsModuleScreen } from './src/features/rooms/RoomsModuleScreen';
import { HousekeepingModuleScreen } from './src/features/housekeeping/HousekeepingModuleScreen';
import { InventoryModuleScreen } from './src/features/inventory/InventoryModuleScreen';
import { GuestsScreen } from './src/features/guests/GuestsScreen';
import { HrmModuleScreen } from './src/features/hrm/HrmModuleScreen';
import { OtaModuleScreen } from './src/features/ota/OtaModuleScreen';
import { SettingsModuleScreen } from './src/features/settings/SettingsModuleScreen';
import {
  AuditLogsScreen,
  NotificationsScreen,
} from './src/features/admin/AuditAndNotificationsScreens';
import { MoreHubScreen } from './src/features/more/MoreHubScreen';

const PRIMARY_SET = new Set<AdminModuleKey>([
  'dashboard',
  'front-desk',
  'pos',
  'finance',
  'more',
]);

function AdminShell() {
  const { session, hydrating } = useAuth();
  const [activeModule, setActiveModule] = useState<AdminModuleKey>('dashboard');
  const [activeSubTab, setActiveSubTab] = useState<string>('');
  const [prefill, setPrefill] = useState<RoutePrefill | undefined>(undefined);
  const [history, setHistory] = useState<Array<{ module: AdminModuleKey; subTab: string }>>([]);

  const hotelId = session?.hotelId || '';
  const stateQ = usePmsStateQuery(hotelId);
  const unreadQ = useUnreadNotificationsCount(hotelId);
  const { syncStatus } = useLivePmsSync(hotelId, session?.token);

  const state = stateQ.data?.state;
  const hotel = stateQ.data?.hotel || session?.hotel || null;

  const navigate = useCallback(
    (nextModule: AdminModuleKey, nextSubTab = '', nextPrefill?: RoutePrefill) => {
      if (!canAccessModule(nextModule, session, state)) {
        return;
      }
      setHistory((prev) => [...prev.slice(-15), { module: activeModule, subTab: activeSubTab }]);
      setActiveModule(nextModule);
      setActiveSubTab(nextSubTab);
      setPrefill(nextPrefill);
    },
    [activeModule, activeSubTab, session, state]
  );

  const goBack = useCallback(() => {
    if (history.length > 0) {
      const prev = history[history.length - 1];
      setHistory((h) => h.slice(0, -1));
      setActiveModule(prev.module);
      setActiveSubTab(prev.subTab);
      setPrefill(undefined);
      return true;
    }
    if (activeModule !== 'dashboard') {
      setActiveModule('dashboard');
      setActiveSubTab('');
      setPrefill(undefined);
      return true;
    }
    return false;
  }, [history, activeModule]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', goBack);
    return () => sub.remove();
  }, [goBack]);

  const primaryTabsAllowed = useMemo(() => {
    const allowed: PrimaryTabId[] = ['dashboard'];
    if (canAccessModule('front-desk', session, state)) allowed.push('front-desk');
    if (canAccessModule('pos', session, state)) allowed.push('pos');
    if (canAccessModule('finance', session, state)) allowed.push('finance');
    allowed.push('more');
    return allowed;
  }, [session, state]);

  if (hydrating) {
    return (
      <View style={styles.splash}>
        <View style={styles.splashLogo}>
          <Text style={styles.splashLogoTxt}>DS</Text>
        </View>
        <ActivityIndicator color={colors.gold} size="large" style={{ marginTop: 16 }} />
        <Text style={styles.splashSub}>Loading DirectStay PMS...</Text>
      </View>
    );
  }

  if (!session) {
    return <LoginScreen />;
  }

  const activePrimary: PrimaryTabId = PRIMARY_SET.has(activeModule)
    ? (activeModule as PrimaryTabId)
    : 'more';

  const showBack = !PRIMARY_SET.has(activeModule);
  const unreadCount = unreadQ.data ?? state?.notifications.filter((n) => !n.read).length ?? 0;

  const renderContent = () => {
    if (stateQ.isLoading && !state) {
      return (
        <View style={{ padding: 16 }}>
          <LoadingSkeleton rows={6} />
        </View>
      );
    }
    if (stateQ.isError && !state) {
      return (
        <ErrorState
          message={(stateQ.error as any)?.message || 'Failed to load property data from DirectStay server.'}
          onRetry={() => stateQ.refetch()}
        />
      );
    }
    if (!state) return null;

    const refresh = () => {
      stateQ.refetch();
      unreadQ.refetch();
    };

    switch (activeModule) {
      case 'dashboard':
        return (
          <DashboardScreen
            hotelId={hotelId}
            hotel={hotel}
            state={state}
            isRefreshing={stateQ.isFetching}
            onRefresh={refresh}
            onNavigate={navigate}
          />
        );
      case 'front-desk':
        return (
          <FrontDeskModule
            hotelId={hotelId}
            hotel={hotel}
            state={state}
            activeSubTab={activeSubTab}
            prefill={prefill}
            isRefreshing={stateQ.isFetching}
            onRefresh={refresh}
            onSubTabChange={setActiveSubTab}
            onNavigate={navigate}
          />
        );
      case 'stay-overview':
        return (
          <StayOverviewScreen
            state={state}
            activeSubTab={activeSubTab}
            isRefreshing={stateQ.isFetching}
            onRefresh={refresh}
            onSubTabChange={setActiveSubTab}
            onNavigate={navigate}
          />
        );
      case 'pos':
        return (
          <PosModuleScreen
            hotelId={hotelId}
            hotel={hotel}
            state={state}
            activeSubTab={activeSubTab}
            prefill={prefill}
            isRefreshing={stateQ.isFetching}
            onRefresh={refresh}
            onSubTabChange={setActiveSubTab}
          />
        );
      case 'billing':
        return (
          <BillingModuleScreen
            hotelId={hotelId}
            hotel={hotel}
            state={state}
            activeSubTab={activeSubTab}
            isRefreshing={stateQ.isFetching}
            onRefresh={refresh}
            onSubTabChange={setActiveSubTab}
          />
        );
      case 'finance':
        return (
          <FinanceModuleScreen
            hotelId={hotelId}
            hotel={hotel}
            state={state}
            activeSubTab={activeSubTab}
            canApprove={isFinanceApproverRole(session.role, session.rawRole)}
            isRefreshing={stateQ.isFetching}
            onRefresh={refresh}
            onSubTabChange={setActiveSubTab}
          />
        );
      case 'reports':
        return (
          <ReportsModuleScreen
            hotelId={hotelId}
            hotel={hotel}
            state={state}
            activeSubTab={activeSubTab}
            isRefreshing={stateQ.isFetching}
            onRefresh={refresh}
            onSubTabChange={setActiveSubTab}
          />
        );
      case 'rooms':
        return (
          <RoomsModuleScreen
            hotelId={hotelId}
            state={state}
            activeSubTab={activeSubTab}
            isRefreshing={stateQ.isFetching}
            onRefresh={refresh}
            onSubTabChange={setActiveSubTab}
          />
        );
      case 'housekeeping':
      case 'lost-and-found':
        return (
          <HousekeepingModuleScreen
            hotelId={hotelId}
            state={state}
            activeSubTab={activeModule === 'lost-and-found' ? 'lost-found' : activeSubTab}
            isRefreshing={stateQ.isFetching}
            onRefresh={refresh}
            onSubTabChange={setActiveSubTab}
          />
        );
      case 'inventory':
        return (
          <InventoryModuleScreen
            hotelId={hotelId}
            state={state}
            activeSubTab={activeSubTab}
            isRefreshing={stateQ.isFetching}
            onRefresh={refresh}
            onSubTabChange={setActiveSubTab}
          />
        );
      case 'guests':
        return (
          <GuestsScreen
            state={state}
            isRefreshing={stateQ.isFetching}
            onRefresh={refresh}
          />
        );
      case 'hrm':
      case 'users':
        return (
          <HrmModuleScreen
            hotelId={hotelId}
            hotel={hotel}
            state={state}
            activeSubTab={activeSubTab}
            isRefreshing={stateQ.isFetching}
            onRefresh={refresh}
            onSubTabChange={setActiveSubTab}
          />
        );
      case 'ota':
      case 'booking-engine':
        return (
          <OtaModuleScreen
            hotelId={hotelId}
            hotel={hotel}
            state={state}
            activeSubTab={activeModule === 'booking-engine' ? 'booking-engine' : activeSubTab}
            isRefreshing={stateQ.isFetching}
            onRefresh={refresh}
            onSubTabChange={setActiveSubTab}
          />
        );
      case 'audit-logs':
        return <AuditLogsScreen hotelId={hotelId} />;
      case 'notifications':
        return <NotificationsScreen hotelId={hotelId} />;
      case 'settings':
      case 'subscription':
        return (
          <SettingsModuleScreen
            hotelId={hotelId}
            session={session}
            hotel={hotel}
            state={state}
            activeSubTab={activeModule === 'subscription' ? 'subscription' : activeSubTab}
            isRefreshing={stateQ.isFetching}
            onRefresh={refresh}
            onSubTabChange={setActiveSubTab}
          />
        );
      case 'more':
      default:
        return (
          <MoreHubScreen
            session={session}
            hotel={hotel}
            state={state}
            unreadNotifications={unreadCount}
            onSelectModule={(mod, sub) => navigate(mod, sub)}
          />
        );
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={colors.espresso} />
      <AppHeader
        title={hotel?.name || 'DirectStay PMS'}
        subtitle={`${session.rawRole || session.role} • ${syncStatus === 'live' ? 'Live Synced' : syncStatus === 'syncing' ? 'Syncing...' : 'Reconnecting'}`}
        showBack={showBack}
        onBack={goBack}
        unreadCount={unreadCount}
        isRefreshing={stateQ.isFetching}
        onRefresh={() => {
          stateQ.refetch();
          unreadQ.refetch();
        }}
        onPressNotifications={() => navigate('notifications')}
      />

      <View style={styles.body}>{renderContent()}</View>

      <BottomNavigation
        activeTab={activePrimary}
        allowedTabs={primaryTabsAllowed}
        onSelectTab={(tab) => {
          setHistory([]);
          setActiveModule(tab);
          setActiveSubTab('');
          setPrefill(undefined);
        }}
      />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <AdminShell />
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  body: { flex: 1 },
  splash: {
    flex: 1,
    backgroundColor: colors.espresso,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashLogo: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashLogoTxt: { fontSize: 26, fontWeight: '900', color: colors.espresso },
  splashSub: { fontSize: 13, color: 'rgba(255,255,255,0.7)', marginTop: 12 },
});

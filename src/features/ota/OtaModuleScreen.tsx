import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { RefreshCw, Share2, Globe, Zap } from 'lucide-react-native';
import { colors, radius } from '../../theme/theme';
import { HotelProfile, PmsStateSnapshot } from '../../types/pms';
import { ModuleTabs, SubTabItem } from '../../shared/components/ModuleTabs';
import { KpiRail, SectionCard, EmptyState } from '../../shared/components/StateViews';
import { RecordCard } from '../../shared/components/RecordCard';
import { FormInput } from '../../shared/components/FormInput';
import { formatCurrency, formatDateShort, getTodayIso } from '../../shared/utils/formatters';
import { useAiosellConfigQuery, useOtaStateQuery } from '../../data/queries/usePmsQueries';
import { useOtaActionMutation } from '../../data/mutations/usePmsMutations';
import { apiClientConfig } from '../../data/apiClient';
import { printService } from '../../services/print.service';

interface OtaModuleScreenProps {
  hotelId: string;
  hotel: HotelProfile | null;
  state: PmsStateSnapshot;
  activeSubTab: string;
  isRefreshing: boolean;
  onRefresh: () => void;
  onSubTabChange: (tab: string) => void;
}

export function OtaModuleScreen({
  hotelId,
  hotel,
  state,
  activeSubTab,
  isRefreshing,
  onRefresh,
  onSubTabChange,
}: OtaModuleScreenProps) {
  const today = getTodayIso();
  const [aiosellHotelCode, setAiosellHotelCode] = useState('');
  const [aiosellApiKey, setAiosellApiKey] = useState('');

  const otaQ = useOtaStateQuery(hotelId);
  const aiosellQ = useAiosellConfigQuery(hotelId);
  const otaMut = useOtaActionMutation(hotelId);

  const channels: any[] = otaQ.data?.channels || state.otaChannels || [];
  const mappings: any[] = otaQ.data?.mappings || [];
  const logs: any[] = otaQ.data?.logs || [];
  const settlements: any[] = otaQ.data?.settlements || [];

  const otaBookings = useMemo(
    () =>
      state.bookings.filter((b) =>
        ['makemytrip', 'goibibo', 'booking.com', 'agoda', 'expedia', 'ota', 'airbnb'].some((k) =>
          String(b.bookingSource || '').toLowerCase().includes(k)
        )
      ),
    [state.bookings]
  );

  const tabs: SubTabItem[] = useMemo(
    () => [
      { id: 'channels', label: 'Channels', count: channels.length },
      { id: 'mappings', label: 'Room Mapping', count: mappings.length },
      { id: 'push', label: 'Two-Way Push' },
      { id: 'bookings', label: 'OTA Feed', count: otaBookings.length },
      { id: 'settlements', label: 'Settlements', count: settlements.length },
      { id: 'logs', label: 'Sync Logs', count: logs.length },
      { id: 'aiosell', label: 'Aiosell CM' },
      { id: 'booking-engine', label: 'Booking Engine' },
    ],
    [channels.length, mappings.length, otaBookings.length, settlements.length, logs.length]
  );

  const currentTab = tabs.some((t) => t.id === activeSubTab) ? activeSubTab : 'channels';
  const publicBookingUrl = `${apiClientConfig.getBaseUrl()}/book/${hotelId}`;

  return (
    <View style={styles.container}>
      <ModuleTabs
        moduleTitle="Channel Manager & Booking Engine"
        tabs={tabs}
        activeTabId={currentTab}
        onSelectTab={onSubTabChange}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing || otaQ.isFetching}
            onRefresh={() => {
              onRefresh();
              otaQ.refetch();
            }}
            tintColor={colors.gold}
          />
        }
      >
        <KpiRail
          items={[
            { label: 'Channels', value: String(channels.length), tone: 'info' },
            { label: 'OTA Bookings', value: String(otaBookings.length), tone: 'gold' },
            { label: 'Mappings', value: String(mappings.length), tone: 'success' },
            { label: 'Sync Logs', value: String(logs.length), tone: 'default' },
          ]}
        />

        {currentTab === 'channels' ? (
          channels.length === 0 ? (
            <EmptyState title="No OTA Channels Connected" subtitle="Connect MakeMyTrip, Goibibo, Booking.com or Aiosell." />
          ) : (
            channels.map((ch: any) => (
              <RecordCard
                key={ch.id || ch.name}
                title={ch.name || ch.channelName}
                subtitle={`Commission: ${ch.commissionPct || 15}% • Sync: ${ch.lastSyncedAt || 'Ready'}`}
                status={ch.connected || ch.status === 'Connected' ? 'Connected' : 'Disconnected'}
                actions={[
                  {
                    label: 'Test Connection',
                    variant: 'outline',
                    onPress: async () => {
                      try {
                        const r = await otaMut.mutateAsync({
                          path: '/api/ota/test-connection',
                          body: { channelId: ch.id, channel: ch.name },
                        });
                        Alert.alert('Connection Check', r?.message || 'OTA channel reachable.');
                      } catch (err: any) {
                        Alert.alert('Test Failed', err?.message || 'Connection failed.');
                      }
                    },
                  },
                  {
                    label: ch.connected ? 'Disconnect' : 'Connect',
                    variant: 'primary',
                    onPress: () =>
                      otaMut.mutate({
                        path: '/api/ota/toggle-connection',
                        body: { channelId: ch.id, enabled: !ch.connected },
                      }),
                  },
                ]}
              />
            ))
          )
        ) : null}

        {currentTab === 'mappings' ? (
          mappings.length === 0 ? (
            <EmptyState title="No Room Mappings" subtitle="Map local room categories to OTA room type codes." />
          ) : (
            mappings.map((m: any) => (
              <RecordCard
                key={m.id}
                title={`${m.localCategory || m.roomCategory} ↔ ${m.otaRoomName || m.otaRoomId}`}
                subtitle={`${m.channelName || m.channel || 'OTA'}`}
                status="Mapped"
              />
            ))
          )
        ) : null}

        {currentTab === 'push' ? (
          <SectionCard title="Two-Way Rates & Inventory Push">
            <Text style={styles.muted}>
              Broadcast current DirectStay room availability and rack rates to all connected OTA channels.
            </Text>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={async () => {
                try {
                  await otaMut.mutateAsync({
                    path: '/api/ota/push',
                    body: { date: today, pushRates: true, pushInventory: true },
                  });
                  Alert.alert('Push Complete', 'Rates & inventory pushed to connected OTAs.');
                } catch (err: any) {
                  Alert.alert('Push Error', err?.message || 'Unable to push OTA inventory.');
                }
              }}
            >
              <RefreshCw size={15} color={colors.espresso} />
              <Text style={styles.primaryBtnTxt}>Push Live Inventory & Rates Now</Text>
            </TouchableOpacity>
          </SectionCard>
        ) : null}

        {currentTab === 'bookings' ? (
          otaBookings.length === 0 ? (
            <EmptyState title="No OTA Bookings Yet" />
          ) : (
            otaBookings.map((b) => (
              <RecordCard
                key={b.id}
                title={`${b.bookingSource} • ${b.guestName}`}
                subtitle={`Rm ${b.roomNumber || 'TBA'} • ${formatDateShort(b.checkInDate)} → ${formatDateShort(b.checkOutDate)}`}
                amount={formatCurrency(b.totalPayable || b.bookingAmount)}
                status={b.status}
              />
            ))
          )
        ) : null}

        {currentTab === 'settlements' ? (
          settlements.length === 0 ? (
            <EmptyState title="No OTA Settlements Logged" />
          ) : (
            settlements.map((st: any, idx: number) => (
              <RecordCard
                key={st.id || idx}
                title={`${st.channel || 'OTA'} Settlement`}
                subtitle={formatDateShort(st.date)}
                amount={formatCurrency(st.netAmount || st.amount)}
                status={st.status || 'Settled'}
              />
            ))
          )
        ) : null}

        {currentTab === 'logs' ? (
          logs.length === 0 ? (
            <EmptyState title="No OTA Sync Logs" />
          ) : (
            logs.slice(0, 30).map((lg: any, idx: number) => (
              <RecordCard
                key={lg.id || idx}
                title={`${lg.channel || 'OTA'} • ${lg.action || lg.type || 'Sync'}`}
                subtitle={lg.message || lg.timestamp || ''}
                status={lg.status || 'OK'}
              />
            ))
          )
        ) : null}

        {currentTab === 'aiosell' ? (
          <SectionCard title="Aiosell Channel Manager Bridge">
            <Text style={styles.muted}>
              Status: {aiosellQ.data?.config?.enabled ? 'Configured' : 'Not Configured'}
            </Text>
            <FormInput
              label="Aiosell Hotel Code"
              value={aiosellHotelCode || aiosellQ.data?.config?.hotelCode || ''}
              onChangeText={setAiosellHotelCode}
            />
            <FormInput
              label="API Key / Secret"
              value={aiosellApiKey}
              onChangeText={setAiosellApiKey}
              secureTextEntry
            />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity
                style={[styles.primaryBtn, { flex: 1 }]}
                onPress={async () => {
                  try {
                    await otaMut.mutateAsync({
                      path: '/api/ota/aiosell/config',
                      body: { hotelCode: aiosellHotelCode, apiKey: aiosellApiKey, enabled: true },
                    });
                    Alert.alert('Saved', 'Aiosell config saved.');
                  } catch (err: any) {
                    Alert.alert('Error', err?.message || 'Could not save Aiosell config.');
                  }
                }}
              >
                <Zap size={14} color={colors.espresso} />
                <Text style={styles.primaryBtnTxt}>Save Config</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.darkBtn, { flex: 1 }]}
                onPress={() => otaMut.mutate({ path: '/api/ota/aiosell/push', body: { date: today } })}
              >
                <Text style={styles.darkBtnTxt}>Push Aiosell</Text>
              </TouchableOpacity>
            </View>
          </SectionCard>
        ) : null}

        {currentTab === 'booking-engine' ? (
          <SectionCard title="Direct Hotel Booking Engine (Zero Commission)">
            <View style={styles.urlBox}>
              <Globe size={16} color={colors.info} />
              <Text style={styles.urlTxt} numberOfLines={2}>
                {publicBookingUrl}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() =>
                printService.shareText(
                  `Book directly at ${hotel?.name || 'our hotel'} with best direct rates: ${publicBookingUrl}`,
                  'Direct Booking Link'
                )
              }
            >
              <Share2 size={15} color={colors.espresso} />
              <Text style={styles.primaryBtnTxt}>Share Direct Booking Engine Link</Text>
            </TouchableOpacity>
          </SectionCard>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 14, paddingBottom: 32 },
  muted: { fontSize: 12.5, color: colors.textSecondary, marginBottom: 10 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.gold,
  },
  primaryBtnTxt: { fontSize: 13.5, fontWeight: '800', color: colors.espresso },
  darkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.espresso,
  },
  darkBtnTxt: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  urlBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.infoBg,
    padding: 12,
    borderRadius: radius.md,
    marginBottom: 12,
  },
  urlTxt: { flex: 1, fontSize: 12, fontWeight: '700', color: colors.info },
});

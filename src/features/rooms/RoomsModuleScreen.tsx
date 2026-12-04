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
import { Plus, Layers, QrCode } from 'lucide-react-native';
import { colors, radius } from '../../theme/theme';
import { PmsStateSnapshot, Room } from '../../types/pms';
import { ModuleTabs, SubTabItem } from '../../shared/components/ModuleTabs';
import { KpiRail, SectionCard, EmptyState } from '../../shared/components/StateViews';
import { RecordCard } from '../../shared/components/RecordCard';
import { FormInput, ChipSelect } from '../../shared/components/FormInput';
import { formatCurrency, safeNum } from '../../shared/utils/formatters';
import { useSyncPatchMutation } from '../../data/mutations/usePmsMutations';
import { printService } from '../../services/print.service';
import { apiClientConfig } from '../../data/apiClient';

interface RoomsModuleScreenProps {
  hotelId: string;
  state: PmsStateSnapshot;
  activeSubTab: string;
  isRefreshing: boolean;
  onRefresh: () => void;
  onSubTabChange: (tab: string) => void;
}

export function RoomsModuleScreen({
  hotelId,
  state,
  activeSubTab,
  isRefreshing,
  onRefresh,
  onSubTabChange,
}: RoomsModuleScreenProps) {
  const [roomNumber, setRoomNumber] = useState('');
  const [category, setCategory] = useState('Deluxe');
  const [floor, setFloor] = useState('1st Floor');
  const [building, setBuilding] = useState('Main Wing');
  const [rate, setRate] = useState('2000');
  const [rangeStart, setRangeStart] = useState('');
  const [rangeEnd, setRangeEnd] = useState('');

  const syncMut = useSyncPatchMutation(hotelId);

  const blockedRooms = useMemo(
    () => state.rooms.filter((r) => r.status === 'Blocked' || r.status === 'Out of Service'),
    [state.rooms]
  );

  const categoriesSummary = useMemo(() => {
    const map = new Map<string, { count: number; rate: number }>();
    state.rooms.forEach((r) => {
      const prev = map.get(r.category) || { count: 0, rate: r.rate };
      map.set(r.category, { count: prev.count + 1, rate: r.rate });
    });
    return Array.from(map.entries());
  }, [state.rooms]);

  const tabs: SubTabItem[] = useMemo(
    () => [
      { id: 'dashboard', label: 'Rooms List', count: state.rooms.length },
      { id: 'add-single', label: 'Add Room' },
      { id: 'add-bulk', label: 'Bulk Range' },
      { id: 'categories', label: 'Categories & Rates', count: categoriesSummary.length },
      { id: 'buildings', label: 'Buildings & Floors' },
      { id: 'blocked', label: 'Blocked Rooms', count: blockedRooms.length },
      { id: 'room-qr', label: 'Room QR' },
    ],
    [state.rooms.length, categoriesSummary.length, blockedRooms.length]
  );

  const currentTab = tabs.some((t) => t.id === activeSubTab) ? activeSubTab : 'dashboard';

  const setStatus = async (room: Room, status: Room['status']) => {
    await syncMut.mutateAsync((raw) => ({
      rooms: (raw.rooms || []).map((r: any) => (r.id === room.id ? { ...r, status } : r)),
    }));
  };

  return (
    <View style={styles.container}>
      <ModuleTabs
        moduleTitle="Property Setup & Rooms"
        tabs={tabs}
        activeTabId={currentTab}
        onSelectTab={onSubTabChange}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={colors.gold} />}
      >
        <KpiRail
          items={[
            { label: 'Total Rooms', value: String(state.rooms.length), tone: 'default' },
            { label: 'Available', value: String(state.rooms.filter((r) => r.status === 'Available' || r.status === 'Clean').length), tone: 'success' },
            { label: 'Occupied', value: String(state.rooms.filter((r) => r.status === 'Occupied').length), tone: 'danger' },
            { label: 'Blocked', value: String(blockedRooms.length), tone: 'gold' },
          ]}
        />

        {currentTab === 'dashboard' ? (
          state.rooms.length === 0 ? (
            <EmptyState title="No Rooms Configured" actionLabel="Add Room" onAction={() => onSubTabChange('add-single')} />
          ) : (
            state.rooms.map((r) => (
              <RecordCard
                key={r.id}
                title={`Room ${r.number} • ${r.category}`}
                subtitle={`${r.building || 'Main'} • ${r.floor || 'Floor 1'} • Max ${r.maxOccupancy || 2} guests`}
                amount={formatCurrency(r.rate) + '/nt'}
                status={r.status}
                actions={
                  r.status !== 'Occupied'
                    ? [
                        { label: 'Available', variant: 'primary', onPress: () => setStatus(r, 'Available') },
                        { label: 'Dirty', variant: 'outline', onPress: () => setStatus(r, 'Dirty') },
                        {
                          label: r.status === 'Blocked' ? 'Unblock' : 'Block',
                          variant: 'danger',
                          onPress: () => setStatus(r, r.status === 'Blocked' ? 'Available' : 'Blocked'),
                        },
                      ]
                    : []
                }
              />
            ))
          )
        ) : null}

        {currentTab === 'add-single' ? (
          <SectionCard title="Create Single Room">
            <FormInput label="Room Number" required value={roomNumber} onChangeText={setRoomNumber} placeholder="e.g. 201" />
            <ChipSelect label="Category" options={['Standard', 'Deluxe', 'Super Deluxe', 'Suite', 'Family']} value={category} onChange={setCategory} />
            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <FormInput label="Building / Wing" value={building} onChangeText={setBuilding} />
              </View>
              <View style={{ flex: 1 }}>
                <FormInput label="Floor" value={floor} onChangeText={setFloor} />
              </View>
            </View>
            <FormInput label="Base Rate / Night (₹)" required value={rate} onChangeText={setRate} keyboardType="numeric" />
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={async () => {
                if (!roomNumber.trim()) return;
                await syncMut.mutateAsync((raw) => ({
                  rooms: [
                    ...(Array.isArray(raw.rooms) ? raw.rooms : []),
                    {
                      id: `RM-${Date.now()}`,
                      hotelId,
                      number: roomNumber.trim(),
                      category,
                      floor,
                      building,
                      rate: safeNum(rate, 2000),
                      status: 'Available',
                      maxOccupancy: 2,
                    },
                  ],
                }));
                setRoomNumber('');
                Alert.alert('Room Created', `Room ${roomNumber.trim()} added.`);
                onSubTabChange('dashboard');
              }}
            >
              <Plus size={15} color={colors.espresso} />
              <Text style={styles.primaryBtnTxt}>Add Room</Text>
            </TouchableOpacity>
          </SectionCard>
        ) : null}

        {currentTab === 'add-bulk' ? (
          <SectionCard title="Bulk Create Room Range (e.g. 301 to 310)">
            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <FormInput label="From Room #" value={rangeStart} onChangeText={setRangeStart} keyboardType="number-pad" placeholder="301" />
              </View>
              <View style={{ flex: 1 }}>
                <FormInput label="To Room #" value={rangeEnd} onChangeText={setRangeEnd} keyboardType="number-pad" placeholder="310" />
              </View>
            </View>
            <ChipSelect label="Category" options={['Standard', 'Deluxe', 'Super Deluxe', 'Suite']} value={category} onChange={setCategory} />
            <FormInput label="Rate / Night (₹)" value={rate} onChangeText={setRate} keyboardType="numeric" />
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={async () => {
                const start = parseInt(rangeStart, 10);
                const end = parseInt(rangeEnd, 10);
                if (!start || !end || end < start || end - start > 50) {
                  Alert.alert('Invalid Range', 'Enter a valid range (max 50 rooms per batch).');
                  return;
                }
                const batch: Room[] = [];
                for (let n = start; n <= end; n++) {
                  batch.push({
                    id: `RM-${Date.now()}-${n}`,
                    hotelId,
                    number: String(n),
                    category,
                    floor,
                    building,
                    rate: safeNum(rate, 2000),
                    status: 'Available',
                    maxOccupancy: 2,
                  });
                }
                await syncMut.mutateAsync((raw) => ({
                  rooms: [...(Array.isArray(raw.rooms) ? raw.rooms : []), ...batch],
                }));
                setRangeStart('');
                setRangeEnd('');
                Alert.alert('Rooms Created', `${batch.length} rooms added.`);
                onSubTabChange('dashboard');
              }}
            >
              <Layers size={15} color={colors.espresso} />
              <Text style={styles.primaryBtnTxt}>Generate Room Range</Text>
            </TouchableOpacity>
          </SectionCard>
        ) : null}

        {currentTab === 'categories' ? (
          <SectionCard title="Room Categories & Rack Rates">
            {categoriesSummary.map(([cat, info]) => (
              <RecordCard
                key={cat}
                title={cat}
                subtitle={`${info.count} room(s) in property`}
                amount={formatCurrency(info.rate) + '/nt'}
                status="Active"
              />
            ))}
          </SectionCard>
        ) : null}

        {currentTab === 'buildings' ? (
          <SectionCard title="Buildings & Floors Overview">
            {Array.from(new Set(state.rooms.map((r) => `${r.building || 'Main Wing'} • ${r.floor || '1st Floor'}`))).map(
              (grp) => (
                <RecordCard
                  key={grp}
                  title={grp}
                  subtitle={`${state.rooms.filter((r) => `${r.building || 'Main Wing'} • ${r.floor || '1st Floor'}` === grp).length} rooms`}
                  status="Active"
                />
              )
            )}
          </SectionCard>
        ) : null}

        {currentTab === 'blocked' ? (
          blockedRooms.length === 0 ? (
            <EmptyState title="No Blocked Rooms" subtitle="All property rooms are active in inventory." />
          ) : (
            blockedRooms.map((r) => (
              <RecordCard
                key={r.id}
                title={`Room ${r.number} • ${r.category}`}
                subtitle={r.blockReason || 'Maintenance'}
                status={r.status}
                actions={[{ label: 'Unblock Room', variant: 'primary', onPress: () => setStatus(r, 'Available') }]}
              />
            ))
          )
        ) : null}

        {currentTab === 'room-qr' ? (
          <SectionCard title="In-Room QR Codes (Digital Menu & Self-Service)">
            {state.rooms.map((r) => (
              <RecordCard
                key={r.id}
                title={`Room ${r.number} QR`}
                subtitle={`${apiClientConfig.getBaseUrl()}/digital-menu?hotelId=${hotelId}&room=${r.number}`}
                actions={[
                  {
                    label: 'Share QR Link',
                    variant: 'outline',
                    onPress: () =>
                      printService.shareText(
                        `Room ${r.number} Digital Menu: ${apiClientConfig.getBaseUrl()}/digital-menu?hotelId=${hotelId}&room=${r.number}`,
                        `Room ${r.number} QR`
                      ),
                  },
                ]}
              />
            ))}
          </SectionCard>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 14, paddingBottom: 32 },
  twoCol: { flexDirection: 'row', gap: 10 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.gold,
    marginTop: 4,
  },
  primaryBtnTxt: { fontSize: 13.5, fontWeight: '800', color: colors.espresso },
});

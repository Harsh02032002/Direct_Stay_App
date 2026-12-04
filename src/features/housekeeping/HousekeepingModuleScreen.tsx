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
import { Plus, Sparkles } from 'lucide-react-native';
import { colors, radius } from '../../theme/theme';
import { PmsStateSnapshot, Room } from '../../types/pms';
import { ModuleTabs, SubTabItem } from '../../shared/components/ModuleTabs';
import { KpiRail, SectionCard, EmptyState } from '../../shared/components/StateViews';
import { RecordCard } from '../../shared/components/RecordCard';
import { FormInput, ChipSelect } from '../../shared/components/FormInput';
import { formatCurrency, formatDateShort, getTodayIso, safeNum } from '../../shared/utils/formatters';
import { useSyncPatchMutation } from '../../data/mutations/usePmsMutations';

interface HousekeepingModuleScreenProps {
  hotelId: string;
  state: PmsStateSnapshot;
  activeSubTab: string;
  isRefreshing: boolean;
  onRefresh: () => void;
  onSubTabChange: (tab: string) => void;
}

export function HousekeepingModuleScreen({
  hotelId,
  state,
  activeSubTab,
  isRefreshing,
  onRefresh,
  onSubTabChange,
}: HousekeepingModuleScreenProps) {
  const today = getTodayIso();
  const [taskRoom, setTaskRoom] = useState('');
  const [taskStaff, setTaskStaff] = useState('');
  const [taskType, setTaskType] = useState('Turnover Cleaning');

  const [laundryRoom, setLaundryRoom] = useState('');
  const [laundryItems, setLaundryItems] = useState('');
  const [laundryAmt, setLaundryAmt] = useState('');

  const [lfItem, setLfItem] = useState('');
  const [lfRoom, setLfRoom] = useState('');
  const [lfFoundBy, setLfFoundBy] = useState('');
  const [lfNotes, setLfNotes] = useState('');

  const syncMut = useSyncPatchMutation(hotelId);

  const dirtyRooms = useMemo(() => state.rooms.filter((r) => r.status === 'Dirty'), [state.rooms]);
  const inspectRooms = useMemo(() => state.rooms.filter((r) => r.status === 'Inspection'), [state.rooms]);

  const tabs: SubTabItem[] = useMemo(
    () => [
      { id: 'board', label: 'HK Board', count: dirtyRooms.length },
      { id: 'tasks', label: 'Task Queue', count: state.cleaningLogs.length },
      { id: 'laundry', label: 'Laundry & Linen', count: state.laundryOrders.length },
      { id: 'lost-found', label: 'Lost & Found', count: state.lostAndFound.length },
    ],
    [dirtyRooms.length, state.cleaningLogs.length, state.laundryOrders.length, state.lostAndFound.length]
  );

  const currentTab = tabs.some((t) => t.id === activeSubTab) ? activeSubTab : 'board';

  const setRoomHkStatus = async (room: Room, status: Room['status']) => {
    await syncMut.mutateAsync((raw) => ({
      rooms: (raw.rooms || []).map((r: any) => (r.id === room.id ? { ...r, status } : r)),
    }));
  };

  return (
    <View style={styles.container}>
      <ModuleTabs
        moduleTitle="Housekeeping & Laundry"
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
            { label: 'Dirty Rooms', value: String(dirtyRooms.length), tone: dirtyRooms.length > 0 ? 'danger' : 'success' },
            { label: 'Inspection', value: String(inspectRooms.length), tone: 'gold' },
            { label: 'Open Tasks', value: String(state.cleaningLogs.filter((l) => l.status !== 'Completed').length), tone: 'info' },
            { label: 'Lost & Found', value: String(state.lostAndFound.length), tone: 'default' },
          ]}
        />

        {currentTab === 'board' ? (
          state.rooms.map((r) => (
            <RecordCard
              key={r.id}
              title={`Room ${r.number} • ${r.category}`}
              subtitle={`${r.floor || '1st Floor'} • ${r.building || 'Main Wing'}`}
              status={r.status}
              actions={
                r.status !== 'Occupied'
                  ? [
                      { label: 'Dirty', variant: 'danger', onPress: () => setRoomHkStatus(r, 'Dirty') },
                      { label: 'Inspection', variant: 'outline', onPress: () => setRoomHkStatus(r, 'Inspection') },
                      { label: 'Clean / Ready', variant: 'primary', onPress: () => setRoomHkStatus(r, 'Available') },
                    ]
                  : []
              }
            />
          ))
        ) : null}

        {currentTab === 'tasks' ? (
          <>
            <SectionCard title="Assign Housekeeping Task">
              <ChipSelect
                label="Room"
                options={state.rooms.map((r) => r.number)}
                value={taskRoom}
                onChange={setTaskRoom}
              />
              <FormInput label="Assigned Attendant" value={taskStaff} onChangeText={setTaskStaff} placeholder="Staff name" />
              <ChipSelect
                label="Cleaning Type"
                options={['Turnover Cleaning', 'Stayover Service', 'Deep Clean', 'Turndown']}
                value={taskType}
                onChange={setTaskType}
              />
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={async () => {
                  if (!taskRoom) return;
                  await syncMut.mutateAsync((raw) => ({
                    cleaningLogs: [
                      {
                        id: `HK-${Date.now()}`,
                        hotelId,
                        roomNumber: taskRoom,
                        assignedStaff: taskStaff.trim() || 'HK Team',
                        cleaningType: taskType,
                        status: 'In Progress',
                        date: today,
                      },
                      ...(Array.isArray(raw.cleaningLogs) ? raw.cleaningLogs : []),
                    ],
                  }));
                  setTaskStaff('');
                  Alert.alert('Task Assigned', `Housekeeping task created for Room ${taskRoom}.`);
                }}
              >
                <Sparkles size={15} color={colors.espresso} />
                <Text style={styles.primaryBtnTxt}>Assign Task</Text>
              </TouchableOpacity>
            </SectionCard>
            {state.cleaningLogs.map((log) => (
              <RecordCard
                key={log.id}
                title={`Rm ${log.roomNumber} • ${log.cleaningType}`}
                subtitle={`${log.assignedStaff} • ${formatDateShort(log.date)}`}
                status={log.status}
                actions={
                  log.status !== 'Completed'
                    ? [
                        {
                          label: 'Mark Completed',
                          variant: 'primary',
                          onPress: () =>
                            syncMut.mutate((raw) => ({
                              cleaningLogs: (raw.cleaningLogs || []).map((l: any) =>
                                l.id === log.id ? { ...l, status: 'Completed' } : l
                              ),
                              rooms: (raw.rooms || []).map((r: any) =>
                                String(r.number) === String(log.roomNumber) && r.status === 'Dirty'
                                  ? { ...r, status: 'Available' }
                                  : r
                              ),
                            })),
                        },
                      ]
                    : []
                }
              />
            ))}
          </>
        ) : null}

        {currentTab === 'laundry' ? (
          <>
            <SectionCard title="New Laundry Order">
              <FormInput label="Room Number" value={laundryRoom} onChangeText={setLaundryRoom} />
              <FormInput label="Garments / Items" value={laundryItems} onChangeText={setLaundryItems} placeholder="2 Shirts, 1 Trouser (Press)" />
              <FormInput label="Amount (₹)" value={laundryAmt} onChangeText={setLaundryAmt} keyboardType="numeric" />
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={async () => {
                  if (!laundryRoom.trim() || !laundryItems.trim()) return;
                  const stay = state.checkins.find(
                    (c) => String(c.roomNumber) === laundryRoom.trim() && c.status !== 'Checked Out'
                  );
                  await syncMut.mutateAsync((raw) => ({
                    laundryOrders: [
                      {
                        id: `LND-${Date.now()}`,
                        hotelId,
                        roomNumber: laundryRoom.trim(),
                        guestName: stay?.guestName || 'Guest',
                        itemsSummary: laundryItems.trim(),
                        amount: safeNum(laundryAmt),
                        status: 'In Progress',
                        date: today,
                      },
                      ...(Array.isArray(raw.laundryOrders) ? raw.laundryOrders : []),
                    ],
                  }));
                  setLaundryRoom('');
                  setLaundryItems('');
                  setLaundryAmt('');
                }}
              >
                <Plus size={15} color={colors.espresso} />
                <Text style={styles.primaryBtnTxt}>Log Laundry Order</Text>
              </TouchableOpacity>
            </SectionCard>
            {state.laundryOrders.map((lo) => (
              <RecordCard
                key={lo.id}
                title={`Rm ${lo.roomNumber} • ${lo.guestName}`}
                subtitle={`${lo.itemsSummary} • ${formatDateShort(lo.date)}`}
                amount={formatCurrency(lo.amount)}
                status={lo.status}
                actions={
                  lo.status !== 'Delivered'
                    ? [
                        {
                          label: 'Mark Delivered',
                          variant: 'primary',
                          onPress: () =>
                            syncMut.mutate((raw) => ({
                              laundryOrders: (raw.laundryOrders || []).map((x: any) =>
                                x.id === lo.id ? { ...x, status: 'Delivered' } : x
                              ),
                            })),
                        },
                      ]
                    : []
                }
              />
            ))}
          </>
        ) : null}

        {currentTab === 'lost-found' ? (
          <>
            <SectionCard title="Register Lost / Found Item">
              <FormInput label="Item Description" value={lfItem} onChangeText={setLfItem} placeholder="Phone charger, wristwatch, sunglasses..." />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <FormInput label="Room / Area" value={lfRoom} onChangeText={setLfRoom} />
                </View>
                <View style={{ flex: 1 }}>
                  <FormInput label="Found By" value={lfFoundBy} onChangeText={setLfFoundBy} />
                </View>
              </View>
              <FormInput label="Notes" value={lfNotes} onChangeText={setLfNotes} />
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={async () => {
                  if (!lfItem.trim()) return;
                  await syncMut.mutateAsync((raw) => ({
                    lostAndFound: [
                      {
                        id: `LF-${Date.now()}`,
                        hotelId,
                        itemName: lfItem.trim(),
                        roomNumber: lfRoom.trim() || 'Lobby',
                        foundBy: lfFoundBy.trim() || 'Housekeeping',
                        status: 'Stored',
                        dateFound: today,
                        notes: lfNotes.trim(),
                      },
                      ...(Array.isArray(raw.lostAndFound) ? raw.lostAndFound : []),
                    ],
                  }));
                  setLfItem('');
                  setLfRoom('');
                  setLfFoundBy('');
                  setLfNotes('');
                }}
              >
                <Text style={styles.primaryBtnTxt}>Register Item</Text>
              </TouchableOpacity>
            </SectionCard>
            {state.lostAndFound.length === 0 ? (
              <EmptyState title="No Lost & Found Records" />
            ) : (
              state.lostAndFound.map((it) => (
                <RecordCard
                  key={it.id}
                  title={it.itemName}
                  subtitle={`Rm ${it.roomNumber} • Found by ${it.foundBy} • ${formatDateShort(it.dateFound)}`}
                  status={it.status}
                  actions={
                    it.status !== 'Returned'
                      ? [
                          {
                            label: 'Mark Returned',
                            variant: 'primary',
                            onPress: () =>
                              syncMut.mutate((raw) => ({
                                lostAndFound: (raw.lostAndFound || []).map((x: any) =>
                                  x.id === it.id ? { ...x, status: 'Returned' } : x
                                ),
                              })),
                          },
                        ]
                      : []
                  }
                />
              ))
            )}
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 14, paddingBottom: 32 },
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

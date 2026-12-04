import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react-native';
import { colors, radius } from '../../theme/theme';
import { AdminModuleKey, RoutePrefill } from '../../types/navigation';
import { PmsStateSnapshot } from '../../types/pms';
import { ModuleTabs } from '../../shared/components/ModuleTabs';
import { KpiRail, SectionCard } from '../../shared/components/StateViews';
import {
  addDaysIso,
  formatCurrency,
  formatDateShort,
  getTodayIso,
} from '../../shared/utils/formatters';

interface StayOverviewScreenProps {
  state: PmsStateSnapshot;
  activeSubTab: string;
  isRefreshing: boolean;
  onRefresh: () => void;
  onSubTabChange: (tab: string) => void;
  onNavigate: (module: AdminModuleKey, subTab?: string, prefill?: RoutePrefill) => void;
}

export function StayOverviewScreen({
  state,
  activeSubTab,
  isRefreshing,
  onRefresh,
  onSubTabChange,
  onNavigate,
}: StayOverviewScreenProps) {
  const today = getTodayIso();
  const [startDate, setStartDate] = useState(today);
  const [spanDays, setSpanDays] = useState<7 | 14>(7);
  const currentTab = activeSubTab || 'tape-chart';

  const dateColumns = useMemo(
    () => Array.from({ length: spanDays }, (_, i) => addDaysIso(startDate, i)),
    [startDate, spanDays]
  );

  const activeCheckins = useMemo(
    () => state.checkins.filter((c) => c.status !== 'Checked Out' && c.status !== 'Cancelled'),
    [state.checkins]
  );

  const unallocatedBookings = useMemo(
    () =>
      state.bookings.filter(
        (b) =>
          (!b.roomNumber || b.roomNumber === 'TBA') &&
          b.status !== 'Cancelled' &&
          b.status !== 'Checked Out'
      ),
    [state.bookings]
  );

  const findOccupantForCell = (roomNumber: string, isoDate: string) => {
    const stay = activeCheckins.find((c) => {
      if (String(c.roomNumber) !== String(roomNumber)) return false;
      const start = c.checkInDate?.slice(0, 10) || today;
      const end = c.checkOutDate?.slice(0, 10) || addDaysIso(start, 1);
      return isoDate >= start && isoDate < end;
    });
    if (stay) return { type: 'occupied' as const, label: stay.guestName, record: stay };

    const booking = state.bookings.find((b) => {
      if (String(b.roomNumber) !== String(roomNumber)) return false;
      if (b.status === 'Cancelled' || b.status === 'Checked Out' || b.status === 'No-Show') return false;
      const start = b.checkInDate?.slice(0, 10) || '';
      const end = b.checkOutDate?.slice(0, 10) || addDaysIso(start, 1);
      return isoDate >= start && isoDate < end;
    });
    if (booking) return { type: 'reserved' as const, label: booking.guestName, record: booking };
    return null;
  };

  return (
    <View style={styles.container}>
      <ModuleTabs
        moduleTitle="Stay Overview & Tape Chart"
        tabs={[
          { id: 'tape-chart', label: 'Room Tape Chart', count: state.rooms.length },
          { id: 'forecast', label: 'Occupancy Forecast' },
          { id: 'unallocated', label: 'Unallocated', count: unallocatedBookings.length },
        ]}
        activeTabId={currentTab}
        onSelectTab={onSubTabChange}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={colors.gold} />}
      >
        <KpiRail
          items={[
            {
              label: 'Total Rooms',
              value: String(state.rooms.length),
              tone: 'default',
            },
            {
              label: 'In-House',
              value: String(activeCheckins.length),
              tone: 'danger',
            },
            {
              label: 'Clean Available',
              value: String(
                state.rooms.filter((r) => r.status === 'Available' || r.status === 'Clean').length
              ),
              tone: 'success',
            },
            {
              label: 'Unallocated',
              value: String(unallocatedBookings.length),
              tone: unallocatedBookings.length > 0 ? 'gold' : 'default',
            },
          ]}
        />

        {currentTab === 'tape-chart' ? (
          <>
            {/* Date Range & Span Toolbar */}
            <View style={styles.toolbar}>
              <View style={styles.navBtns}>
                <TouchableOpacity
                  style={styles.iconBtn}
                  onPress={() => setStartDate(addDaysIso(startDate, -spanDays))}
                >
                  <ChevronLeft size={16} color={colors.textPrimary} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.todayBtn}
                  onPress={() => setStartDate(today)}
                >
                  <Text style={styles.todayBtnText}>Today</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.iconBtn}
                  onPress={() => setStartDate(addDaysIso(startDate, spanDays))}
                >
                  <ChevronRight size={16} color={colors.textPrimary} />
                </TouchableOpacity>
              </View>

              <View style={styles.spanRow}>
                {([7, 14] as const).map((d) => (
                  <TouchableOpacity
                    key={d}
                    style={[styles.spanChip, spanDays === d && styles.spanChipActive]}
                    onPress={() => setSpanDays(d)}
                  >
                    <Text style={[styles.spanText, spanDays === d && styles.spanTextActive]}>
                      {d}D
                    </Text>
                  </TouchableOpacity>
                ))}
                <TouchableOpacity
                  style={styles.newBookingBtn}
                  onPress={() => onNavigate('front-desk', 'checkin', { mode: 'checkin' })}
                >
                  <Plus size={14} color={colors.espresso} />
                  <Text style={styles.newBookingText}>Book</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Horizontal Room × Date Matrix */}
            <SectionCard title="Room × Date Matrix (Tap any free cell to book/check-in)">
              <ScrollView horizontal showsHorizontalScrollIndicator>
                <View>
                  {/* Header */}
                  <View style={styles.matrixHeaderRow}>
                    <View style={styles.roomColHead}>
                      <Text style={styles.headTxt}>Room</Text>
                    </View>
                    {dateColumns.map((d) => (
                      <View
                        key={d}
                        style={[styles.dateColHead, d === today && styles.todayColHead]}
                      >
                        <Text style={[styles.headTxt, d === today && { color: colors.gold }]}>
                          {formatDateShort(d)}
                        </Text>
                      </View>
                    ))}
                  </View>

                  {/* Rows */}
                  {state.rooms.map((room) => (
                    <View key={room.id} style={styles.matrixRow}>
                      <View style={styles.roomCell}>
                        <Text style={styles.roomCellNum}>Rm {room.number}</Text>
                        <Text style={styles.roomCellCat} numberOfLines={1}>
                          {room.category}
                        </Text>
                      </View>
                      {dateColumns.map((isoDate) => {
                        const occ = findOccupantForCell(room.number, isoDate);
                        const isDirtyToday = isoDate === today && room.status === 'Dirty';
                        const isBlocked =
                          room.status === 'Blocked' || room.status === 'Out of Service';

                        const bg = occ
                          ? occ.type === 'occupied'
                            ? colors.dangerBg
                            : colors.infoBg
                          : isBlocked
                          ? colors.borderLight
                          : isDirtyToday
                          ? colors.warningBg
                          : colors.successBg;

                        const txtColor = occ
                          ? occ.type === 'occupied'
                            ? colors.danger
                            : colors.info
                          : isBlocked
                          ? colors.textMuted
                          : isDirtyToday
                          ? colors.warning
                          : colors.success;

                        return (
                          <TouchableOpacity
                            key={isoDate}
                            style={[styles.dateCell, { backgroundColor: bg }]}
                            onPress={() => {
                              if (occ) {
                                onNavigate(
                                  'front-desk',
                                  occ.type === 'occupied' ? 'in-house' : 'reservations'
                                );
                              } else {
                                onNavigate('front-desk', 'checkin', {
                                  roomNumber: room.number,
                                  checkInDate: isoDate,
                                  checkOutDate: addDaysIso(isoDate, 1),
                                  rate: room.rate,
                                  mode: isoDate === today ? 'checkin' : 'advance',
                                });
                              }
                            }}
                          >
                            <Text style={[styles.cellTxt, { color: txtColor }]} numberOfLines={1}>
                              {occ
                                ? occ.label
                                : isBlocked
                                ? 'Blocked'
                                : isDirtyToday
                                ? 'Dirty'
                                : formatCurrency(room.rate)}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  ))}
                </View>
              </ScrollView>
            </SectionCard>
          </>
        ) : null}

        {currentTab === 'forecast' ? (
          <SectionCard title={`Next ${spanDays}-Day Occupancy Forecast`}>
            {dateColumns.map((isoDate) => {
              const total = state.rooms.length || 1;
              const bookedCount = state.rooms.filter((r) =>
                Boolean(findOccupantForCell(r.number, isoDate))
              ).length;
              const pct = Math.round((bookedCount / total) * 100);
              return (
                <View key={isoDate} style={styles.forecastRow}>
                  <Text style={styles.forecastDate}>{formatDateShort(isoDate)}</Text>
                  <View style={styles.barTrack}>
                    <View style={[styles.barFill, { width: `${pct}%` }]} />
                  </View>
                  <Text style={styles.forecastPct}>
                    {bookedCount}/{total} ({pct}%)
                  </Text>
                </View>
              );
            })}
          </SectionCard>
        ) : null}

        {currentTab === 'unallocated' ? (
          <SectionCard title={`Unallocated Reservations (${unallocatedBookings.length})`}>
            {unallocatedBookings.length === 0 ? (
              <Text style={styles.emptyTxt}>All active reservations have assigned rooms.</Text>
            ) : (
              unallocatedBookings.map((b) => (
                <TouchableOpacity
                  key={b.id}
                  style={styles.unallocRow}
                  onPress={() =>
                    onNavigate('front-desk', 'checkin', {
                      bookingId: b.id,
                      guestName: b.guestName,
                      mobile: b.mobile,
                      checkInDate: b.checkInDate,
                      checkOutDate: b.checkOutDate,
                      mode: 'checkin',
                    })
                  }
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.unallocName}>{b.guestName}</Text>
                    <Text style={styles.unallocMeta}>
                      {b.roomType} • {formatDateShort(b.checkInDate)} → {formatDateShort(b.checkOutDate)}
                    </Text>
                  </View>
                  <Text style={styles.assignTxt}>Assign Room →</Text>
                </TouchableOpacity>
              ))
            )}
          </SectionCard>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 14, paddingBottom: 32 },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  navBtns: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayBtn: {
    paddingHorizontal: 12,
    height: 34,
    borderRadius: radius.sm,
    backgroundColor: colors.espresso,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayBtnText: { fontSize: 12, fontWeight: '700', color: colors.gold },
  spanRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  spanChip: {
    paddingHorizontal: 10,
    height: 34,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spanChipActive: { backgroundColor: colors.espresso, borderColor: colors.espresso },
  spanText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  spanTextActive: { color: colors.gold },
  newBookingBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.gold,
    paddingHorizontal: 10,
    height: 34,
    borderRadius: radius.sm,
  },
  newBookingText: { fontSize: 12, fontWeight: '800', color: colors.espresso },
  matrixHeaderRow: { flexDirection: 'row', backgroundColor: colors.espresso, borderRadius: 6 },
  roomColHead: { width: 82, padding: 8 },
  dateColHead: { width: 78, padding: 8, alignItems: 'center' },
  todayColHead: { backgroundColor: '#2B211B' },
  headTxt: { fontSize: 11, fontWeight: '800', color: '#FFFFFF' },
  matrixRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  roomCell: { width: 82, padding: 6, justifyContent: 'center', backgroundColor: colors.surface },
  roomCellNum: { fontSize: 12, fontWeight: '800', color: colors.textPrimary },
  roomCellCat: { fontSize: 10, color: colors.textMuted },
  dateCell: {
    width: 78,
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderLeftWidth: 1,
    borderLeftColor: colors.surface,
  },
  cellTxt: { fontSize: 10.5, fontWeight: '700' },
  forecastRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  forecastDate: { width: 64, fontSize: 12, fontWeight: '700', color: colors.textPrimary },
  barTrack: {
    flex: 1,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.borderLight,
    overflow: 'hidden',
  },
  barFill: { height: '100%', backgroundColor: colors.gold, borderRadius: 5 },
  forecastPct: { width: 76, textAlign: 'right', fontSize: 11.5, fontWeight: '700', color: colors.textSecondary },
  emptyTxt: { fontSize: 12.5, color: colors.textMuted, paddingVertical: 8 },
  unallocRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  unallocName: { fontSize: 13.5, fontWeight: '700', color: colors.textPrimary },
  unallocMeta: { fontSize: 11.5, color: colors.textSecondary, marginTop: 2 },
  assignTxt: { fontSize: 12, fontWeight: '800', color: colors.goldDark },
});

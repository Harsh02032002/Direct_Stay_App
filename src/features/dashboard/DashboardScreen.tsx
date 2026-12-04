import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  RefreshControl,
  Alert,
} from 'react-native';
import {
  CalendarPlus,
  DoorOpen,
  UtensilsCrossed,
  Receipt,
  CalendarDays,
  BedDouble,
  Sparkles,
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  Ban,
  LogOut,
  X,
} from 'lucide-react-native';
import { colors, radius, shadows } from '../../theme/theme';
import { AdminModuleKey, RoutePrefill } from '../../types/navigation';
import { HotelProfile, PmsStateSnapshot, Room } from '../../types/pms';
import {
  formatCurrency,
  formatDateShort,
  getTodayIso,
  safeNum,
} from '../../shared/utils/formatters';
import { SearchBar } from '../../shared/components/SearchBar';
import { KpiRail, SectionCard } from '../../shared/components/StateViews';
import { StatusBadge } from '../../shared/components/StatusBadge';
import { useDailyCollectionQuery } from '../../data/queries/usePmsQueries';
import { useSyncPatchMutation } from '../../data/mutations/usePmsMutations';

interface DashboardScreenProps {
  hotelId: string;
  hotel: HotelProfile | null;
  state: PmsStateSnapshot;
  isRefreshing: boolean;
  onRefresh: () => void;
  onNavigate: (module: AdminModuleKey, subTab?: string, prefill?: RoutePrefill) => void;
}

const RACK_FILTERS = ['All', 'Available', 'Occupied', 'Reserved', 'Dirty', 'Blocked'] as const;

export function DashboardScreen({
  hotelId,
  hotel,
  state,
  isRefreshing,
  onRefresh,
  onNavigate,
}: DashboardScreenProps) {
  const today = getTodayIso();
  const [search, setSearch] = useState('');
  const [rackFilter, setRackFilter] = useState<(typeof RACK_FILTERS)[number]>('All');
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [moveTargetRoomNo, setMoveTargetRoomNo] = useState<string>('');
  const [showMovePicker, setShowMovePicker] = useState(false);

  const dailyCollQ = useDailyCollectionQuery(hotelId, today, today, '');
  const syncMutation = useSyncPatchMutation(hotelId);

  const activeCheckins = useMemo(
    () => state.checkins.filter((c) => c.status !== 'Checked Out' && c.status !== 'Cancelled'),
    [state.checkins]
  );

  const metrics = useMemo(() => {
    const totalRooms = state.rooms.length;
    const occupiedRooms = state.rooms.filter((r) => r.status === 'Occupied').length;
    const availableRooms = state.rooms.filter(
      (r) => r.status === 'Available' || r.status === 'Clean'
    ).length;
    const dirtyRooms = state.rooms.filter((r) => r.status === 'Dirty').length;
    const blockedRooms = state.rooms.filter(
      (r) => r.status === 'Blocked' || r.status === 'Out of Service'
    ).length;
    const reservedRooms = state.rooms.filter((r) => r.status === 'Reserved').length;

    const occupancyPct = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

    const arrivalsToday = state.bookings.filter(
      (b) =>
        b.checkInDate?.slice(0, 10) === today &&
        b.status !== 'Cancelled' &&
        b.status !== 'Checked Out' &&
        b.status !== 'No-Show'
    );
    const departuresToday = activeCheckins.filter(
      (c) => c.checkOutDate?.slice(0, 10) === today
    );

    const serverCollection = safeNum(
      dailyCollQ.data?.totals?.totalPayment ??
        dailyCollQ.data?.totalCollected ??
        dailyCollQ.data?.totals?.totalCollected ??
        dailyCollQ.data?.summary?.totalCollected
    );

    const pendingDues = state.invoices
      .filter((inv) => inv.invoiceStatus !== 'Superseded' && inv.documentType !== 'CreditNote')
      .reduce((acc, inv) => acc + Math.max(0, safeNum(inv.pendingAmount)), 0);

    const activeRevenue = activeCheckins.reduce((sum, c) => sum + safeNum(c.roomRate), 0);
    const adr = occupiedRooms > 0 ? Math.round(activeRevenue / occupiedRooms) : 0;
    const revPar = totalRooms > 0 ? Math.round(activeRevenue / totalRooms) : 0;

    const pendingHkTasks = state.cleaningLogs.filter((l) => l.status !== 'Completed').length;
    const lowStockCount = state.inventoryProducts.filter(
      (p) => safeNum(p.currentStock) <= safeNum(p.minStockLevel)
    ).length;
    const activePosOrders = state.posOrders.filter(
      (o) => o.status !== 'Completed' && o.status !== 'Paid' && o.status !== 'Cancelled'
    ).length;

    return {
      totalRooms,
      occupiedRooms,
      availableRooms,
      dirtyRooms,
      blockedRooms,
      reservedRooms,
      occupancyPct,
      arrivalsToday,
      departuresToday,
      serverCollection,
      pendingDues,
      adr,
      revPar,
      pendingHkTasks,
      lowStockCount,
      activePosOrders,
    };
  }, [state, activeCheckins, today, dailyCollQ.data]);

  const filteredRooms = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.rooms.filter((r) => {
      if (rackFilter !== 'All') {
        if (rackFilter === 'Available' && r.status !== 'Available' && r.status !== 'Clean') {
          return false;
        }
        if (rackFilter === 'Blocked' && r.status !== 'Blocked' && r.status !== 'Out of Service') {
          return false;
        }
        if (
          rackFilter !== 'Available' &&
          rackFilter !== 'Blocked' &&
          r.status !== rackFilter
        ) {
          return false;
        }
      }
      if (!q) return true;
      const stay = activeCheckins.find((c) => String(c.roomNumber) === String(r.number));
      return (
        String(r.number).toLowerCase().includes(q) ||
        String(r.category || '').toLowerCase().includes(q) ||
        String(stay?.guestName || '').toLowerCase().includes(q) ||
        String(stay?.mobile || '').toLowerCase().includes(q)
      );
    });
  }, [state.rooms, rackFilter, search, activeCheckins]);

  const globalSearchMatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (q.length < 2) return null;
    const bookings = state.bookings
      .filter(
        (b) =>
          String(b.guestName || '').toLowerCase().includes(q) ||
          String(b.mobile || '').toLowerCase().includes(q) ||
          String(b.roomNumber || '').toLowerCase().includes(q) ||
          String(b.bookingNo || b.id).toLowerCase().includes(q)
      )
      .slice(0, 5);
    const invoices = state.invoices
      .filter(
        (inv) =>
          String(inv.invoiceNumber || '').toLowerCase().includes(q) ||
          String(inv.guestName || '').toLowerCase().includes(q)
      )
      .slice(0, 4);
    return { bookings, invoices };
  }, [search, state.bookings, state.invoices]);

  const activeStayForSelectedRoom = useMemo(() => {
    if (!selectedRoom) return null;
    return activeCheckins.find((c) => String(c.roomNumber) === String(selectedRoom.number)) || null;
  }, [selectedRoom, activeCheckins]);

  const updateRoomStatus = async (room: Room, nextStatus: Room['status'], blockReason?: string) => {
    try {
      await syncMutation.mutateAsync((raw) => {
        const rooms = Array.isArray(raw.rooms) ? [...raw.rooms] : [];
        return {
          rooms: rooms.map((r: any) =>
            r.id === room.id
              ? { ...r, status: nextStatus, blockReason: blockReason || '' }
              : r
          ),
        };
      });
      setSelectedRoom(null);
    } catch (err: any) {
      Alert.alert('Update Failed', err?.message || 'Could not update room status.');
    }
  };

  const handleRoomMove = async () => {
    if (!selectedRoom || !activeStayForSelectedRoom || !moveTargetRoomNo) return;
    try {
      await syncMutation.mutateAsync((raw) => {
        const nextRooms = (raw.rooms || []).map((r: any) => {
          if (String(r.number) === String(selectedRoom.number) && (!r.hotelId || r.hotelId === hotelId)) {
            return { ...r, status: 'Dirty' };
          }
          if (String(r.number) === String(moveTargetRoomNo) && (!r.hotelId || r.hotelId === hotelId)) {
            return { ...r, status: 'Occupied' };
          }
          return r;
        });
        const nextCheckins = (raw.checkins || []).map((c: any) =>
          c.id === activeStayForSelectedRoom.id ? { ...c, roomNumber: moveTargetRoomNo } : c
        );
        const nextBookings = (raw.bookings || []).map((b: any) =>
          b.id === activeStayForSelectedRoom.bookingId
            ? { ...b, roomNumber: moveTargetRoomNo }
            : b
        );
        return { rooms: nextRooms, checkins: nextCheckins, bookings: nextBookings };
      });
      setShowMovePicker(false);
      setMoveTargetRoomNo('');
      setSelectedRoom(null);
      Alert.alert('Room Shifted', `Guest moved to Room ${moveTargetRoomNo}. Old room marked Dirty.`);
    } catch (err: any) {
      Alert.alert('Room Transfer Failed', err?.message || 'Unable to move room.');
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing || dailyCollQ.isFetching}
          onRefresh={() => {
            onRefresh();
            dailyCollQ.refetch();
          }}
          tintColor={colors.gold}
        />
      }
    >
      {/* Operational Date & Property Banner */}
      <View style={styles.dateRow}>
        <View>
          <Text style={styles.pageHeading}>Operations Dashboard</Text>
          <Text style={styles.pageSub}>
            {hotel?.name || 'DirectStay Property'} • {formatDateShort(today)}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.tapeBtn}
          onPress={() => onNavigate('stay-overview', 'tape-chart')}
        >
          <CalendarDays size={15} color={colors.espresso} />
          <Text style={styles.tapeBtnText}>Stay Map</Text>
        </TouchableOpacity>
      </View>

      {/* Global Search */}
      <SearchBar
        value={search}
        onChangeText={setSearch}
        placeholder="Search room, guest, mobile, booking, invoice..."
      />

      {globalSearchMatches &&
      (globalSearchMatches.bookings.length > 0 || globalSearchMatches.invoices.length > 0) ? (
        <SectionCard title="Quick Search Matches">
          {globalSearchMatches.bookings.map((b) => (
            <TouchableOpacity
              key={b.id}
              style={styles.matchRow}
              onPress={() => onNavigate('front-desk', 'reservations')}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.matchTitle}>
                  {b.guestName} • Rm {b.roomNumber || 'TBA'}
                </Text>
                <Text style={styles.matchSub}>
                  {b.mobile} • {formatDateShort(b.checkInDate)} → {formatDateShort(b.checkOutDate)}
                </Text>
              </View>
              <StatusBadge label={b.status} />
            </TouchableOpacity>
          ))}
          {globalSearchMatches.invoices.map((inv) => (
            <TouchableOpacity
              key={inv.id}
              style={styles.matchRow}
              onPress={() => onNavigate('billing', 'all')}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.matchTitle}>
                  Invoice {inv.invoiceNumber} • {inv.guestName}
                </Text>
                <Text style={styles.matchSub}>
                  Total {formatCurrency(inv.finalAmount)} • Due {formatCurrency(inv.pendingAmount)}
                </Text>
              </View>
              <StatusBadge label={inv.isPaid ? 'Paid' : 'Pending'} />
            </TouchableOpacity>
          ))}
        </SectionCard>
      ) : null}

      {/* Executive 6-KPI Horizontal Rail (Exact /admin Metrics) */}
      <KpiRail
        items={[
          {
            label: "Today's Collection",
            value: formatCurrency(metrics.serverCollection),
            hint: 'Authoritative sheet',
            tone: 'success',
          },
          {
            label: 'Occupancy',
            value: `${metrics.occupancyPct}%`,
            hint: `${metrics.occupiedRooms}/${metrics.totalRooms} rooms`,
            tone: 'gold',
          },
          {
            label: 'ADR / RevPAR',
            value: formatCurrency(metrics.adr),
            hint: `RevPAR ${formatCurrency(metrics.revPar)}`,
            tone: 'info',
          },
          {
            label: 'Arrivals Today',
            value: String(metrics.arrivalsToday.length),
            hint: `${metrics.departuresToday.length} departures`,
            tone: 'default',
          },
          {
            label: 'In-House Stays',
            value: String(activeCheckins.length),
            hint: `${metrics.availableRooms} clean avail`,
            tone: 'info',
          },
          {
            label: 'Pending Dues',
            value: formatCurrency(metrics.pendingDues),
            hint: 'Open invoices',
            tone: metrics.pendingDues > 0 ? 'danger' : 'success',
          },
        ]}
      />

      {/* Quick Action Strip (High-Frequency Hotel Desk Actions) */}
      <View style={styles.quickGrid}>
        <TouchableOpacity
          style={styles.quickBtn}
          onPress={() => onNavigate('front-desk', 'checkin', { mode: 'checkin' })}
        >
          <DoorOpen size={18} color={colors.goldDark} />
          <Text style={styles.quickLabel}>New Check-In</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.quickBtn}
          onPress={() => onNavigate('front-desk', 'checkin', { mode: 'advance' })}
        >
          <CalendarPlus size={18} color={colors.info} />
          <Text style={styles.quickLabel}>Reservation</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.quickBtn}
          onPress={() => onNavigate('pos', 'terminal')}
        >
          <UtensilsCrossed size={18} color={colors.success} />
          <Text style={styles.quickLabel}>POS Order</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.quickBtn}
          onPress={() => onNavigate('billing', 'all')}
        >
          <Receipt size={18} color={colors.espresso} />
          <Text style={styles.quickLabel}>Invoices</Text>
        </TouchableOpacity>
      </View>

      {/* 4 Operational Summary Cards (2x2 Grid matching /admin Dashboard) */}
      <View style={styles.summaryGrid}>
        <TouchableOpacity
          style={styles.summaryTile}
          onPress={() => onNavigate('rooms', 'dashboard')}
        >
          <View style={styles.summaryHead}>
            <BedDouble size={15} color={colors.goldDark} />
            <Text style={styles.summaryTitle}>Room Status</Text>
          </View>
          <Text style={styles.summaryVal}>
            {metrics.availableRooms} Free / {metrics.occupiedRooms} Occ
          </Text>
          <Text style={styles.summaryHint}>
            {metrics.reservedRooms} Res • {metrics.dirtyRooms} Dirty • {metrics.blockedRooms} Blk
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.summaryTile}
          onPress={() => onNavigate('housekeeping', 'board')}
        >
          <View style={styles.summaryHead}>
            <Sparkles size={15} color={colors.warning} />
            <Text style={styles.summaryTitle}>Housekeeping</Text>
          </View>
          <Text style={styles.summaryVal}>{metrics.dirtyRooms} Dirty Rooms</Text>
          <Text style={styles.summaryHint}>{metrics.pendingHkTasks} active tasks queued</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.summaryTile}
          onPress={() => onNavigate('pos', 'current-orders')}
        >
          <View style={styles.summaryHead}>
            <UtensilsCrossed size={15} color={colors.success} />
            <Text style={styles.summaryTitle}>F&B / Kitchen</Text>
          </View>
          <Text style={styles.summaryVal}>{metrics.activePosOrders} Open Orders</Text>
          <Text style={styles.summaryHint}>Room service & dine-in</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.summaryTile}
          onPress={() => onNavigate('inventory', 'products')}
        >
          <View style={styles.summaryHead}>
            <AlertTriangle size={15} color={colors.danger} />
            <Text style={styles.summaryTitle}>Alerts & Stock</Text>
          </View>
          <Text style={styles.summaryVal}>{metrics.lowStockCount} Low Stock</Text>
          <Text style={styles.summaryHint}>
            {state.notifications.filter((n) => !n.read).length} unread alerts
          </Text>
        </TouchableOpacity>
      </View>

      {/* Live Room Status Rack (Interactive with Filters & Tap Actions) */}
      <SectionCard
        title={`Live Room Rack (${filteredRooms.length}/${metrics.totalRooms})`}
        right={
          <TouchableOpacity onPress={() => onNavigate('rooms', 'dashboard')}>
            <Text style={styles.viewAllLink}>Manage Rooms →</Text>
          </TouchableOpacity>
        }
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {RACK_FILTERS.map((f) => {
            const active = rackFilter === f;
            return (
              <TouchableOpacity
                key={f}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setRackFilter(f)}
              >
                <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                  {f}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.rackGrid}>
          {filteredRooms.map((room) => {
            const stay = activeCheckins.find((c) => String(c.roomNumber) === String(room.number));
            const statusColor =
              room.status === 'Occupied'
                ? colors.danger
                : room.status === 'Available' || room.status === 'Clean'
                ? colors.success
                : room.status === 'Dirty'
                ? colors.warning
                : room.status === 'Reserved'
                ? colors.info
                : colors.textMuted;
            return (
              <TouchableOpacity
                key={room.id}
                style={[styles.roomTile, { borderLeftColor: statusColor }]}
                onPress={() => setSelectedRoom(room)}
                activeOpacity={0.8}
              >
                <View style={styles.roomTileTop}>
                  <Text style={styles.roomNum}>Rm {room.number}</Text>
                  <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
                </View>
                <Text style={styles.roomCat} numberOfLines={1}>
                  {room.category}
                </Text>
                <Text style={styles.roomGuest} numberOfLines={1}>
                  {stay ? stay.guestName : `${formatCurrency(room.rate)}/nt`}
                </Text>
                <Text style={[styles.roomStatusTxt, { color: statusColor }]} numberOfLines={1}>
                  {room.status}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </SectionCard>

      {/* Today's Arrivals */}
      <SectionCard
        title={`Today's Arrivals (${metrics.arrivalsToday.length})`}
        right={
          <TouchableOpacity onPress={() => onNavigate('front-desk', 'arrivals-today')}>
            <Text style={styles.viewAllLink}>View All →</Text>
          </TouchableOpacity>
        }
      >
        {metrics.arrivalsToday.length === 0 ? (
          <Text style={styles.emptySmall}>No pending arrivals scheduled for today.</Text>
        ) : (
          metrics.arrivalsToday.slice(0, 5).map((b) => (
            <View key={b.id} style={styles.movementRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.moveGuest}>{b.guestName}</Text>
                <Text style={styles.moveSub}>
                  Rm {b.roomNumber || 'TBA'} • {b.bookingSource || 'Direct'} • Adv{' '}
                  {formatCurrency(b.advanceAmount)}
                </Text>
              </View>
              {b.status !== 'Checked In' ? (
                <TouchableOpacity
                  style={styles.actionPillGold}
                  onPress={() =>
                    onNavigate('front-desk', 'checkin', {
                      bookingId: b.id,
                      roomNumber: b.roomNumber,
                      guestName: b.guestName,
                      mobile: b.mobile,
                      checkInDate: b.checkInDate,
                      checkOutDate: b.checkOutDate,
                      mode: 'checkin',
                    })
                  }
                >
                  <Text style={styles.actionPillGoldText}>Check In</Text>
                </TouchableOpacity>
              ) : (
                <StatusBadge label="Checked In" />
              )}
            </View>
          ))
        )}
      </SectionCard>

      {/* Today's Departures */}
      <SectionCard
        title={`Today's Departures (${metrics.departuresToday.length})`}
        right={
          <TouchableOpacity onPress={() => onNavigate('front-desk', 'departures-today')}>
            <Text style={styles.viewAllLink}>View All →</Text>
          </TouchableOpacity>
        }
      >
        {metrics.departuresToday.length === 0 ? (
          <Text style={styles.emptySmall}>No checkouts scheduled for today.</Text>
        ) : (
          metrics.departuresToday.slice(0, 5).map((c) => (
            <View key={c.id} style={styles.movementRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.moveGuest}>
                  Rm {c.roomNumber} • {c.guestName}
                </Text>
                <Text style={styles.moveSub}>
                  {c.mobile || c.phone || '—'} • Rate {formatCurrency(c.roomRate)}/nt
                </Text>
              </View>
              <TouchableOpacity
                style={styles.actionPillDark}
                onPress={() => onNavigate('front-desk', 'in-house')}
              >
                <Text style={styles.actionPillDarkText}>Checkout</Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </SectionCard>

      {/* Interactive Room Action Modal */}
      <Modal
        visible={Boolean(selectedRoom)}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setSelectedRoom(null);
          setShowMovePicker(false);
        }}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>
                  Room {selectedRoom?.number} • {selectedRoom?.category}
                </Text>
                <Text style={styles.modalSub}>
                  Tariff {formatCurrency(selectedRoom?.rate)}/night • Status: {selectedRoom?.status}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  setSelectedRoom(null);
                  setShowMovePicker(false);
                }}
                style={styles.closeBtn}
              >
                <X size={20} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            {activeStayForSelectedRoom ? (
              <View style={styles.guestInfoBox}>
                <Text style={styles.guestInfoName}>{activeStayForSelectedRoom.guestName}</Text>
                <Text style={styles.guestInfoMeta}>
                  {activeStayForSelectedRoom.mobile || activeStayForSelectedRoom.phone} •{' '}
                  {formatDateShort(activeStayForSelectedRoom.checkInDate)} →{' '}
                  {formatDateShort(activeStayForSelectedRoom.checkOutDate)}
                </Text>
                <Text style={styles.guestInfoMeta}>
                  GRC: {activeStayForSelectedRoom.grcNumber || 'Assigned'} • Rate:{' '}
                  {formatCurrency(activeStayForSelectedRoom.roomRate)}/nt
                </Text>
              </View>
            ) : null}

            {!showMovePicker ? (
              <View style={styles.modalActions}>
                {selectedRoom &&
                (selectedRoom.status === 'Available' || selectedRoom.status === 'Clean') ? (
                  <>
                    <TouchableOpacity
                      style={styles.modalActionGold}
                      onPress={() => {
                        const r = selectedRoom;
                        setSelectedRoom(null);
                        onNavigate('front-desk', 'checkin', {
                          roomNumber: r.number,
                          rate: r.rate,
                          mode: 'checkin',
                        });
                      }}
                    >
                      <DoorOpen size={16} color={colors.espresso} />
                      <Text style={styles.modalActionGoldText}>Walk-In Check-In</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.modalActionOutline}
                      onPress={() => {
                        const r = selectedRoom;
                        setSelectedRoom(null);
                        onNavigate('front-desk', 'checkin', {
                          roomNumber: r.number,
                          rate: r.rate,
                          mode: 'advance',
                        });
                      }}
                    >
                      <CalendarPlus size={16} color={colors.textPrimary} />
                      <Text style={styles.modalActionOutlineText}>Advance Reservation</Text>
                    </TouchableOpacity>
                  </>
                ) : null}

                {activeStayForSelectedRoom ? (
                  <>
                    <TouchableOpacity
                      style={styles.modalActionGold}
                      onPress={() => {
                        setSelectedRoom(null);
                        onNavigate('front-desk', 'in-house');
                      }}
                    >
                      <LogOut size={16} color={colors.espresso} />
                      <Text style={styles.modalActionGoldText}>Open Stay & Checkout</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.modalActionOutline}
                      onPress={() => {
                        const r = selectedRoom!;
                        setSelectedRoom(null);
                        onNavigate('pos', 'terminal', { roomNumber: r.number });
                      }}
                    >
                      <UtensilsCrossed size={16} color={colors.textPrimary} />
                      <Text style={styles.modalActionOutlineText}>Post Room Service Food</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.modalActionOutline}
                      onPress={() => setShowMovePicker(true)}
                    >
                      <ArrowRightLeft size={16} color={colors.textPrimary} />
                      <Text style={styles.modalActionOutlineText}>Shift / Transfer Room</Text>
                    </TouchableOpacity>
                  </>
                ) : null}

                {selectedRoom && selectedRoom.status !== 'Occupied' ? (
                  <View style={styles.modalMiniRow}>
                    <TouchableOpacity
                      style={[styles.modalMiniBtn, { backgroundColor: colors.successBg }]}
                      onPress={() => updateRoomStatus(selectedRoom, 'Available')}
                    >
                      <CheckCircle2 size={14} color={colors.success} />
                      <Text style={[styles.modalMiniTxt, { color: colors.success }]}>Mark Clean</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.modalMiniBtn, { backgroundColor: colors.warningBg }]}
                      onPress={() => updateRoomStatus(selectedRoom, 'Dirty')}
                    >
                      <Sparkles size={14} color={colors.warning} />
                      <Text style={[styles.modalMiniTxt, { color: colors.warning }]}>Mark Dirty</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.modalMiniBtn, { backgroundColor: colors.dangerBg }]}
                      onPress={() =>
                        updateRoomStatus(
                          selectedRoom,
                          selectedRoom.status === 'Blocked' ? 'Available' : 'Blocked',
                          selectedRoom.status === 'Blocked' ? '' : 'Maintenance'
                        )
                      }
                    >
                      <Ban size={14} color={colors.danger} />
                      <Text style={[styles.modalMiniTxt, { color: colors.danger }]}>
                        {selectedRoom.status === 'Blocked' ? 'Unblock' : 'Block'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            ) : (
              <View>
                <Text style={styles.moveHeading}>Select Target Available Room</Text>
                <ScrollView style={{ maxHeight: 220 }} contentContainerStyle={styles.moveGrid}>
                  {state.rooms
                    .filter((r) => r.status === 'Available' || r.status === 'Clean')
                    .map((r) => {
                      const active = moveTargetRoomNo === r.number;
                      return (
                        <TouchableOpacity
                          key={r.id}
                          style={[styles.moveRoomChip, active && styles.moveRoomChipActive]}
                          onPress={() => setMoveTargetRoomNo(r.number)}
                        >
                          <Text
                            style={[styles.moveRoomTxt, active && styles.moveRoomTxtActive]}
                          >
                            Rm {r.number} ({r.category})
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                </ScrollView>
                <View style={styles.modalMiniRow}>
                  <TouchableOpacity
                    style={[styles.modalMiniBtn, { backgroundColor: colors.background }]}
                    onPress={() => setShowMovePicker(false)}
                  >
                    <Text style={styles.modalMiniTxt}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.modalMiniBtn,
                      { backgroundColor: colors.gold, opacity: moveTargetRoomNo ? 1 : 0.5 },
                    ]}
                    disabled={!moveTargetRoomNo || syncMutation.isPending}
                    onPress={handleRoomMove}
                  >
                    <Text style={[styles.modalMiniTxt, { color: colors.espresso }]}>
                      Confirm Transfer
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 14, paddingBottom: 32 },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  pageHeading: { fontSize: 19, fontWeight: '900', color: colors.textPrimary },
  pageSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  tapeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.gold,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
  },
  tapeBtnText: { fontSize: 12, fontWeight: '800', color: colors.espresso },
  quickGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  quickBtn: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 5,
    ...shadows.subtle,
  },
  quickLabel: { fontSize: 11, fontWeight: '700', color: colors.textPrimary },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  summaryTile: {
    width: '48.5%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    ...shadows.subtle,
  },
  summaryHead: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  summaryTitle: { fontSize: 11.5, fontWeight: '700', color: colors.textSecondary },
  summaryVal: { fontSize: 14.5, fontWeight: '800', color: colors.textPrimary },
  summaryHint: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  viewAllLink: { fontSize: 12, fontWeight: '700', color: colors.goldDark },
  filterRow: { gap: 6, paddingBottom: 10 },
  filterChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: { backgroundColor: colors.espresso, borderColor: colors.espresso },
  filterChipText: { fontSize: 11.5, fontWeight: '700', color: colors.textSecondary },
  filterChipTextActive: { color: colors.gold },
  rackGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  roomTile: {
    width: '31.3%',
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderLeftWidth: 4,
    padding: 8,
  },
  roomTileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  roomNum: { fontSize: 13, fontWeight: '800', color: colors.textPrimary },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  roomCat: { fontSize: 10.5, color: colors.textSecondary, marginTop: 2 },
  roomGuest: { fontSize: 11, fontWeight: '600', color: colors.textPrimary, marginTop: 3 },
  roomStatusTxt: { fontSize: 10, fontWeight: '800', marginTop: 3 },
  movementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    gap: 8,
  },
  moveGuest: { fontSize: 13.5, fontWeight: '700', color: colors.textPrimary },
  moveSub: { fontSize: 11.5, color: colors.textSecondary, marginTop: 2 },
  actionPillGold: {
    backgroundColor: colors.gold,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: radius.sm,
  },
  actionPillGoldText: { fontSize: 11.5, fontWeight: '800', color: colors.espresso },
  actionPillDark: {
    backgroundColor: colors.espresso,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: radius.sm,
  },
  actionPillDarkText: { fontSize: 11.5, fontWeight: '700', color: '#FFFFFF' },
  emptySmall: { fontSize: 12.5, color: colors.textMuted, paddingVertical: 8 },
  matchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  matchTitle: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  matchSub: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: 18,
    paddingBottom: 28,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: colors.textPrimary },
  modalSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  closeBtn: { padding: 4 },
  guestInfoBox: {
    backgroundColor: colors.goldSoft,
    borderRadius: radius.md,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#F2E2B5',
  },
  guestInfoName: { fontSize: 15, fontWeight: '800', color: colors.espresso },
  guestInfoMeta: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  modalActions: { gap: 10 },
  modalActionGold: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.gold,
    height: 44,
    borderRadius: radius.md,
  },
  modalActionGoldText: { fontSize: 14, fontWeight: '800', color: colors.espresso },
  modalActionOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    height: 44,
    borderRadius: radius.md,
  },
  modalActionOutlineText: { fontSize: 13.5, fontWeight: '700', color: colors.textPrimary },
  modalMiniRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
  modalMiniBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 40,
    borderRadius: radius.md,
  },
  modalMiniTxt: { fontSize: 12, fontWeight: '700', color: colors.textPrimary },
  moveHeading: { fontSize: 13, fontWeight: '700', color: colors.textPrimary, marginBottom: 8 },
  moveGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 10 },
  moveRoomChip: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  moveRoomChipActive: { borderColor: colors.gold, backgroundColor: colors.goldSoft },
  moveRoomTxt: { fontSize: 12, fontWeight: '700', color: colors.textPrimary },
  moveRoomTxtActive: { color: colors.espresso },
});

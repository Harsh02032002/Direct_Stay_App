import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ScrollView,
  TouchableOpacity,
  Modal,
  Alert,
  RefreshControl,
} from 'react-native';
import { X, Plus, Droplets, RotateCcw, Printer, IndianRupee } from 'lucide-react-native';
import { colors, radius } from '../../theme/theme';
import { AdminModuleKey, RoutePrefill } from '../../types/navigation';
import { GuestCheckIn, HotelProfile, PmsStateSnapshot } from '../../types/pms';
import { ModuleTabs, SubTabItem } from '../../shared/components/ModuleTabs';
import { SearchBar } from '../../shared/components/SearchBar';
import { RecordCard } from '../../shared/components/RecordCard';
import { EmptyState, SectionCard } from '../../shared/components/StateViews';
import { FormInput, ChipSelect } from '../../shared/components/FormInput';
import {
  addDaysIso,
  formatCurrency,
  formatDateShort,
  getTodayIso,
  safeNum,
} from '../../shared/utils/formatters';
import { CheckInFormTab } from './CheckInFormTab';
import { CheckoutModal } from './CheckoutModal';
import {
  useCheckoutUndoMutation,
  useGuestServiceMutation,
  useRecordPaymentMutation,
  useSyncPatchMutation,
} from '../../data/mutations/usePmsMutations';
import { useGuestServicesQuery } from '../../data/queries/usePmsQueries';
import { printService } from '../../services/print.service';
import { buildGrcHtml } from '../../shared/utils/documentHtmlTemplates';

interface FrontDeskModuleProps {
  hotelId: string;
  hotel: HotelProfile | null;
  state: PmsStateSnapshot;
  activeSubTab: string;
  prefill?: RoutePrefill;
  isRefreshing: boolean;
  onRefresh: () => void;
  onSubTabChange: (tabId: string) => void;
  onNavigate: (module: AdminModuleKey, subTab?: string, prefill?: RoutePrefill) => void;
}

const RESERVATION_FILTERS = ['All', 'Individual', 'Group', 'Corporate', 'Event / Banquet', 'OTA', 'Walk-In'];

export function FrontDeskModule({
  hotelId,
  hotel,
  state,
  activeSubTab,
  prefill,
  isRefreshing,
  onRefresh,
  onSubTabChange,
  onNavigate,
}: FrontDeskModuleProps) {
  const today = getTodayIso();
  const tomorrow = addDaysIso(today, 1);

  const [search, setSearch] = useState('');
  const [resFilter, setResFilter] = useState('All');
  const [checkoutStay, setCheckoutStay] = useState<GuestCheckIn | null>(null);
  const [extendStay, setExtendStay] = useState<GuestCheckIn | null>(null);
  const [extendDate, setExtendDate] = useState('');
  const [extendRate, setExtendRate] = useState('');
  const [payTarget, setPayTarget] = useState<{ bookingId?: string; checkinId?: string; guestName: string } | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Cash');
  const [payRef, setPayRef] = useState('');

  // Water Bottles & Guest Services forms
  const [waterRoom, setWaterRoom] = useState('');
  const [waterCompQty, setWaterCompQty] = useState('2');
  const [waterPaidQty, setWaterPaidQty] = useState('0');
  const [svcName, setSvcName] = useState('');
  const [svcAmount, setSvcAmount] = useState('');
  const [agentName, setAgentName] = useState('');
  const [agentPhone, setAgentPhone] = useState('');
  const [agentComm, setAgentComm] = useState('10');

  const syncMutation = useSyncPatchMutation(hotelId);
  const recordPaymentMutation = useRecordPaymentMutation(hotelId);
  const undoCheckoutMutation = useCheckoutUndoMutation(hotelId);
  const guestServiceMutation = useGuestServiceMutation(hotelId);
  const guestServicesQ = useGuestServicesQuery(hotelId);

  const activeCheckins = useMemo(
    () => state.checkins.filter((c) => c.status !== 'Checked Out' && c.status !== 'Cancelled'),
    [state.checkins]
  );
  const checkedOutStays = useMemo(
    () => state.checkins.filter((c) => c.status === 'Checked Out'),
    [state.checkins]
  );
  const arrivalsToday = useMemo(
    () =>
      state.bookings.filter(
        (b) => b.checkInDate?.slice(0, 10) === today && b.status !== 'Cancelled' && b.status !== 'Checked Out'
      ),
    [state.bookings, today]
  );
  const arrivalsTomorrow = useMemo(
    () =>
      state.bookings.filter(
        (b) => b.checkInDate?.slice(0, 10) === tomorrow && b.status !== 'Cancelled'
      ),
    [state.bookings, tomorrow]
  );
  const departuresToday = useMemo(
    () => activeCheckins.filter((c) => c.checkOutDate?.slice(0, 10) === today),
    [activeCheckins, today]
  );
  const departuresTomorrow = useMemo(
    () => activeCheckins.filter((c) => c.checkOutDate?.slice(0, 10) === tomorrow),
    [activeCheckins, tomorrow]
  );
  const pendingCheckouts = useMemo(
    () => activeCheckins.filter((c) => c.checkOutDate && c.checkOutDate.slice(0, 10) <= today),
    [activeCheckins, today]
  );
  const deletedRecords = useMemo(
    () => state.bookings.filter((b) => b.status === 'Cancelled' || b.status === 'Deleted' || b.status === 'No-Show'),
    [state.bookings]
  );

  const tabs: SubTabItem[] = useMemo(
    () => [
      { id: 'reservations', label: 'Reservations', count: state.bookings.length },
      { id: 'checkin', label: 'Check-In / New' },
      { id: 'in-house', label: 'In-House Guests', count: activeCheckins.length },
      { id: 'arrivals-today', label: "Today's Arrivals", count: arrivalsToday.length },
      { id: 'arrivals-tomorrow', label: "Tomorrow's Arrivals", count: arrivalsTomorrow.length },
      { id: 'departures-today', label: "Today's Departures", count: departuresToday.length },
      { id: 'departures-tomorrow', label: "Tomorrow's Departures", count: departuresTomorrow.length },
      { id: 'pending-checkout', label: 'Pending Checkout', count: pendingCheckouts.length },
      { id: 'checkout-history', label: 'Checkout & Undo', count: checkedOutStays.length },
      { id: 'water-bottles', label: 'Water Bottles', count: state.waterBottles.length },
      { id: 'guest-services', label: 'Guest Services' },
      { id: 'travel-agents', label: 'Travel Agents', count: state.travelAgents.length },
      { id: 'deleted', label: 'Cancelled / Trash', count: deletedRecords.length },
    ],
    [
      state.bookings.length,
      activeCheckins.length,
      arrivalsToday.length,
      arrivalsTomorrow.length,
      departuresToday.length,
      departuresTomorrow.length,
      pendingCheckouts.length,
      checkedOutStays.length,
      state.waterBottles.length,
      state.travelAgents.length,
      deletedRecords.length,
    ]
  );

  const currentTab = tabs.some((t) => t.id === activeSubTab) ? activeSubTab : 'reservations';
  const q = search.trim().toLowerCase();

  const handleCancelBooking = (bookingId: string) => {
    Alert.alert('Cancel Booking', 'Mark this reservation as Cancelled?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Cancel Booking',
        style: 'destructive',
        onPress: async () => {
          try {
            await syncMutation.mutateAsync((raw) => ({
              bookings: (raw.bookings || []).map((b: any) =>
                b.id === bookingId ? { ...b, status: 'Cancelled' } : b
              ),
            }));
          } catch (err: any) {
            Alert.alert('Error', err?.message || 'Could not cancel booking.');
          }
        },
      },
    ]);
  };

  const handleUndoCheckout = (stay: GuestCheckIn) => {
    Alert.alert(
      'Undo Checkout',
      `Restore Room ${stay.roomNumber} (${stay.guestName}) back to In-House and issue Credit Note for the superseded invoice?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Undo Checkout',
          onPress: async () => {
            try {
              const res = await undoCheckoutMutation.mutateAsync({
                stayId: stay.id,
                checkinId: stay.id,
                bookingId: stay.bookingId,
              });
              Alert.alert(
                'Checkout Undone',
                `Stay restored to In-House. Credit Note: ${res?.creditNote?.invoiceNumber || 'Issued'}.`
              );
            } catch (err: any) {
              Alert.alert('Undo Failed', err?.message || 'Unable to undo checkout.');
            }
          },
        },
      ]
    );
  };

  const handleSaveExtendOrTariff = async () => {
    if (!extendStay) return;
    try {
      await syncMutation.mutateAsync((raw) => ({
        checkins: (raw.checkins || []).map((c: any) =>
          c.id === extendStay.id
            ? {
                ...c,
                checkOutDate: extendDate || c.checkOutDate,
                roomRate: safeNum(extendRate, c.roomRate),
              }
            : c
        ),
        bookings: (raw.bookings || []).map((b: any) =>
          b.id === extendStay.bookingId
            ? {
                ...b,
                checkOutDate: extendDate || b.checkOutDate,
              }
            : b
        ),
      }));
      setExtendStay(null);
      Alert.alert('Stay Updated', 'Checkout date and tariff updated.');
    } catch (err: any) {
      Alert.alert('Update Failed', err?.message || 'Could not update stay.');
    }
  };

  const handleRecordPayment = async () => {
    if (!payTarget || safeNum(payAmount) <= 0) {
      Alert.alert('Invalid Amount', 'Enter an amount greater than ₹0.');
      return;
    }
    try {
      await recordPaymentMutation.mutateAsync({
        bookingId: payTarget.bookingId,
        checkinId: payTarget.checkinId,
        amount: safeNum(payAmount),
        method: payMethod,
        date: today,
        reference: payRef.trim() || undefined,
      });
      setPayTarget(null);
      setPayAmount('');
      setPayRef('');
      Alert.alert('Payment Recorded', `₹${payAmount} recorded via ${payMethod}.`);
    } catch (err: any) {
      Alert.alert('Payment Failed', err?.message || 'Could not record payment.');
    }
  };

  const handleIssueWater = async () => {
    const stay = activeCheckins.find((c) => String(c.roomNumber) === waterRoom.trim());
    if (!waterRoom.trim()) {
      Alert.alert('Room Required', 'Select an occupied room number.');
      return;
    }
    const rate = safeNum(hotel?.waterBottleRate, 20);
    const paid = safeNum(waterPaidQty);
    const comp = safeNum(waterCompQty);
    const entry = {
      id: `WB-${Date.now()}`,
      hotelId,
      recordType: 'issue',
      roomNumber: waterRoom.trim(),
      guestName: stay?.guestName || 'Guest',
      bookingId: stay?.bookingId,
      checkInId: stay?.id,
      complimentaryQty: comp,
      chargeableQty: paid,
      totalBottles: comp + paid,
      ratePerBottle: rate,
      amount: paid * rate,
      chargeAmount: paid * rate,
      date: today,
    };
    try {
      await syncMutation.mutateAsync((raw) => ({
        waterBottles: [entry, ...(Array.isArray(raw.waterBottles) ? raw.waterBottles : [])],
      }));
      setWaterRoom('');
      setWaterPaidQty('0');
      Alert.alert('Water Issued', `${comp + paid} bottle(s) logged for Room ${entry.roomNumber}.`);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Unable to log water bottles.');
    }
  };

  const renderCheckinList = (list: GuestCheckIn[], emptyTitle: string, isHistory = false) => {
    const filtered = list.filter(
      (c) =>
        !q ||
        String(c.guestName || '').toLowerCase().includes(q) ||
        String(c.roomNumber || '').toLowerCase().includes(q) ||
        String(c.mobile || c.phone || '').toLowerCase().includes(q) ||
        String(c.grcNumber || '').toLowerCase().includes(q)
    );
    return (
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={colors.gold} />}
        ListEmptyComponent={<EmptyState title={emptyTitle} subtitle="Records update in real time." />}
        renderItem={({ item }) => (
          <RecordCard
            title={`Rm ${item.roomNumber} • ${item.guestName}`}
            subtitle={`${item.mobile || item.phone || '—'} • ${formatDateShort(item.checkInDate)} → ${formatDateShort(item.checkOutDate)}`}
            status={item.status || (isHistory ? 'Checked Out' : 'Checked In')}
            amount={formatCurrency(item.roomRate) + '/nt'}
            details={[
              { label: 'GRC No', value: item.grcNumber || '—' },
              { label: 'Meal Plan', value: item.mealPlan || 'EP' },
              { label: 'Advance Paid', value: formatCurrency(item.advancePaid || item.advanceAmount) },
              { label: 'GST / Type', value: item.isWithoutGst ? 'Non-GST' : 'GST Tax' },
            ]}
            actions={
              isHistory
                ? [
                    {
                      label: 'Undo Checkout',
                      variant: 'danger',
                      onPress: () => handleUndoCheckout(item),
                    },
                    {
                      label: 'Print GRC',
                      variant: 'outline',
                      onPress: () =>
                        printService.printHtml(buildGrcHtml(item, hotel), `GRC-${item.grcNumber || item.roomNumber}`),
                    },
                    {
                      label: 'Invoices',
                      variant: 'dark',
                      onPress: () => onNavigate('billing', 'all'),
                    },
                  ]
                : [
                    {
                      label: 'Checkout',
                      variant: 'primary',
                      onPress: () => setCheckoutStay(item),
                    },
                    {
                      label: 'Collect Pay',
                      variant: 'dark',
                      onPress: () =>
                        setPayTarget({
                          checkinId: item.id,
                          bookingId: item.bookingId,
                          guestName: item.guestName,
                        }),
                    },
                    {
                      label: 'Extend / Tariff',
                      variant: 'outline',
                      onPress: () => {
                        setExtendStay(item);
                        setExtendDate(item.checkOutDate?.slice(0, 10) || today);
                        setExtendRate(String(safeNum(item.roomRate)));
                      },
                    },
                    {
                      label: 'POS Food',
                      variant: 'outline',
                      onPress: () => onNavigate('pos', 'terminal', { roomNumber: item.roomNumber }),
                    },
                    {
                      label: 'GRC Print',
                      variant: 'outline',
                      onPress: () =>
                        printService.printHtml(buildGrcHtml(item, hotel), `GRC-${item.grcNumber || item.roomNumber}`),
                    },
                  ]
            }
          />
        )}
      />
    );
  };

  const renderBookingList = (list: typeof state.bookings, showTypeFilters = false) => {
    const filtered = list.filter((b) => {
      if (showTypeFilters && resFilter !== 'All') {
        if (resFilter === 'OTA') {
          const src = String(b.bookingSource || '').toLowerCase();
          if (!['makemytrip', 'goibibo', 'booking.com', 'agoda', 'ota', 'expedia'].some((k) => src.includes(k))) {
            return false;
          }
        } else if (resFilter === 'Walk-In') {
          if (!String(b.bookingSource || '').toLowerCase().includes('walk')) return false;
        } else if (String(b.bookingType || 'Individual') !== resFilter) {
          return false;
        }
      }
      if (!q) return true;
      return (
        String(b.guestName || '').toLowerCase().includes(q) ||
        String(b.mobile || '').toLowerCase().includes(q) ||
        String(b.roomNumber || '').toLowerCase().includes(q) ||
        String(b.bookingNo || b.id).toLowerCase().includes(q)
      );
    });

    return (
      <View style={{ flex: 1 }}>
        {showTypeFilters ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterStrip}
            contentContainerStyle={styles.filterStripContent}
          >
            {RESERVATION_FILTERS.map((f) => {
              const active = resFilter === f;
              return (
                <TouchableOpacity
                  key={f}
                  style={[styles.filterPill, active && styles.filterPillActive]}
                  onPress={() => setResFilter(f)}
                >
                  <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                    {f}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        ) : null}
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={colors.gold} />}
          ListEmptyComponent={
            <EmptyState
              title="No Reservations Found"
              subtitle="Create a new reservation or adjust your search filter."
              actionLabel="New Reservation"
              onAction={() => onSubTabChange('checkin')}
            />
          }
          renderItem={({ item }) => (
            <RecordCard
              title={`${item.guestName} • Rm ${item.roomNumber || 'TBA'}`}
              subtitle={`${item.mobile} • ${formatDateShort(item.checkInDate)} → ${formatDateShort(item.checkOutDate)} (${item.nights || 1}N)`}
              status={item.status}
              amount={formatCurrency(item.totalPayable || item.bookingAmount)}
              details={[
                { label: 'Type / Source', value: `${item.bookingType || 'Individual'} • ${item.bookingSource || 'Direct'}` },
                { label: 'Advance Paid', value: formatCurrency(item.advanceAmount || item.amountPaid) },
                { label: 'Booking Ref', value: item.bookingNo || item.id.slice(-8) },
                { label: 'Company', value: item.companyName || '—' },
              ]}
              actions={
                item.status !== 'Checked In' && item.status !== 'Checked Out' && item.status !== 'Cancelled'
                  ? [
                      {
                        label: 'Check In Now',
                        variant: 'primary',
                        onPress: () =>
                          onNavigate('front-desk', 'checkin', {
                            bookingId: item.id,
                            roomNumber: item.roomNumber,
                            guestName: item.guestName,
                            mobile: item.mobile,
                            email: item.email,
                            checkInDate: item.checkInDate,
                            checkOutDate: item.checkOutDate,
                            bookingType: item.bookingType as any,
                            mode: 'checkin',
                          }),
                      },
                      {
                        label: 'Add Advance',
                        variant: 'dark',
                        onPress: () =>
                          setPayTarget({ bookingId: item.id, guestName: item.guestName }),
                      },
                      {
                        label: 'Cancel',
                        variant: 'danger',
                        onPress: () => handleCancelBooking(item.id),
                      },
                    ]
                  : []
              }
            />
          )}
        />
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <ModuleTabs
        moduleTitle="Front Office"
        tabs={tabs}
        activeTabId={currentTab}
        onSelectTab={onSubTabChange}
      />

      {currentTab !== 'checkin' && currentTab !== 'water-bottles' && currentTab !== 'guest-services' && currentTab !== 'travel-agents' ? (
        <View style={styles.searchWrap}>
          <SearchBar
            value={search}
            onChangeText={setSearch}
            placeholder="Search guest name, room, mobile, GRC..."
          />
        </View>
      ) : null}

      {currentTab === 'reservations' && renderBookingList(state.bookings, true)}
      {currentTab === 'checkin' && (
        <CheckInFormTab
          hotelId={hotelId}
          hotel={hotel}
          state={state}
          prefill={prefill}
          onSuccess={(next) => onSubTabChange(next)}
        />
      )}
      {currentTab === 'in-house' && renderCheckinList(activeCheckins, 'No In-House Guests')}
      {currentTab === 'arrivals-today' && renderBookingList(arrivalsToday)}
      {currentTab === 'arrivals-tomorrow' && renderBookingList(arrivalsTomorrow)}
      {currentTab === 'departures-today' && renderCheckinList(departuresToday, 'No Departures Today')}
      {currentTab === 'departures-tomorrow' && renderCheckinList(departuresTomorrow, 'No Departures Tomorrow')}
      {currentTab === 'pending-checkout' && renderCheckinList(pendingCheckouts, 'No Pending Checkouts')}
      {currentTab === 'checkout-history' && renderCheckinList(checkedOutStays, 'No Completed Checkouts', true)}
      {currentTab === 'deleted' && renderBookingList(deletedRecords)}

      {/* Water Bottles Subtab */}
      {currentTab === 'water-bottles' ? (
        <ScrollView contentContainerStyle={styles.listContent}>
          <SectionCard title="Issue Water Bottles to Room">
            <ChipSelect
              label="Active Occupied Room"
              options={activeCheckins.map((c) => c.roomNumber)}
              value={waterRoom}
              onChange={setWaterRoom}
            />
            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <FormInput label="Complimentary Qty" value={waterCompQty} onChangeText={setWaterCompQty} keyboardType="number-pad" />
              </View>
              <View style={{ flex: 1 }}>
                <FormInput label={`Chargeable Qty (₹${hotel?.waterBottleRate || 20}/btl)`} value={waterPaidQty} onChangeText={setWaterPaidQty} keyboardType="number-pad" />
              </View>
            </View>
            <TouchableOpacity style={styles.primaryActionBtn} onPress={handleIssueWater}>
              <Droplets size={15} color={colors.espresso} />
              <Text style={styles.primaryActionText}>Log Water Bottle Issue</Text>
            </TouchableOpacity>
          </SectionCard>
          {state.waterBottles.map((w) => (
            <RecordCard
              key={w.id}
              title={`Rm ${w.roomNumber || '—'} • ${w.guestName || w.serviceName || 'Water'}`}
              subtitle={`${formatDateShort(w.date)} • Comp: ${w.complimentaryQty || 0} • Paid: ${w.chargeableQty || 0}`}
              amount={formatCurrency(w.chargeAmount || w.amount)}
              status={safeNum(w.chargeAmount || w.amount) > 0 ? 'Billed' : 'Complimentary'}
            />
          ))}
        </ScrollView>
      ) : null}

      {/* Guest Services Subtab */}
      {currentTab === 'guest-services' ? (
        <ScrollView contentContainerStyle={styles.listContent}>
          <SectionCard title="Create Hotel Guest Service">
            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <FormInput label="Service Name" value={svcName} onChangeText={setSvcName} placeholder="Airport Pickup, Spa..." />
              </View>
              <View style={{ flex: 1 }}>
                <FormInput label="Rate (₹)" value={svcAmount} onChangeText={setSvcAmount} keyboardType="numeric" />
              </View>
            </View>
            <TouchableOpacity
              style={styles.primaryActionBtn}
              onPress={async () => {
                if (!svcName.trim()) return;
                try {
                  await guestServiceMutation.mutateAsync({
                    mode: 'create',
                    body: { serviceName: svcName.trim(), amount: safeNum(svcAmount) },
                  });
                  setSvcName('');
                  setSvcAmount('');
                  guestServicesQ.refetch();
                  Alert.alert('Service Saved', 'Guest service added to catalog.');
                } catch (err: any) {
                  Alert.alert('Error', err?.message || 'Could not create service.');
                }
              }}
            >
              <Plus size={15} color={colors.espresso} />
              <Text style={styles.primaryActionText}>Add Service</Text>
            </TouchableOpacity>
          </SectionCard>
          {(guestServicesQ.data?.services || []).map((svc: any) => (
            <RecordCard
              key={svc.id}
              title={svc.serviceName || svc.name}
              subtitle="Assignable to occupied rooms"
              amount={formatCurrency(svc.amount || svc.configuredAmount)}
              actions={activeCheckins.slice(0, 3).map((stay) => ({
                label: `Post Rm ${stay.roomNumber}`,
                variant: 'outline' as const,
                onPress: async () => {
                  try {
                    await guestServiceMutation.mutateAsync({
                      mode: 'allocate',
                      body: { roomNumber: stay.roomNumber, serviceId: svc.id, isChargeable: true },
                    });
                    Alert.alert('Allocated', `${svc.serviceName} posted to Room ${stay.roomNumber}.`);
                  } catch (err: any) {
                    Alert.alert('Error', err?.message || 'Could not allocate service.');
                  }
                },
              }))}
            />
          ))}
        </ScrollView>
      ) : null}

      {/* Travel Agents Subtab */}
      {currentTab === 'travel-agents' ? (
        <ScrollView contentContainerStyle={styles.listContent}>
          <SectionCard title="Add Travel Agent / Corporate Partner">
            <FormInput label="Agency / Agent Name" value={agentName} onChangeText={setAgentName} placeholder="e.g. Royal Travels" />
            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <FormInput label="Phone" value={agentPhone} onChangeText={setAgentPhone} keyboardType="phone-pad" />
              </View>
              <View style={{ flex: 1 }}>
                <FormInput label="Commission %" value={agentComm} onChangeText={setAgentComm} keyboardType="numeric" />
              </View>
            </View>
            <TouchableOpacity
              style={styles.primaryActionBtn}
              onPress={async () => {
                if (!agentName.trim()) return;
                await syncMutation.mutateAsync((raw) => ({
                  travelAgents: [
                    {
                      id: `TA-${Date.now()}`,
                      hotelId,
                      name: agentName.trim(),
                      agencyName: agentName.trim(),
                      phone: agentPhone.trim(),
                      commissionRate: safeNum(agentComm, 10),
                    },
                    ...(Array.isArray(raw.travelAgents) ? raw.travelAgents : []),
                  ],
                }));
                setAgentName('');
                setAgentPhone('');
                Alert.alert('Saved', 'Travel agent added.');
              }}
            >
              <Plus size={15} color={colors.espresso} />
              <Text style={styles.primaryActionText}>Save Travel Agent</Text>
            </TouchableOpacity>
          </SectionCard>
          {state.travelAgents.map((ta) => (
            <RecordCard
              key={ta.id}
              title={ta.agencyName || ta.name}
              subtitle={ta.phone || 'No phone'}
              amount={`${ta.commissionRate || 0}% Comm`}
              status="Active"
            />
          ))}
        </ScrollView>
      ) : null}

      {/* Checkout Finalize Modal */}
      <CheckoutModal
        visible={Boolean(checkoutStay)}
        hotelId={hotelId}
        hotel={hotel}
        stay={checkoutStay}
        onClose={() => setCheckoutStay(null)}
        onCompleted={() => onRefresh()}
      />

      {/* Extend Stay / Tariff Edit Modal */}
      <Modal visible={Boolean(extendStay)} transparent animationType="slide" onRequestClose={() => setExtendStay(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Extend Stay / Edit Tariff • Rm {extendStay?.roomNumber}</Text>
              <TouchableOpacity onPress={() => setExtendStay(null)}>
                <X size={20} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <FormInput label="New Check-Out Date (YYYY-MM-DD)" value={extendDate} onChangeText={setExtendDate} />
            <FormInput label="Room Tariff / Night (₹)" value={extendRate} onChangeText={setExtendRate} keyboardType="numeric" />
            <TouchableOpacity style={styles.primaryActionBtn} onPress={handleSaveExtendOrTariff}>
              <Text style={styles.primaryActionText}>Save Stay Changes</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Collect Payment Modal */}
      <Modal visible={Boolean(payTarget)} transparent animationType="slide" onRequestClose={() => setPayTarget(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Collect Payment • {payTarget?.guestName}</Text>
              <TouchableOpacity onPress={() => setPayTarget(null)}>
                <X size={20} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <FormInput label="Amount (₹)" required value={payAmount} onChangeText={setPayAmount} keyboardType="numeric" />
            <ChipSelect
              label="Payment Mode"
              options={['Cash', 'UPI', 'Card', 'Bank Transfer', 'OTA Prepaid']}
              value={payMethod}
              onChange={setPayMethod}
            />
            <FormInput label="UTR / Reference" value={payRef} onChangeText={setPayRef} placeholder="Optional" />
            <TouchableOpacity style={styles.primaryActionBtn} onPress={handleRecordPayment}>
              <IndianRupee size={15} color={colors.espresso} />
              <Text style={styles.primaryActionText}>Record Authoritative Payment</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  searchWrap: { paddingHorizontal: 14, paddingTop: 10 },
  filterStrip: { maxHeight: 46 },
  filterStripContent: { paddingHorizontal: 14, gap: 6, alignItems: 'center' },
  filterPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterPillActive: { backgroundColor: colors.espresso, borderColor: colors.espresso },
  filterPillText: { fontSize: 11.5, fontWeight: '700', color: colors.textSecondary },
  filterPillTextActive: { color: colors.gold },
  listContent: { padding: 14, paddingBottom: 32 },
  twoCol: { flexDirection: 'row', gap: 10 },
  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.gold,
    marginTop: 4,
  },
  primaryActionText: { fontSize: 13.5, fontWeight: '800', color: colors.espresso },
  modalBackdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: 18,
    paddingBottom: 30,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: { fontSize: 15.5, fontWeight: '800', color: colors.textPrimary, flex: 1 },
});

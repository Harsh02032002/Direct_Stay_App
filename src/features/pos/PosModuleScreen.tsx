import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
  Modal,
  Alert,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import {
  Plus,
  Minus,
  ShoppingBag,
  UtensilsCrossed,
  ChefHat,
  Printer,
  Share2,
  X,
  CheckCircle2,
} from 'lucide-react-native';
import { colors, radius, shadows } from '../../theme/theme';
import { HotelProfile, PmsStateSnapshot, PosItem, PosOrder } from '../../types/pms';
import { RoutePrefill } from '../../types/navigation';
import { ModuleTabs, SubTabItem } from '../../shared/components/ModuleTabs';
import { SearchBar } from '../../shared/components/SearchBar';
import { RecordCard } from '../../shared/components/RecordCard';
import { EmptyState, KpiRail, SectionCard } from '../../shared/components/StateViews';
import { FormInput, ChipSelect } from '../../shared/components/FormInput';
import { formatCurrency, formatDateShort, getTodayIso, safeNum } from '../../shared/utils/formatters';
import {
  usePosOrderMutation,
  usePosSettleMutation,
  usePosTableSettleMutation,
  useSyncPatchMutation,
} from '../../data/mutations/usePmsMutations';
import { printService } from '../../services/print.service';
import { apiClientConfig } from '../../data/apiClient';

interface PosModuleScreenProps {
  hotelId: string;
  hotel: HotelProfile | null;
  state: PmsStateSnapshot;
  activeSubTab: string;
  prefill?: RoutePrefill;
  isRefreshing: boolean;
  onRefresh: () => void;
  onSubTabChange: (tab: string) => void;
}

interface CartEntry {
  key: string;
  itemId: string;
  name: string;
  variantName?: string;
  price: number;
  quantity: number;
}

export function PosModuleScreen({
  hotelId,
  hotel,
  state,
  activeSubTab,
  prefill,
  isRefreshing,
  onRefresh,
  onSubTabChange,
}: PosModuleScreenProps) {
  const today = getTodayIso();
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('All');
  const [orderType, setOrderType] = useState<'Dine-In' | 'Room Service' | 'Takeaway'>(
    prefill?.roomNumber ? 'Room Service' : 'Dine-In'
  );
  const [selectedRoomNo, setSelectedRoomNo] = useState(prefill?.roomNumber || '');
  const [selectedTableNo, setSelectedTableNo] = useState('T1');
  const [guestName, setGuestName] = useState('');
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [discountVal, setDiscountVal] = useState('0');
  const [applyGst, setApplyGst] = useState(hotel?.isGstEnabled !== false);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [cartModalOpen, setCartModalOpen] = useState(false);
  const [variantItem, setVariantItem] = useState<PosItem | null>(null);
  const [settleOrder, setSettleOrder] = useState<PosOrder | null>(null);
  const [settleMode, setSettleMode] = useState('Cash');

  // Menu master quick add
  const [newItemName, setNewItemName] = useState('');
  const [newItemCat, setNewItemCat] = useState('Main Course');
  const [newItemPrice, setNewItemPrice] = useState('');

  // Advance food booking form
  const [advGuest, setAdvGuest] = useState('');
  const [advDate, setAdvDate] = useState(today);
  const [advSummary, setAdvSummary] = useState('');
  const [advAmount, setAdvAmount] = useState('');

  const posOrderMutation = usePosOrderMutation(hotelId);
  const posSettleMutation = usePosSettleMutation(hotelId);
  const posTableSettleMutation = usePosTableSettleMutation(hotelId);
  const syncMutation = useSyncPatchMutation(hotelId);

  const activeCheckins = useMemo(
    () => state.checkins.filter((c) => c.status !== 'Checked Out' && c.status !== 'Cancelled'),
    [state.checkins]
  );

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    state.posItems.forEach((it) => {
      if (it.category) set.add(it.category);
    });
    return Array.from(set);
  }, [state.posItems]);

  const currentOrders = useMemo(
    () =>
      state.posOrders.filter(
        (o) => o.status !== 'Completed' && o.status !== 'Paid' && o.status !== 'Cancelled'
      ),
    [state.posOrders]
  );

  const kdsOrders = useMemo(
    () =>
      state.posOrders.filter(
        (o) => o.status !== 'Cancelled' && o.kotStatus !== 'Served' && o.status !== 'Completed'
      ),
    [state.posOrders]
  );

  const tabs: SubTabItem[] = useMemo(
    () => [
      { id: 'terminal', label: 'POS Terminal' },
      { id: 'tables', label: 'Tables', count: state.posTables?.length || 6 },
      { id: 'current-orders', label: 'Current Orders', count: currentOrders.length },
      { id: 'kds', label: 'KDS / KOT', count: kdsOrders.length },
      { id: 'history', label: 'Order History', count: state.posOrders.length },
      { id: 'advance-food', label: 'Advance Food', count: state.posAdvanceBookings.length },
      { id: 'menu', label: 'Menu Master', count: state.posItems.length },
      { id: 'qr-sales', label: 'Digital QR & Sales' },
    ],
    [
      state.posTables?.length,
      currentOrders.length,
      kdsOrders.length,
      state.posOrders.length,
      state.posAdvanceBookings.length,
      state.posItems.length,
    ]
  );

  const currentTab = tabs.some((t) => t.id === activeSubTab) ? activeSubTab : 'terminal';

  const filteredMenu = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.posItems.filter((item) => {
      if (item.available === false) return false;
      if (selectedCat !== 'All' && item.category !== selectedCat) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        String(item.category || '').toLowerCase().includes(q)
      );
    });
  }, [state.posItems, selectedCat, search]);

  const addToCart = (item: PosItem, variant?: { name: string; price: number }) => {
    const key = variant ? `${item.id}::${variant.name}` : item.id;
    const price = variant ? variant.price : item.price;
    setCart((prev) => {
      const existing = prev.find((c) => c.key === key);
      if (existing) {
        return prev.map((c) => (c.key === key ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [
        ...prev,
        {
          key,
          itemId: item.id,
          name: item.name,
          variantName: variant?.name,
          price,
          quantity: 1,
        },
      ];
    });
  };

  const updateCartQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.key === key ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const cartSubtotal = cart.reduce((s, c) => s + c.price * c.quantity, 0);
  const cartDiscount = Math.min(cartSubtotal, safeNum(discountVal));
  const taxable = Math.max(0, cartSubtotal - cartDiscount);
  const gstPct = applyGst ? safeNum(hotel?.foodGstRate, 5) : 0;
  const estGst = Math.round((taxable * gstPct) / 100);
  const estGrandTotal = taxable + estGst;
  const totalQty = cart.reduce((s, c) => s + c.quantity, 0);

  const handlePlaceOrder = async (mode: 'post_room' | 'settle_now' | 'kot_open') => {
    if (cart.length === 0) {
      Alert.alert('Empty Cart', 'Add at least one menu item.');
      return;
    }
    const targetStay =
      orderType === 'Room Service'
        ? activeCheckins.find((c) => String(c.roomNumber) === String(selectedRoomNo))
        : null;

    if (orderType === 'Room Service' && !selectedRoomNo) {
      Alert.alert('Select Room', 'Select an occupied room for Room Service order.');
      return;
    }

    const postToRoomBill = mode === 'post_room' || orderType === 'Room Service';
    const orderPayload: any = {
      orderType,
      roomNumber: orderType === 'Room Service' ? selectedRoomNo : undefined,
      tableNo: orderType === 'Dine-In' ? selectedTableNo : undefined,
      bookingId: targetStay?.bookingId,
      checkInId: targetStay?.id,
      guestName: targetStay?.guestName || guestName.trim() || (orderType === 'Dine-In' ? `Table ${selectedTableNo}` : 'Walk-In Guest'),
      items: cart.map((c) => ({
        itemId: c.itemId,
        name: c.variantName ? `${c.name} (${c.variantName})` : c.name,
        variantName: c.variantName,
        quantity: c.quantity,
        price: c.price,
      })),
      discount: cartDiscount,
      orderDiscountValue: cartDiscount,
      isWithoutGst: !applyGst,
      gstRate: gstPct,
      postToRoomBill,
      paymentMethod: mode === 'settle_now' ? paymentMethod : postToRoomBill ? 'Room Bill' : 'Pending',
      payments:
        mode === 'settle_now'
          ? [{ amount: estGrandTotal, method: paymentMethod, date: today }]
          : [],
      status: mode === 'settle_now' ? 'Paid' : postToRoomBill ? 'Posted to Room' : 'Active',
      kotStatus: 'Pending',
      date: today,
    };

    try {
      const res = await posOrderMutation.mutateAsync({
        order: orderPayload,
        applyGst,
        postToBookingId: targetStay?.bookingId,
      });
      setCart([]);
      setDiscountVal('0');
      setCartModalOpen(false);
      Alert.alert(
        'POS Order Placed',
        `Order ${res?.order?.orderNumber || res?.order?.id?.slice(-6) || ''} created (${formatCurrency(res?.order?.grandTotal || estGrandTotal)}).${postToRoomBill ? ` Attached to Room ${selectedRoomNo} folio.` : ''}`
      );
    } catch (err: any) {
      Alert.alert('Order Failed', err?.message || 'Unable to place POS order.');
    }
  };

  const printKotSlip = (order: PosOrder) => {
    const html = `<html><body style="font-family:monospace;padding:12px;font-size:13px;">
      <h2 style="text-align:center;margin:0;">${hotel?.name || 'DirectStay Kitchen'}</h2>
      <div style="text-align:center;">KOT / ORDER SLIP</div><hr/>
      <div><b>Order:</b> ${order.orderNumber || order.id}</div>
      <div><b>Type:</b> ${order.orderType || 'Dine-In'} ${order.roomNumber ? `• Rm ${order.roomNumber}` : order.tableNo ? `• Table ${order.tableNo}` : ''}</div>
      <div><b>Guest:</b> ${order.guestName || 'Guest'}</div><hr/>
      ${(order.items || []).map((i) => `<div style="display:flex;justify-content:space-between;"><span>${i.quantity} x ${i.name}</span><span>${formatCurrency(i.price * i.quantity)}</span></div>`).join('')}
      <hr/><div style="display:flex;justify-content:space-between;font-weight:bold;"><span>TOTAL</span><span>${formatCurrency(order.grandTotal || order.totalAmount)}</span></div>
    </body></html>`;
    printService.printHtml(html, `KOT-${order.orderNumber || order.id}`);
  };

  const advanceKotStatus = async (order: PosOrder, nextKot: string, nextStatus?: string) => {
    try {
      await syncMutation.mutateAsync((raw) => ({
        posOrders: (raw.posOrders || []).map((o: any) =>
          o.id === order.id ? { ...o, kotStatus: nextKot, ...(nextStatus ? { status: nextStatus } : {}) } : o
        ),
      }));
    } catch (err: any) {
      Alert.alert('Update Failed', err?.message || 'Could not update KOT status.');
    }
  };

  const tablesList = useMemo(() => {
    if (state.posTables && state.posTables.length > 0) return state.posTables;
    return ['T1', 'T2', 'T3', 'T4', 'T5', 'T6'].map((t) => ({ id: t, name: `Table ${t}`, capacity: 4, status: 'Available' }));
  }, [state.posTables]);

  const fbRevenueToday = useMemo(
    () =>
      state.posOrders
        .filter((o) => o.status !== 'Cancelled' && (o.date || o.createdAt || '').slice(0, 10) === today)
        .reduce((s, o) => s + safeNum(o.grandTotal || o.totalAmount), 0),
    [state.posOrders, today]
  );

  return (
    <View style={styles.container}>
      <ModuleTabs
        moduleTitle="Point of Sale (POS)"
        tabs={tabs}
        activeTabId={currentTab}
        onSelectTab={onSubTabChange}
      />

      {/* 1. POS TERMINAL */}
      {currentTab === 'terminal' ? (
        <View style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.terminalContent}>
            {/* Order Type Toggle */}
            <View style={styles.typeRow}>
              {(['Dine-In', 'Room Service', 'Takeaway'] as const).map((t) => {
                const active = orderType === t;
                return (
                  <TouchableOpacity
                    key={t}
                    style={[styles.typePill, active && styles.typePillActive]}
                    onPress={() => setOrderType(t)}
                  >
                    <Text style={[styles.typePillTxt, active && styles.typePillTxtActive]}>{t}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Target Room or Table Selector */}
            {orderType === 'Room Service' ? (
              <ChipSelect
                label="Attach to Occupied Room (Folio)"
                options={activeCheckins.map((c) => c.roomNumber)}
                value={selectedRoomNo}
                onChange={setSelectedRoomNo}
              />
            ) : orderType === 'Dine-In' ? (
              <ChipSelect
                label="Select Table"
                options={tablesList.map((t) => t.id)}
                value={selectedTableNo}
                onChange={setSelectedTableNo}
              />
            ) : null}

            <SearchBar value={search} onChangeText={setSearch} placeholder="Search food menu items..." />

            {/* Category Scroll Strip */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catRow}>
              {categories.map((c) => {
                const active = selectedCat === c;
                return (
                  <TouchableOpacity
                    key={c}
                    style={[styles.catChip, active && styles.catChipActive]}
                    onPress={() => setSelectedCat(c)}
                  >
                    <Text style={[styles.catTxt, active && styles.catTxtActive]}>{c}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Menu Item Grid */}
            {filteredMenu.length === 0 ? (
              <EmptyState title="No Menu Items Found" subtitle="Add menu items under Menu Master tab." />
            ) : (
              <View style={styles.menuGrid}>
                {filteredMenu.map((item) => {
                  const qtyInCart = cart
                    .filter((c) => c.itemId === item.id)
                    .reduce((s, c) => s + c.quantity, 0);
                  const hasVariants = Array.isArray(item.variants) && item.variants.length > 0;
                  return (
                    <View key={item.id} style={styles.menuCard}>
                      <View style={styles.menuTopRow}>
                        <View
                          style={[
                            styles.vegDot,
                            { borderColor: item.isVeg === false ? colors.danger : colors.success },
                          ]}
                        >
                          <View
                            style={[
                              styles.vegInner,
                              { backgroundColor: item.isVeg === false ? colors.danger : colors.success },
                            ]}
                          />
                        </View>
                        <Text style={styles.menuCat} numberOfLines={1}>
                          {item.category}
                        </Text>
                      </View>
                      <Text style={styles.menuName} numberOfLines={2}>
                        {item.name}
                      </Text>
                      <View style={styles.menuBottom}>
                        <Text style={styles.menuPrice}>{formatCurrency(item.price)}</Text>
                        {qtyInCart > 0 && !hasVariants ? (
                          <View style={styles.qtyControl}>
                            <TouchableOpacity onPress={() => updateCartQty(item.id, -1)} style={styles.qtyBtn}>
                              <Minus size={13} color={colors.espresso} />
                            </TouchableOpacity>
                            <Text style={styles.qtyText}>{qtyInCart}</Text>
                            <TouchableOpacity onPress={() => updateCartQty(item.id, 1)} style={styles.qtyBtn}>
                              <Plus size={13} color={colors.espresso} />
                            </TouchableOpacity>
                          </View>
                        ) : (
                          <TouchableOpacity
                            style={styles.addBtn}
                            onPress={() => (hasVariants ? setVariantItem(item) : addToCart(item))}
                          >
                            <Plus size={13} color={colors.espresso} />
                            <Text style={styles.addBtnTxt}>{hasVariants ? 'Options' : 'Add'}</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </ScrollView>

          {/* Sticky Cart Bar */}
          {cart.length > 0 ? (
            <TouchableOpacity style={styles.stickyCart} onPress={() => setCartModalOpen(true)}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={styles.cartBadge}>
                  <ShoppingBag size={15} color={colors.espresso} />
                  <Text style={styles.cartBadgeTxt}>{totalQty}</Text>
                </View>
                <View>
                  <Text style={styles.cartTotalTxt}>{formatCurrency(estGrandTotal)}</Text>
                  <Text style={styles.cartSubTxt}>
                    {orderType} {orderType === 'Room Service' && selectedRoomNo ? `• Rm ${selectedRoomNo}` : ''}
                  </Text>
                </View>
              </View>
              <Text style={styles.cartCtaTxt}>Review & Place →</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      {/* 2. TABLES MANAGEMENT */}
      {currentTab === 'tables' ? (
        <ScrollView contentContainerStyle={styles.listContent}>
          <View style={styles.tableGrid}>
            {tablesList.map((tbl) => {
              const openOrders = currentOrders.filter((o) => o.tableNo === tbl.id);
              const openAmt = openOrders.reduce((s, o) => s + safeNum(o.grandTotal || o.totalAmount), 0);
              const occupied = openOrders.length > 0;
              return (
                <TouchableOpacity
                  key={tbl.id}
                  style={[styles.tableCard, occupied && styles.tableCardOcc]}
                  onPress={() => {
                    if (occupied) {
                      Alert.alert(
                        `Settle ${tbl.name}`,
                        `${openOrders.length} open order(s) totaling ${formatCurrency(openAmt)}. Settle via Cash?`,
                        [
                          { text: 'Cancel', style: 'cancel' },
                          {
                            text: 'Settle Cash',
                            onPress: () =>
                              posTableSettleMutation.mutate({
                                tableId: tbl.id,
                                orderIds: openOrders.map((o) => o.id),
                                payments: [{ amount: openAmt, method: 'Cash', date: today }],
                              }),
                          },
                          {
                            text: 'Settle UPI',
                            onPress: () =>
                              posTableSettleMutation.mutate({
                                tableId: tbl.id,
                                orderIds: openOrders.map((o) => o.id),
                                payments: [{ amount: openAmt, method: 'UPI', date: today }],
                              }),
                          },
                        ]
                      );
                    } else {
                      setOrderType('Dine-In');
                      setSelectedTableNo(tbl.id);
                      onSubTabChange('terminal');
                    }
                  }}
                >
                  <UtensilsCrossed size={18} color={occupied ? colors.danger : colors.success} />
                  <Text style={styles.tableName}>{tbl.name}</Text>
                  <Text style={styles.tableMeta}>
                    {occupied ? `${openOrders.length} active • ${formatCurrency(openAmt)}` : 'Available • Tap to order'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
      ) : null}

      {/* 3. CURRENT ORDERS & 5. HISTORY */}
      {(currentTab === 'current-orders' || currentTab === 'history') ? (
        <FlatList
          data={currentTab === 'current-orders' ? currentOrders : state.posOrders}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={colors.gold} />}
          ListEmptyComponent={<EmptyState title="No POS Orders" subtitle="Orders created in POS Terminal appear immediately." />}
          renderItem={({ item }) => (
            <RecordCard
              title={`${item.orderNumber || item.id.slice(-6)} • ${item.guestName || item.orderType}`}
              subtitle={`${item.orderType || 'Dine-In'}${item.roomNumber ? ` • Rm ${item.roomNumber}` : item.tableNo ? ` • ${item.tableNo}` : ''} • ${formatDateShort(item.date || item.createdAt)}`}
              status={item.status || 'Active'}
              amount={formatCurrency(item.grandTotal || item.totalAmount)}
              details={(item.items || []).map((it) => ({
                label: `${it.quantity}× ${it.name}`,
                value: formatCurrency(it.price * it.quantity),
              }))}
              actions={[
                ...(item.status !== 'Paid' && item.status !== 'Completed' && item.status !== 'Cancelled'
                  ? [
                      {
                        label: 'Settle Bill',
                        variant: 'primary' as const,
                        onPress: () => setSettleOrder(item),
                      },
                      {
                        label: 'Cancel',
                        variant: 'danger' as const,
                        onPress: () => advanceKotStatus(item, 'Cancelled', 'Cancelled'),
                      },
                    ]
                  : []),
                {
                  label: 'Print KOT',
                  variant: 'outline' as const,
                  onPress: () => printKotSlip(item),
                },
              ]}
            />
          )}
        />
      ) : null}

      {/* 4. KDS / KOT */}
      {currentTab === 'kds' ? (
        <FlatList
          data={kdsOrders}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={<EmptyState title="Kitchen Clear" subtitle="No active KOT tickets pending." />}
          renderItem={({ item }) => (
            <RecordCard
              title={`KOT • ${item.roomNumber ? `Rm ${item.roomNumber}` : item.tableNo || 'Takeaway'}`}
              subtitle={`${item.guestName || 'Guest'} • ${(item.items || []).length} item(s)`}
              status={item.kotStatus || 'Pending'}
              details={(item.items || []).map((i) => ({ label: i.name, value: `×${i.quantity}` }))}
              actions={[
                { label: 'Preparing', variant: 'outline', onPress: () => advanceKotStatus(item, 'Preparing') },
                { label: 'Ready', variant: 'primary', onPress: () => advanceKotStatus(item, 'Ready') },
                { label: 'Served', variant: 'dark', onPress: () => advanceKotStatus(item, 'Served') },
              ]}
            />
          )}
        />
      ) : null}

      {/* 6. ADVANCE FOOD BOOKING */}
      {currentTab === 'advance-food' ? (
        <ScrollView contentContainerStyle={styles.listContent}>
          <SectionCard title="New Advance Food / Banquet Pre-Order">
            <FormInput label="Guest / Event Name" value={advGuest} onChangeText={setAdvGuest} />
            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <FormInput label="Event Date" value={advDate} onChangeText={setAdvDate} placeholder="YYYY-MM-DD" />
              </View>
              <View style={{ flex: 1 }}>
                <FormInput label="Est. Amount (₹)" value={advAmount} onChangeText={setAdvAmount} keyboardType="numeric" />
              </View>
            </View>
            <FormInput label="Menu Summary / Notes" value={advSummary} onChangeText={setAdvSummary} multiline />
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={async () => {
                if (!advGuest.trim()) return;
                await syncMutation.mutateAsync((raw) => ({
                  posAdvanceBookings: [
                    {
                      id: `AFB-${Date.now()}`,
                      hotelId,
                      guestName: advGuest.trim(),
                      eventDate: advDate,
                      summary: advSummary.trim(),
                      amount: safeNum(advAmount),
                      status: 'Confirmed',
                    },
                    ...(Array.isArray(raw.posAdvanceBookings) ? raw.posAdvanceBookings : []),
                  ],
                }));
                setAdvGuest('');
                setAdvSummary('');
                setAdvAmount('');
                Alert.alert('Saved', 'Advance food booking recorded.');
              }}
            >
              <Text style={styles.primaryBtnTxt}>Save Advance Food Booking</Text>
            </TouchableOpacity>
          </SectionCard>
          {state.posAdvanceBookings.map((b: any) => (
            <RecordCard
              key={b.id}
              title={b.guestName || b.title || 'Advance Food'}
              subtitle={`${formatDateShort(b.eventDate || b.date)} • ${b.summary || ''}`}
              amount={formatCurrency(b.amount || b.totalAmount)}
              status={b.status || 'Confirmed'}
            />
          ))}
        </ScrollView>
      ) : null}

      {/* 7. MENU MASTER */}
      {currentTab === 'menu' ? (
        <ScrollView contentContainerStyle={styles.listContent}>
          <SectionCard title="Add Menu Item">
            <FormInput label="Item Name" value={newItemName} onChangeText={setNewItemName} placeholder="e.g. Paneer Butter Masala" />
            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <FormInput label="Category" value={newItemCat} onChangeText={setNewItemCat} />
              </View>
              <View style={{ flex: 1 }}>
                <FormInput label="Price (₹)" value={newItemPrice} onChangeText={setNewItemPrice} keyboardType="numeric" />
              </View>
            </View>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={async () => {
                if (!newItemName.trim() || safeNum(newItemPrice) <= 0) return;
                await syncMutation.mutateAsync((raw) => ({
                  posItems: [
                    {
                      id: `MENU-${Date.now()}`,
                      hotelId,
                      name: newItemName.trim(),
                      category: newItemCat.trim() || 'Main Course',
                      price: safeNum(newItemPrice),
                      isVeg: true,
                      available: true,
                    },
                    ...(Array.isArray(raw.posItems) ? raw.posItems : []),
                  ],
                }));
                setNewItemName('');
                setNewItemPrice('');
                Alert.alert('Menu Added', 'Item is now live in POS Terminal & Digital Menu.');
              }}
            >
              <Text style={styles.primaryBtnTxt}>Add to Menu</Text>
            </TouchableOpacity>
          </SectionCard>
          {state.posItems.map((it) => (
            <RecordCard
              key={it.id}
              title={it.name}
              subtitle={it.category}
              amount={formatCurrency(it.price)}
              status={it.available === false ? 'Out of Stock' : 'Active'}
              actions={[
                {
                  label: it.available === false ? 'Mark Available' : 'Mark Out of Stock',
                  variant: 'outline' as const,
                  onPress: () =>
                    syncMutation.mutate((raw) => ({
                      posItems: (raw.posItems || []).map((p: any) =>
                        p.id === it.id ? { ...p, available: p.available === false } : p
                      ),
                    })),
                },
              ]}
            />
          ))}
        </ScrollView>
      ) : null}

      {/* 8. DIGITAL QR & F&B SALES */}
      {currentTab === 'qr-sales' ? (
        <ScrollView contentContainerStyle={styles.listContent}>
          <KpiRail
            items={[
              { label: "Today's F&B Sales", value: formatCurrency(fbRevenueToday), tone: 'success' },
              { label: 'Total Orders', value: String(state.posOrders.length), tone: 'info' },
              { label: 'Menu Items', value: String(state.posItems.length), tone: 'gold' },
            ]}
          />
          <SectionCard title="Digital In-Room QR Menu Link">
            <Text style={styles.qrUrl}>
              {`${apiClientConfig.getBaseUrl()}/digital-menu?hotelId=${hotelId}`}
            </Text>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() =>
                printService.shareText(
                  `Order room service directly from ${hotel?.name || 'our kitchen'}: ${apiClientConfig.getBaseUrl()}/digital-menu?hotelId=${hotelId}`,
                  'Digital Menu QR'
                )
              }
            >
              <Share2 size={15} color={colors.espresso} />
              <Text style={styles.primaryBtnTxt}>Share Digital Menu Link</Text>
            </TouchableOpacity>
          </SectionCard>
        </ScrollView>
      ) : null}

      {/* Variant Picker Modal */}
      <Modal visible={Boolean(variantItem)} transparent animationType="fade" onRequestClose={() => setVariantItem(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>{variantItem?.name} — Choose Variant</Text>
              <TouchableOpacity onPress={() => setVariantItem(null)}>
                <X size={20} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            {(variantItem?.variants || []).map((v, idx) => (
              <TouchableOpacity
                key={idx}
                style={styles.variantRow}
                onPress={() => {
                  if (variantItem) addToCart(variantItem, v);
                  setVariantItem(null);
                }}
              >
                <Text style={styles.variantName}>{v.name}</Text>
                <Text style={styles.variantPrice}>{formatCurrency(v.price)}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>

      {/* Cart Checkout Modal */}
      <Modal visible={cartModalOpen} transparent animationType="slide" onRequestClose={() => setCartModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { maxHeight: '88%' }]}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Order Cart ({totalQty} items)</Text>
              <TouchableOpacity onPress={() => setCartModalOpen(false)}>
                <X size={20} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <ScrollView>
              {cart.map((c) => (
                <View key={c.key} style={styles.cartRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cartItemName}>
                      {c.name} {c.variantName ? `(${c.variantName})` : ''}
                    </Text>
                    <Text style={styles.cartItemPrice}>{formatCurrency(c.price)} each</Text>
                  </View>
                  <View style={styles.qtyControl}>
                    <TouchableOpacity onPress={() => updateCartQty(c.key, -1)} style={styles.qtyBtn}>
                      <Minus size={13} color={colors.espresso} />
                    </TouchableOpacity>
                    <Text style={styles.qtyText}>{c.quantity}</Text>
                    <TouchableOpacity onPress={() => updateCartQty(c.key, 1)} style={styles.qtyBtn}>
                      <Plus size={13} color={colors.espresso} />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}

              <FormInput label="Guest Name (Optional)" value={guestName} onChangeText={setGuestName} />
              <FormInput label="Discount (₹)" value={discountVal} onChangeText={setDiscountVal} keyboardType="numeric" />
              <ChipSelect
                label="Payment Mode (if Settling Now)"
                options={['Cash', 'UPI', 'Card', 'Bank Transfer']}
                value={paymentMethod}
                onChange={setPaymentMethod}
              />

              <View style={styles.summaryBox}>
                <View style={styles.sumRow}>
                  <Text style={styles.sumK}>Subtotal</Text>
                  <Text style={styles.sumV}>{formatCurrency(cartSubtotal)}</Text>
                </View>
                <View style={styles.sumRow}>
                  <Text style={styles.sumK}>GST ({gstPct}%)</Text>
                  <Text style={styles.sumV}>{formatCurrency(estGst)}</Text>
                </View>
                <View style={[styles.sumRow, { marginTop: 4, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 6 }]}>
                  <Text style={styles.sumTotalK}>Estimated Total</Text>
                  <Text style={styles.sumTotalV}>{formatCurrency(estGrandTotal)}</Text>
                </View>
              </View>

              <View style={{ gap: 8 }}>
                {orderType === 'Room Service' ? (
                  <TouchableOpacity
                    style={styles.primaryBtn}
                    disabled={posOrderMutation.isPending}
                    onPress={() => handlePlaceOrder('post_room')}
                  >
                    {posOrderMutation.isPending ? (
                      <ActivityIndicator color={colors.espresso} />
                    ) : (
                      <Text style={styles.primaryBtnTxt}>Post to Room {selectedRoomNo} Folio & Send KOT</Text>
                    )}
                  </TouchableOpacity>
                ) : (
                  <>
                    <TouchableOpacity
                      style={styles.primaryBtn}
                      disabled={posOrderMutation.isPending}
                      onPress={() => handlePlaceOrder('settle_now')}
                    >
                      <Text style={styles.primaryBtnTxt}>Collect {paymentMethod} & Complete Order</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.darkBtn}
                      disabled={posOrderMutation.isPending}
                      onPress={() => handlePlaceOrder('kot_open')}
                    >
                      <ChefHat size={15} color={colors.gold} />
                      <Text style={styles.darkBtnTxt}>Send to Kitchen (Open Table KOT)</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Settle Order Modal */}
      <Modal visible={Boolean(settleOrder)} transparent animationType="slide" onRequestClose={() => setSettleOrder(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Settle Order {settleOrder?.orderNumber || ''}</Text>
              <TouchableOpacity onPress={() => setSettleOrder(null)}>
                <X size={20} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <Text style={{ fontSize: 15, fontWeight: '800', color: colors.textPrimary, marginBottom: 12 }}>
              Amount Due: {formatCurrency(settleOrder?.grandTotal || settleOrder?.totalAmount)}
            </Text>
            <ChipSelect
              label="Payment Mode"
              options={['Cash', 'UPI', 'Card', 'Bank Transfer']}
              value={settleMode}
              onChange={setSettleMode}
            />
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={async () => {
                if (!settleOrder) return;
                try {
                  await posSettleMutation.mutateAsync({
                    orderId: settleOrder.id,
                    payments: [
                      {
                        amount: safeNum(settleOrder.grandTotal || settleOrder.totalAmount),
                        method: settleMode,
                        date: today,
                      },
                    ],
                  });
                  setSettleOrder(null);
                  Alert.alert('Order Settled', `Settled via ${settleMode}.`);
                } catch (err: any) {
                  Alert.alert('Settle Failed', err?.message || 'Unable to settle order.');
                }
              }}
            >
              <CheckCircle2 size={15} color={colors.espresso} />
              <Text style={styles.primaryBtnTxt}>Confirm Payment</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  terminalContent: { padding: 14, paddingBottom: 92 },
  listContent: { padding: 14, paddingBottom: 32 },
  typeRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  typePill: {
    flex: 1,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typePillActive: { backgroundColor: colors.espresso, borderColor: colors.espresso },
  typePillTxt: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  typePillTxtActive: { color: colors.gold },
  catRow: { gap: 6, paddingBottom: 12 },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  catChipActive: { backgroundColor: colors.gold, borderColor: colors.gold },
  catTxt: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  catTxtActive: { color: colors.espresso, fontWeight: '800' },
  menuGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  menuCard: {
    width: '48.3%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
    ...shadows.subtle,
  },
  menuTopRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  vegDot: { width: 12, height: 12, borderWidth: 1.5, borderRadius: 3, alignItems: 'center', justifyContent: 'center' },
  vegInner: { width: 6, height: 6, borderRadius: 3 },
  menuCat: { fontSize: 10.5, color: colors.textMuted, flex: 1 },
  menuName: { fontSize: 13, fontWeight: '700', color: colors.textPrimary, minHeight: 34 },
  menuBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  menuPrice: { fontSize: 13.5, fontWeight: '800', color: colors.espresso },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.gold,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.sm,
  },
  addBtnTxt: { fontSize: 11.5, fontWeight: '800', color: colors.espresso },
  qtyControl: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.goldSoft, borderRadius: radius.sm, padding: 2 },
  qtyBtn: { width: 24, height: 24, borderRadius: 6, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  qtyText: { fontSize: 12.5, fontWeight: '800', color: colors.espresso, minWidth: 16, textAlign: 'center' },
  stickyCart: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 12,
    backgroundColor: colors.espresso,
    borderRadius: radius.lg,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...shadows.floating,
  },
  cartBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.gold,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.md,
  },
  cartBadgeTxt: { fontSize: 13, fontWeight: '900', color: colors.espresso },
  cartTotalTxt: { fontSize: 15, fontWeight: '900', color: '#FFFFFF' },
  cartSubTxt: { fontSize: 11, color: 'rgba(255,255,255,0.68)' },
  cartCtaTxt: { fontSize: 13, fontWeight: '800', color: colors.gold },
  tableGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tableCard: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 6,
  },
  tableCardOcc: { borderColor: colors.danger, backgroundColor: colors.dangerBg },
  tableName: { fontSize: 15, fontWeight: '800', color: colors.textPrimary },
  tableMeta: { fontSize: 11.5, color: colors.textSecondary },
  twoCol: { flexDirection: 'row', gap: 10 },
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
  qrUrl: { fontSize: 12, color: colors.info, marginBottom: 12, fontWeight: '600' },
  modalBackdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: 18,
    paddingBottom: 28,
  },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  modalTitle: { fontSize: 16, fontWeight: '800', color: colors.textPrimary },
  variantRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  variantName: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  variantPrice: { fontSize: 14, fontWeight: '800', color: colors.goldDark },
  cartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  cartItemName: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  cartItemPrice: { fontSize: 11.5, color: colors.textSecondary },
  summaryBox: {
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: 12,
    marginVertical: 10,
    gap: 5,
  },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between' },
  sumK: { fontSize: 12.5, color: colors.textSecondary },
  sumV: { fontSize: 12.5, fontWeight: '700', color: colors.textPrimary },
  sumTotalK: { fontSize: 14, fontWeight: '800', color: colors.textPrimary },
  sumTotalV: { fontSize: 15, fontWeight: '900', color: colors.espresso },
});

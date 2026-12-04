import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  Switch,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { X, Receipt, Printer, CheckCircle2 } from 'lucide-react-native';
import { colors, radius } from '../../theme/theme';
import { GuestCheckIn, HotelProfile } from '../../types/pms';
import { FormInput, ChipSelect } from '../../shared/components/FormInput';
import { formatCurrency, getTodayIso, safeNum } from '../../shared/utils/formatters';
import {
  useBillingPreviewMutation,
  useCheckoutFinalizeMutation,
} from '../../data/mutations/usePmsMutations';
import { printService } from '../../services/print.service';
import { buildInvoiceHtml } from '../../shared/utils/documentHtmlTemplates';

interface CheckoutModalProps {
  visible: boolean;
  hotelId: string;
  hotel: HotelProfile | null;
  stay: GuestCheckIn | null;
  onClose: () => void;
  onCompleted: () => void;
}

export function CheckoutModal({
  visible,
  hotelId,
  hotel,
  stay,
  onClose,
  onCompleted,
}: CheckoutModalProps) {
  const today = getTodayIso();
  const [checkOutDate, setCheckOutDate] = useState(stay?.checkOutDate?.slice(0, 10) || today);
  const [splitRoomAndFood, setSplitRoomAndFood] = useState(false);
  const [damageFine, setDamageFine] = useState('0');
  const [discount, setDiscount] = useState('0');
  const [settlementAmount, setSettlementAmount] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paymentRef, setPaymentRef] = useState('');
  const [finalizedInvoice, setFinalizedInvoice] = useState<any>(null);

  const previewMutation = useBillingPreviewMutation();
  const finalizeMutation = useCheckoutFinalizeMutation(hotelId);

  const fetchPreview = async () => {
    if (!stay) return;
    try {
      const res = await previewMutation.mutateAsync({
        hotelId,
        mode: 'checkout',
        checkinId: stay.id,
        bookingId: stay.bookingId,
        checkOutDate,
        discount: safeNum(discount),
        additionalCharges:
          safeNum(damageFine) > 0
            ? [{ category: 'Damage Fine', description: 'Room Damage Fine (GST Exempt)', amount: safeNum(damageFine) }]
            : [],
      });
      const due = Math.max(
        0,
        safeNum(res?.bill?.balanceDue ?? res?.bill?.pendingAmount ?? res?.bill?.netPayable)
      );
      setSettlementAmount(String(Math.round(due)));
    } catch {
      // keep manual fallback
    }
  };

  useEffect(() => {
    if (visible && stay) {
      setCheckOutDate(today);
      setDamageFine('0');
      setDiscount(String(safeNum(stay.discount)));
      setFinalizedInvoice(null);
      fetchPreview();
    }
  }, [visible, stay?.id]);

  if (!stay) return null;

  const bill = previewMutation.data?.bill;

  const handleFinalize = async () => {
    try {
      const additionalPayments =
        safeNum(settlementAmount) > 0
          ? [
              {
                id: `CO-PAY-${Date.now()}`,
                amount: safeNum(settlementAmount),
                method: paymentMethod,
                date: today,
                reference: paymentRef.trim() || undefined,
              },
            ]
          : [];

      const additionalCharges =
        safeNum(damageFine) > 0
          ? [
              {
                id: `FINE-${Date.now()}`,
                category: 'Damage Fine',
                description: 'Room Damage Fine',
                amount: safeNum(damageFine),
                date: today,
              },
            ]
          : [];

      const res = await finalizeMutation.mutateAsync({
        checkinId: stay.id,
        bookingId: stay.bookingId,
        checkOutDate,
        invoiceDate: today,
        splitRoomAndFood,
        discount: safeNum(discount),
        additionalCharges,
        additionalPayments,
      });
      setFinalizedInvoice(res?.invoice);
      Alert.alert(
        'Checkout Finalized',
        `Invoice ${res?.invoice?.invoiceNumber || ''} generated. Room ${stay.roomNumber} marked Dirty.`
      );
      onCompleted();
    } catch (err: any) {
      Alert.alert('Checkout Failed', err?.message || 'Unable to finalize checkout.');
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Checkout • Rm {stay.roomNumber}</Text>
              <Text style={styles.sub}>{stay.guestName} • Authoritative Backend Billing</Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <X size={20} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            {finalizedInvoice ? (
              <View style={styles.doneCard}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <CheckCircle2 size={20} color={colors.success} />
                  <Text style={styles.doneTitle}>
                    Invoice {finalizedInvoice.invoiceNumber} Issued!
                  </Text>
                </View>
                <Text style={styles.doneMeta}>
                  Final Amount: {formatCurrency(finalizedInvoice.finalAmount)} • Paid:{' '}
                  {formatCurrency(finalizedInvoice.paidAmount)} • Due:{' '}
                  {formatCurrency(finalizedInvoice.pendingAmount)}
                </Text>
                <View style={styles.doneActions}>
                  <TouchableOpacity
                    style={styles.printBtn}
                    onPress={() =>
                      printService.printHtml(
                        buildInvoiceHtml(finalizedInvoice, hotel),
                        finalizedInvoice.invoiceNumber
                      )
                    }
                  >
                    <Printer size={15} color={colors.espresso} />
                    <Text style={styles.printBtnText}>Print / PDF Invoice</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.closeDoneBtn} onPress={onClose}>
                    <Text style={styles.closeDoneText}>Done</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <>
                <View style={styles.twoCol}>
                  <View style={{ flex: 1 }}>
                    <FormInput
                      label="Checkout Date"
                      value={checkOutDate}
                      onChangeText={setCheckOutDate}
                      placeholder="YYYY-MM-DD"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <FormInput
                      label="Damage Fine (GST Exempt ₹)"
                      value={damageFine}
                      onChangeText={setDamageFine}
                      keyboardType="numeric"
                    />
                  </View>
                </View>

                <View style={styles.twoCol}>
                  <View style={{ flex: 1 }}>
                    <FormInput
                      label="Discount (₹)"
                      value={discount}
                      onChangeText={setDiscount}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={{ flex: 1, justifyContent: 'flex-end', paddingBottom: 12 }}>
                    <TouchableOpacity style={styles.recalcBtn} onPress={fetchPreview}>
                      <Receipt size={14} color={colors.espresso} />
                      <Text style={styles.recalcBtnText}>Recalculate</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.switchRow}>
                  <Text style={styles.switchLabel}>Split Room Bill & Food Bill into Separate Invoices</Text>
                  <Switch value={splitRoomAndFood} onValueChange={setSplitRoomAndFood} />
                </View>

                {/* Authoritative Breakdown */}
                <View style={styles.billBox}>
                  <Text style={styles.billHead}>Authoritative Folio Summary</Text>
                  {previewMutation.isPending ? (
                    <ActivityIndicator color={colors.gold} style={{ marginVertical: 10 }} />
                  ) : bill ? (
                    <>
                      <View style={styles.row}>
                        <Text style={styles.k}>Room Tariff</Text>
                        <Text style={styles.v}>{formatCurrency(bill.roomCharges)}</Text>
                      </View>
                      <View style={styles.row}>
                        <Text style={styles.k}>Food / POS Charges</Text>
                        <Text style={styles.v}>{formatCurrency(bill.foodCharges)}</Text>
                      </View>
                      <View style={styles.row}>
                        <Text style={styles.k}>Water / Laundry / Extras</Text>
                        <Text style={styles.v}>
                          {formatCurrency(
                            safeNum(bill.waterCharges) +
                              safeNum(bill.laundryCharges) +
                              safeNum(bill.otherCharges) +
                              safeNum(bill.extraBedCharges) +
                              safeNum(bill.extraPersonCharges)
                          )}
                        </Text>
                      </View>
                      {safeNum(damageFine) > 0 ? (
                        <View style={styles.row}>
                          <Text style={styles.k}>Damage Fine (Exempt)</Text>
                          <Text style={styles.v}>{formatCurrency(damageFine)}</Text>
                        </View>
                      ) : null}
                      <View style={styles.row}>
                        <Text style={styles.k}>GST / Taxes</Text>
                        <Text style={styles.v}>{formatCurrency(bill.totalTax || bill.gst)}</Text>
                      </View>
                      <View style={styles.row}>
                        <Text style={styles.k}>Advance / Paid Earlier</Text>
                        <Text style={[styles.v, { color: colors.success }]}>
                          -{formatCurrency(bill.advancePaid || bill.totalPaid)}
                        </Text>
                      </View>
                      <View style={[styles.row, styles.totalRow]}>
                        <Text style={styles.totalK}>Net Balance Due</Text>
                        <Text style={styles.totalV}>
                          {formatCurrency(bill.balanceDue ?? bill.pendingAmount ?? bill.grandTotal)}
                        </Text>
                      </View>
                    </>
                  ) : (
                    <Text style={styles.k}>Tap Recalculate to load server bill summary.</Text>
                  )}
                </View>

                <View style={styles.twoCol}>
                  <View style={{ flex: 1 }}>
                    <FormInput
                      label="Collect Now (₹)"
                      value={settlementAmount}
                      onChangeText={setSettlementAmount}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <FormInput
                      label="UTR / Ref"
                      value={paymentRef}
                      onChangeText={setPaymentRef}
                      placeholder="Optional"
                    />
                  </View>
                </View>

                <ChipSelect
                  label="Settlement Payment Mode"
                  options={['Cash', 'UPI', 'Card', 'Bank Transfer', 'Corporate Credit']}
                  value={paymentMethod}
                  onChange={setPaymentMethod}
                />

                <TouchableOpacity
                  style={[styles.finalizeBtn, finalizeMutation.isPending && { opacity: 0.65 }]}
                  onPress={handleFinalize}
                  disabled={finalizeMutation.isPending}
                >
                  {finalizeMutation.isPending ? (
                    <ActivityIndicator color={colors.espresso} />
                  ) : (
                    <Text style={styles.finalizeBtnText}>Finalize Checkout & Generate Invoice</Text>
                  )}
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  title: { fontSize: 16.5, fontWeight: '800', color: colors.textPrimary },
  sub: { fontSize: 11.5, color: colors.textSecondary, marginTop: 2 },
  body: { padding: 16, paddingBottom: 32 },
  twoCol: { flexDirection: 'row', gap: 10 },
  recalcBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.goldSoft,
    borderWidth: 1,
    borderColor: colors.gold,
  },
  recalcBtnText: { fontSize: 12.5, fontWeight: '800', color: colors.espresso },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  switchLabel: { fontSize: 12.5, fontWeight: '600', color: colors.textPrimary, flex: 1 },
  billBox: {
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  billHead: { fontSize: 12.5, fontWeight: '800', color: colors.espresso, marginBottom: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  k: { fontSize: 12.5, color: colors.textSecondary },
  v: { fontSize: 12.5, fontWeight: '700', color: colors.textPrimary },
  totalRow: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 6, marginTop: 4 },
  totalK: { fontSize: 14, fontWeight: '800', color: colors.textPrimary },
  totalV: { fontSize: 16, fontWeight: '900', color: colors.danger },
  finalizeBtn: {
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  finalizeBtnText: { fontSize: 14, fontWeight: '900', color: colors.espresso },
  doneCard: {
    backgroundColor: colors.successBg,
    borderRadius: radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    gap: 8,
  },
  doneTitle: { fontSize: 15, fontWeight: '800', color: colors.success },
  doneMeta: { fontSize: 12.5, color: colors.textPrimary },
  doneActions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  printBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.gold,
  },
  printBtnText: { fontSize: 13, fontWeight: '800', color: colors.espresso },
  closeDoneBtn: {
    paddingHorizontal: 18,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.espresso,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeDoneText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
});

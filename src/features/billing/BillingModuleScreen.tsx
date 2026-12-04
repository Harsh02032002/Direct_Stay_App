import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Modal,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { X, Printer, Share2, Mail, IndianRupee, RotateCcw } from 'lucide-react-native';
import { colors, radius } from '../../theme/theme';
import { HotelProfile, Invoice, PmsStateSnapshot } from '../../types/pms';
import { ModuleTabs, SubTabItem } from '../../shared/components/ModuleTabs';
import { SearchBar } from '../../shared/components/SearchBar';
import { RecordCard } from '../../shared/components/RecordCard';
import { EmptyState, KpiRail } from '../../shared/components/StateViews';
import { FormInput, ChipSelect } from '../../shared/components/FormInput';
import { formatCurrency, formatDateShort, getTodayIso, safeNum } from '../../shared/utils/formatters';
import { printService } from '../../services/print.service';
import { buildInvoiceHtml } from '../../shared/utils/documentHtmlTemplates';
import {
  useEmailDispatchMutation,
  useInvoiceReissueMutation,
  useRecordPaymentMutation,
  useRefundPaymentMutation,
} from '../../data/mutations/usePmsMutations';

interface BillingModuleScreenProps {
  hotelId: string;
  hotel: HotelProfile | null;
  state: PmsStateSnapshot;
  activeSubTab: string;
  isRefreshing: boolean;
  onRefresh: () => void;
  onSubTabChange: (tab: string) => void;
}

export function BillingModuleScreen({
  hotelId,
  hotel,
  state,
  activeSubTab,
  isRefreshing,
  onRefresh,
  onSubTabChange,
}: BillingModuleScreenProps) {
  const today = getTodayIso();
  const [search, setSearch] = useState('');
  const [payInv, setPayInv] = useState<Invoice | null>(null);
  const [payAmt, setPayAmt] = useState('');
  const [payMode, setPayMode] = useState('Cash');
  const [payRef, setPayRef] = useState('');

  const [refundInv, setRefundInv] = useState<Invoice | null>(null);
  const [refundAmt, setRefundAmt] = useState('');
  const [refundReason, setRefundReason] = useState('');

  const [reissueInv, setReissueInv] = useState<Invoice | null>(null);
  const [reissueDiscount, setReissueDiscount] = useState('0');
  const [reissueGstOn, setReissueGstOn] = useState('GST');

  const recordPaymentMutation = useRecordPaymentMutation(hotelId);
  const refundMutation = useRefundPaymentMutation(hotelId);
  const reissueMutation = useInvoiceReissueMutation(hotelId);
  const emailMutation = useEmailDispatchMutation();

  const activeInvoices = useMemo(
    () =>
      state.invoices.filter(
        (i) => i.invoiceStatus !== 'Superseded' && i.documentType !== 'CreditNote'
      ),
    [state.invoices]
  );
  const unpaidInvoices = useMemo(
    () => activeInvoices.filter((i) => !i.isPaid && safeNum(i.pendingAmount) > 0),
    [activeInvoices]
  );
  const creditNotes = useMemo(
    () => state.invoices.filter((i) => i.documentType === 'CreditNote'),
    [state.invoices]
  );
  const supersededInvoices = useMemo(
    () => state.invoices.filter((i) => i.invoiceStatus === 'Superseded'),
    [state.invoices]
  );

  const tabs: SubTabItem[] = useMemo(
    () => [
      { id: 'all', label: 'All Invoices', count: activeInvoices.length },
      { id: 'unpaid', label: 'Pending Dues', count: unpaidInvoices.length },
      { id: 'gst', label: 'GST Invoices' },
      { id: 'non-gst', label: 'Non-GST Bills' },
      { id: 'b2b', label: 'Corporate B2B' },
      { id: 'credit-notes', label: 'Credit Notes', count: creditNotes.length },
      { id: 'superseded', label: 'Superseded', count: supersededInvoices.length },
    ],
    [activeInvoices.length, unpaidInvoices.length, creditNotes.length, supersededInvoices.length]
  );

  const currentTab = tabs.some((t) => t.id === activeSubTab) ? activeSubTab : 'all';

  const filtered = useMemo(() => {
    let base = activeInvoices;
    if (currentTab === 'unpaid') base = unpaidInvoices;
    else if (currentTab === 'gst') base = activeInvoices.filter((i) => !i.isWithoutGst);
    else if (currentTab === 'non-gst') base = activeInvoices.filter((i) => Boolean(i.isWithoutGst));
    else if (currentTab === 'b2b') base = activeInvoices.filter((i) => Boolean(i.guestGstNumber || i.gstNumber));
    else if (currentTab === 'credit-notes') base = creditNotes;
    else if (currentTab === 'superseded') base = supersededInvoices;

    const q = search.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (i) =>
        String(i.invoiceNumber || '').toLowerCase().includes(q) ||
        String(i.guestName || '').toLowerCase().includes(q) ||
        String(i.roomNumber || '').toLowerCase().includes(q) ||
        String(i.guestMobile || i.mobile || '').toLowerCase().includes(q)
    );
  }, [currentTab, activeInvoices, unpaidInvoices, creditNotes, supersededInvoices, search]);

  const totalBilled = activeInvoices.reduce((s, i) => s + safeNum(i.finalAmount || i.totalAmount), 0);
  const totalCollected = activeInvoices.reduce((s, i) => s + safeNum(i.paidAmount), 0);
  const totalDue = unpaidInvoices.reduce((s, i) => s + safeNum(i.pendingAmount), 0);

  const handlePrint = (inv: Invoice) => {
    printService.printHtml(buildInvoiceHtml(inv, hotel), inv.invoiceNumber || inv.id);
  };

  const handleSharePdf = async (inv: Invoice) => {
    try {
      await printService.sharePdfHtml(buildInvoiceHtml(inv, hotel), inv.invoiceNumber || inv.id);
    } catch (err: any) {
      Alert.alert('Share Failed', err?.message || 'Could not export PDF.');
    }
  };

  const handleEmailInvoice = async (inv: Invoice) => {
    const booking = state.bookings.find((b) => b.id === inv.bookingId);
    const recipient = booking?.email;
    if (!recipient) {
      Alert.alert('No Guest Email', 'Add guest email on the booking to email this invoice.');
      return;
    }
    try {
      await emailMutation.mutateAsync({
        path: '/api/email/dispatch-invoice',
        body: {
          recipientEmail: recipient,
          hotelName: hotel?.name,
          hotelGstin: hotel?.gstNumber,
          hotelAddress: hotel?.address,
          hotelPhone: hotel?.phoneNumber || hotel?.phone,
          guestName: inv.guestName,
          invoiceNumber: inv.invoiceNumber,
          roomNumber: inv.roomNumber,
          checkInDate: inv.checkInDate,
          checkOutDate: inv.checkOutDate,
          tariffAmount: inv.roomCharges,
          foodCharges: inv.foodCharges,
          otherCharges: safeNum(inv.waterCharges) + safeNum(inv.otherCharges),
          discount: inv.discount,
          cgst: inv.cgst || safeNum(inv.gst) / 2,
          sgst: inv.sgst || safeNum(inv.gst) / 2,
          totalAmount: inv.finalAmount,
          amountPaid: inv.paidAmount,
          balanceDue: inv.pendingAmount,
          isWithoutGst: inv.isWithoutGst,
          paymentMode: inv.paymentMethod,
        },
      });
      Alert.alert('Invoice Sent', `Dispatched to ${recipient}.`);
    } catch (err: any) {
      Alert.alert('Email Error', err?.message || 'Unable to send invoice email.');
    }
  };

  return (
    <View style={styles.container}>
      <ModuleTabs
        moduleTitle="Billing & Invoices"
        tabs={tabs}
        activeTabId={currentTab}
        onSelectTab={onSubTabChange}
      />

      <View style={styles.topArea}>
        <KpiRail
          items={[
            { label: 'Total Billed', value: formatCurrency(totalBilled), tone: 'default' },
            { label: 'Collected', value: formatCurrency(totalCollected), tone: 'success' },
            { label: 'Pending Due', value: formatCurrency(totalDue), tone: totalDue > 0 ? 'danger' : 'success' },
            { label: 'Credit Notes', value: String(creditNotes.length), tone: 'info' },
          ]}
        />
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search invoice #, guest, room..." />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={colors.gold} />}
        ListEmptyComponent={<EmptyState title="No Invoices Found" subtitle="Completed checkouts & food bills appear here." />}
        renderItem={({ item }) => {
          const isLocked = item.invoiceStatus === 'Superseded' || item.documentType === 'CreditNote';
          return (
            <RecordCard
              title={`${item.invoiceNumber} • ${item.guestName}`}
              subtitle={`Rm ${item.roomNumber || '—'} • ${formatDateShort(item.dateCreated || item.date)} • ${item.isWithoutGst ? 'Bill of Supply' : 'Tax Invoice'}`}
              status={
                item.documentType === 'CreditNote'
                  ? 'Credit Note'
                  : item.invoiceStatus === 'Superseded'
                  ? 'Superseded'
                  : item.isPaid || safeNum(item.pendingAmount) <= 0
                  ? 'Paid'
                  : 'Pending'
              }
              amount={formatCurrency(item.finalAmount || item.totalAmount)}
              details={[
                { label: 'Room Charges', value: formatCurrency(item.roomCharges) },
                { label: 'Food / POS', value: formatCurrency(item.foodCharges) },
                { label: 'GST / Tax', value: formatCurrency(item.gst || item.taxAmount) },
                { label: 'Paid / Due', value: `${formatCurrency(item.paidAmount)} / ${formatCurrency(item.pendingAmount)}` },
              ]}
              actions={[
                { label: 'Print / PDF', variant: 'primary', onPress: () => handlePrint(item) },
                { label: 'Share PDF', variant: 'outline', onPress: () => handleSharePdf(item) },
                ...(!isLocked && safeNum(item.pendingAmount) > 0
                  ? [
                      {
                        label: 'Collect Pay',
                        variant: 'dark' as const,
                        onPress: () => {
                          setPayInv(item);
                          setPayAmt(String(Math.round(safeNum(item.pendingAmount))));
                        },
                      },
                    ]
                  : []),
                ...(!isLocked
                  ? [
                      {
                        label: 'Edit/Reissue',
                        variant: 'outline' as const,
                        onPress: () => {
                          setReissueInv(item);
                          setReissueDiscount(String(safeNum(item.discount)));
                          setReissueGstOn(item.isWithoutGst ? 'Non-GST' : 'GST');
                        },
                      },
                      {
                        label: 'Refund',
                        variant: 'danger' as const,
                        onPress: () => {
                          setRefundInv(item);
                          setRefundAmt('');
                        },
                      },
                      {
                        label: 'Email',
                        variant: 'outline' as const,
                        onPress: () => handleEmailInvoice(item),
                      },
                    ]
                  : []),
              ]}
            />
          );
        }}
      />

      {/* Collect Payment Modal */}
      <Modal visible={Boolean(payInv)} transparent animationType="slide" onRequestClose={() => setPayInv(null)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Collect Payment • {payInv?.invoiceNumber}</Text>
              <TouchableOpacity onPress={() => setPayInv(null)}>
                <X size={20} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <FormInput label="Amount (₹)" required value={payAmt} onChangeText={setPayAmt} keyboardType="numeric" />
            <ChipSelect
              label="Payment Mode"
              options={['Cash', 'UPI', 'Card', 'Bank Transfer']}
              value={payMode}
              onChange={setPayMode}
            />
            <FormInput label="UTR / Reference No" value={payRef} onChangeText={setPayRef} />
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={async () => {
                if (!payInv || safeNum(payAmt) <= 0) return;
                try {
                  await recordPaymentMutation.mutateAsync({
                    invoiceId: payInv.id,
                    bookingId: payInv.bookingId,
                    checkinId: payInv.checkInId,
                    amount: safeNum(payAmt),
                    method: payMode,
                    date: today,
                    reference: payRef.trim() || undefined,
                  });
                  setPayInv(null);
                  setPayRef('');
                  Alert.alert('Payment Recorded', `₹${payAmt} applied to ${payInv.invoiceNumber}.`);
                } catch (err: any) {
                  Alert.alert('Failed', err?.message || 'Could not record payment.');
                }
              }}
            >
              <IndianRupee size={15} color={colors.espresso} />
              <Text style={styles.primaryBtnTxt}>Confirm Payment</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Refund Modal */}
      <Modal visible={Boolean(refundInv)} transparent animationType="slide" onRequestClose={() => setRefundInv(null)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Issue Refund • {refundInv?.invoiceNumber}</Text>
              <TouchableOpacity onPress={() => setRefundInv(null)}>
                <X size={20} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <FormInput label="Refund Amount (₹)" required value={refundAmt} onChangeText={setRefundAmt} keyboardType="numeric" />
            <ChipSelect
              label="Refund Mode"
              options={['Cash', 'UPI', 'Bank Transfer']}
              value={payMode}
              onChange={setPayMode}
            />
            <FormInput label="Reason" required value={refundReason} onChangeText={setRefundReason} placeholder="Early departure / cancellation / overcharge" />
            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: colors.danger }]}
              onPress={async () => {
                if (!refundInv || safeNum(refundAmt) <= 0) return;
                try {
                  await refundMutation.mutateAsync({
                    invoiceId: refundInv.id,
                    bookingId: refundInv.bookingId,
                    checkinId: refundInv.checkInId,
                    amount: safeNum(refundAmt),
                    method: payMode,
                    date: today,
                    reason: refundReason.trim() || 'Guest refund',
                  });
                  setRefundInv(null);
                  setRefundReason('');
                  Alert.alert('Refund Issued', `₹${refundAmt} refunded.`);
                } catch (err: any) {
                  Alert.alert('Refund Blocked', err?.message || 'Unable to process refund.');
                }
              }}
            >
              <RotateCcw size={15} color="#FFFFFF" />
              <Text style={[styles.primaryBtnTxt, { color: '#FFFFFF' }]}>Process Authoritative Refund</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Reissue Invoice Modal */}
      <Modal visible={Boolean(reissueInv)} transparent animationType="slide" onRequestClose={() => setReissueInv(null)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Edit & Reissue • {reissueInv?.invoiceNumber}</Text>
              <TouchableOpacity onPress={() => setReissueInv(null)}>
                <X size={20} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.warnNote}>
              Original invoice will be safely marked Superseded and a new sequential bill will be issued by the backend.
            </Text>
            <FormInput label="Updated Discount (₹)" value={reissueDiscount} onChangeText={setReissueDiscount} keyboardType="numeric" />
            <ChipSelect label="Tax Mode" options={['GST', 'Non-GST']} value={reissueGstOn} onChange={setReissueGstOn} />
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={async () => {
                if (!reissueInv) return;
                try {
                  await reissueMutation.mutateAsync({
                    invoiceId: reissueInv.id,
                    action: 'edit_reissue',
                    discount: safeNum(reissueDiscount),
                    gstOn: reissueGstOn === 'GST',
                  });
                  setReissueInv(null);
                  Alert.alert('Invoice Reissued', 'Old invoice superseded; new authoritative invoice created.');
                } catch (err: any) {
                  Alert.alert('Reissue Failed', err?.message || 'Unable to reissue invoice.');
                }
              }}
            >
              <Text style={styles.primaryBtnTxt}>Confirm Authoritative Reissue</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  topArea: { paddingHorizontal: 14, paddingTop: 12 },
  listContent: { paddingHorizontal: 14, paddingBottom: 32 },
  backdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: 18,
    paddingBottom: 30,
  },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  modalTitle: { fontSize: 15.5, fontWeight: '800', color: colors.textPrimary, flex: 1 },
  warnNote: {
    fontSize: 12,
    color: colors.warning,
    backgroundColor: colors.warningBg,
    padding: 10,
    borderRadius: radius.md,
    marginBottom: 12,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.gold,
    marginTop: 6,
  },
  primaryBtnTxt: { fontSize: 13.5, fontWeight: '800', color: colors.espresso },
});

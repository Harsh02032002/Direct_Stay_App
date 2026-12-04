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
import { Printer, Mail, FileSpreadsheet, Moon, CheckCircle2 } from 'lucide-react-native';
import { colors, radius } from '../../theme/theme';
import { HotelProfile, PmsStateSnapshot } from '../../types/pms';
import { ModuleTabs, SubTabItem } from '../../shared/components/ModuleTabs';
import { KpiRail, SectionCard, EmptyState } from '../../shared/components/StateViews';
import { RecordCard } from '../../shared/components/RecordCard';
import { FormInput } from '../../shared/components/FormInput';
import { SearchBar } from '../../shared/components/SearchBar';
import {
  addDaysIso,
  formatCurrency,
  formatDateShort,
  getTodayIso,
  safeNum,
} from '../../shared/utils/formatters';
import {
  useDailyCollectionQuery,
  useDailySalesEmailScheduleQuery,
} from '../../data/queries/usePmsQueries';
import {
  useDailyClosingMutation,
  useEmailDispatchMutation,
} from '../../data/mutations/usePmsMutations';
import { printService } from '../../services/print.service';

interface ReportsModuleScreenProps {
  hotelId: string;
  hotel: HotelProfile | null;
  state: PmsStateSnapshot;
  activeSubTab: string;
  isRefreshing: boolean;
  onRefresh: () => void;
  onSubTabChange: (tab: string) => void;
}

const REPORT_CATALOG = [
  { id: 'daily-collection', title: 'Daily Collection Sheet', category: 'Financial', desc: 'Authoritative single-day & date-range collection ledger' },
  { id: 'daily-sales', title: 'Daily Sales & Revenue', category: 'Financial', desc: 'Room + POS + ancillary sales breakdown' },
  { id: 'daily-cash', title: 'Cash Drawer & Handover', category: 'Financial', desc: 'Opening balance, cash receipts, expenses & expected closing' },
  { id: 'night-audit', title: 'Night Audit & Day Close', category: 'Audit', desc: 'Close business day & email summary to owner' },
  { id: 'arrivals-departures', title: 'Arrivals & Departures', category: 'Front Office', desc: 'Scheduled check-ins, checkouts & no-shows' },
  { id: 'in-house', title: 'In-House Guest Register', category: 'Front Office', desc: 'Current room occupancy & stay balances' },
  { id: 'pending-dues', title: 'Pending Dues & Aging', category: 'Billing', desc: 'Unpaid invoices and open folio balances' },
  { id: 'gstr1', title: 'GSTR-1 Tax Report', category: 'Compliance', desc: 'B2B / B2C GST invoice register with CGST/SGST' },
  { id: 'police-cform', title: 'Police Sarai / Form C', category: 'Compliance', desc: 'Guest KYC, ID proofs & foreign guest passport log' },
  { id: 'housekeeping', title: 'Housekeeping Status', category: 'Operations', desc: 'Dirty, clean, inspection & pending tasks' },
  { id: 'ota-payouts', title: 'OTA & Agent Payouts', category: 'Distribution', desc: 'Channel bookings & commission summary' },
  { id: 'water-logs', title: 'Water & Ancillary Logs', category: 'Operations', desc: 'Complimentary vs chargeable water bottle report' },
];

export function ReportsModuleScreen({
  hotelId,
  hotel,
  state,
  activeSubTab,
  isRefreshing,
  onRefresh,
  onSubTabChange,
}: ReportsModuleScreenProps) {
  const today = getTodayIso();
  const [dateMode, setDateMode] = useState<'single' | 'range'>('single');
  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [search, setSearch] = useState('');
  const [nightCash, setNightCash] = useState('');
  const [nightNotes, setNightNotes] = useState('');

  const effFrom = dateMode === 'single' ? fromDate : fromDate;
  const effTo = dateMode === 'single' ? fromDate : toDate;

  const dailyCollQ = useDailyCollectionQuery(hotelId, effFrom, effTo, search);
  const emailSchedQ = useDailySalesEmailScheduleQuery(hotelId);
  const nightAuditMut = useDailyClosingMutation(hotelId, 'night_audit');
  const emailMut = useEmailDispatchMutation();

  const tabs: SubTabItem[] = useMemo(
    () => [
      { id: 'hub', label: 'Reports Hub' },
      { id: 'daily-collection', label: 'Daily Collection' },
      { id: 'daily-sales', label: 'Daily Sales' },
      { id: 'night-audit', label: 'Night Audit' },
      { id: 'arrivals-departures', label: 'Arrivals & Dep' },
      { id: 'in-house', label: 'In-House List' },
      { id: 'pending-dues', label: 'Pending Dues' },
      { id: 'gstr1', label: 'GSTR-1 GST' },
      { id: 'police-cform', label: 'Police / C-Form' },
      { id: 'ota-payouts', label: 'OTA Payouts' },
      { id: 'water-logs', label: 'Water Logs' },
    ],
    []
  );

  const currentTab = tabs.some((t) => t.id === activeSubTab) ? activeSubTab : 'hub';

  const applyPreset = (preset: 'today' | 'yesterday' | '7d' | 'month') => {
    if (preset === 'today') {
      setDateMode('single');
      setFromDate(today);
      setToDate(today);
    } else if (preset === 'yesterday') {
      const y = addDaysIso(today, -1);
      setDateMode('single');
      setFromDate(y);
      setToDate(y);
    } else if (preset === '7d') {
      setDateMode('range');
      setFromDate(addDaysIso(today, -6));
      setToDate(today);
    } else {
      setDateMode('range');
      setFromDate(`${today.slice(0, 8)}01`);
      setToDate(today);
    }
  };

  const sheet = dailyCollQ.data || {};
  const rows: any[] = Array.isArray(sheet.reportRows)
    ? sheet.reportRows
    : Array.isArray(sheet.rows)
    ? sheet.rows
    : Array.isArray(sheet.entries)
    ? sheet.entries
    : [];

  const totalCollected = safeNum(
    sheet.totals?.totalPayment ??
      sheet.totalCollected ??
      sheet.totals?.totalCollected ??
      sheet.summary?.totalCollected
  );
  const cashCollected = safeNum(
    sheet.totals?.cash ?? sheet.cashCollected ?? sheet.summary?.cashCollected
  );
  const upiCollected = safeNum(
    sheet.totals?.upi ?? sheet.upiCollected ?? sheet.summary?.upiCollected
  );
  const cardBankCollected = safeNum(
    sheet.totals?.icici ??
      (safeNum(sheet.cardCollected ?? sheet.totals?.card) +
        safeNum(sheet.bankCollected ?? sheet.totals?.bank))
  );
  const expensesOut = safeNum(
    sheet.totalExpenseAmt ??
      sheet.totalExpenses ??
      sheet.totals?.expenses ??
      sheet.summary?.totalExpenses
  );

  const exportDailyCollectionHtml = () => {
    const html = `<html><body style="font-family:sans-serif;padding:24px;">
      <h2>${hotel?.name || 'DirectStay PMS'} — Daily Collection Sheet</h2>
      <p>Period: ${effFrom}${effFrom !== effTo ? ` to ${effTo}` : ''}</p>
      <p><b>Total Collected:</b> ${formatCurrency(totalCollected)} | <b>Cash:</b> ${formatCurrency(cashCollected)} | <b>UPI:</b> ${formatCurrency(upiCollected)} | <b>Expenses:</b> ${formatCurrency(expensesOut)}</p>
      <table border="1" cellspacing="0" cellpadding="6" style="width:100%;border-collapse:collapse;font-size:12px;">
        <thead><tr><th>Date</th><th>Guest / Ref</th><th>Room</th><th>Mode</th><th>Amount</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (r) =>
                `<tr><td>${r.date || effFrom}</td><td>${r.guestName || r.description || '—'}</td><td>${r.roomNumber || '—'}</td><td>Cash ${formatCurrency(r.cash)} / UPI ${formatCurrency(r.upi)} / Bank ${formatCurrency(r.icici)}</td><td>${formatCurrency(r.totalPayment ?? r.amount ?? r.collectedAmount)}</td></tr>`
            )
            .join('')}
        </tbody>
      </table>
    </body></html>`;
    printService.printHtml(html, `Collection-${effFrom}-${effTo}`);
  };

  const exportGstr1Csv = async () => {
    const gstInvoices = state.invoices.filter(
      (i) => !i.isWithoutGst && i.invoiceStatus !== 'Superseded' && i.documentType !== 'CreditNote'
    );
    const csv = [
      'InvoiceNo,Date,Guest,GSTIN,Taxable,CGST,SGST,Total',
      ...gstInvoices.map(
        (i) =>
          `"${i.invoiceNumber}","${i.dateCreated || i.date || ''}","${i.guestName}","${i.guestGstNumber || i.gstNumber || 'B2C'}",${safeNum(i.taxableAmount || i.subtotal)},${safeNum(i.cgst || safeNum(i.gst) / 2)},${safeNum(i.sgst || safeNum(i.gst) / 2)},${safeNum(i.finalAmount)}`
      ),
    ].join('\n');
    await printService.shareText(csv, `GSTR1-${hotel?.name || 'DirectStay'}.csv`);
  };

  const activeCheckins = state.checkins.filter(
    (c) => c.status !== 'Checked Out' && c.status !== 'Cancelled'
  );
  const pendingInvoices = state.invoices.filter(
    (i) => i.invoiceStatus !== 'Superseded' && i.documentType !== 'CreditNote' && safeNum(i.pendingAmount) > 0
  );
  const gstInvoices = state.invoices.filter(
    (i) => !i.isWithoutGst && i.invoiceStatus !== 'Superseded' && i.documentType !== 'CreditNote'
  );

  return (
    <View style={styles.container}>
      <ModuleTabs
        moduleTitle="Reports & Graphs"
        tabs={tabs}
        activeTabId={currentTab}
        onSelectTab={onSubTabChange}
      />

      <ScrollView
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
        {/* HUB */}
        {currentTab === 'hub' ? (
          <>
            <SearchBar value={search} onChangeText={setSearch} placeholder="Search reports..." />
            {REPORT_CATALOG.filter(
              (r) =>
                !search.trim() ||
                r.title.toLowerCase().includes(search.toLowerCase()) ||
                r.category.toLowerCase().includes(search.toLowerCase())
            ).map((rep) => (
              <TouchableOpacity
                key={rep.id}
                style={styles.hubCard}
                onPress={() => onSubTabChange(rep.id === 'daily-cash' ? 'daily-collection' : rep.id === 'housekeeping' ? 'in-house' : rep.id)}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.hubCat}>{rep.category}</Text>
                  <Text style={styles.hubTitle}>{rep.title}</Text>
                  <Text style={styles.hubDesc}>{rep.desc}</Text>
                </View>
                <Text style={styles.hubOpen}>Open →</Text>
              </TouchableOpacity>
            ))}
          </>
        ) : null}

        {/* DAILY COLLECTION SHEET (Authoritative /api/reports/daily-collection) */}
        {currentTab === 'daily-collection' ? (
          <>
            <View style={styles.modeRow}>
              <TouchableOpacity
                style={[styles.modeChip, dateMode === 'single' && styles.modeChipActive]}
                onPress={() => {
                  setDateMode('single');
                  setToDate(fromDate);
                }}
              >
                <Text style={[styles.modeTxt, dateMode === 'single' && styles.modeTxtActive]}>
                  Single Day
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modeChip, dateMode === 'range' && styles.modeChipActive]}
                onPress={() => setDateMode('range')}
              >
                <Text style={[styles.modeTxt, dateMode === 'range' && styles.modeTxtActive]}>
                  Date Range
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.presetRow}>
              {[
                { id: 'today', label: 'Today' },
                { id: 'yesterday', label: 'Yesterday' },
                { id: '7d', label: 'Last 7 Days' },
                { id: 'month', label: 'This Month' },
              ].map((p) => (
                <TouchableOpacity
                  key={p.id}
                  style={styles.presetBtn}
                  onPress={() => applyPreset(p.id as any)}
                >
                  <Text style={styles.presetTxt}>{p.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <FormInput
                  label={dateMode === 'single' ? 'Selected Date' : 'From Date'}
                  value={fromDate}
                  onChangeText={setFromDate}
                  placeholder="YYYY-MM-DD"
                />
              </View>
              {dateMode === 'range' ? (
                <View style={{ flex: 1 }}>
                  <FormInput
                    label="To Date"
                    value={toDate}
                    onChangeText={setToDate}
                    placeholder="YYYY-MM-DD"
                  />
                </View>
              ) : null}
            </View>

            <KpiRail
              items={[
                { label: 'Total Collected', value: formatCurrency(totalCollected), tone: 'success' },
                { label: 'Cash', value: formatCurrency(cashCollected), tone: 'gold' },
                { label: 'UPI / QR', value: formatCurrency(upiCollected), tone: 'info' },
                { label: 'Card / Bank', value: formatCurrency(cardBankCollected), tone: 'default' },
                { label: 'Expenses Out', value: formatCurrency(expensesOut), tone: 'danger' },
              ]}
            />

            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.primaryBtn} onPress={exportDailyCollectionHtml}>
                <Printer size={15} color={colors.espresso} />
                <Text style={styles.primaryBtnTxt}>Print / PDF Sheet</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.darkBtn}
                onPress={async () => {
                  try {
                    await emailMut.mutateAsync({
                      path: '/api/reports/daily-sales-email/send-now',
                      body: { hotelId, date: effTo },
                    });
                    Alert.alert('Email Sent', `Daily Sales Summary dispatched for ${effTo}.`);
                  } catch (err: any) {
                    Alert.alert('Email Notice', err?.message || 'Unable to send daily sales email.');
                  }
                }}
              >
                <Mail size={15} color={colors.gold} />
                <Text style={styles.darkBtnTxt}>Email Owner</Text>
              </TouchableOpacity>
            </View>

            <SectionCard title={`Collection Transactions (${rows.length})`}>
              {rows.length === 0 ? (
                <EmptyState title="No Collections in Period" subtitle="Select another date or record payments." />
              ) : (
                rows.map((r, idx) => (
                  <RecordCard
                    key={r.id || r.no || idx}
                    title={`${r.guestName || r.description || 'Payment'}${r.roomNumber ? ` • Rm ${r.roomNumber}` : ''}`}
                    subtitle={`Bill ${formatCurrency(r.grandTotal)} • Cash ${formatCurrency(r.cash)} • UPI ${formatCurrency(r.upi)} • Bank ${formatCurrency(r.icici)}`}
                    amount={formatCurrency(r.totalPayment ?? r.amount ?? r.collectedAmount)}
                    status={safeNum(r.balanceDue) > 0 ? `Due ${formatCurrency(r.balanceDue)}` : 'Settled'}
                  />
                ))
              )}
            </SectionCard>
          </>
        ) : null}

        {/* DAILY SALES */}
        {currentTab === 'daily-sales' ? (
          <SectionCard title="Daily Sales Summary">
            <KpiRail
              items={[
                { label: 'Invoices Count', value: String(state.invoices.length), tone: 'info' },
                { label: 'POS Orders', value: String(state.posOrders.length), tone: 'gold' },
                { label: 'Total Collected', value: formatCurrency(totalCollected), tone: 'success' },
              ]}
            />
            {emailSchedQ.data?.schedule ? (
              <Text style={styles.muted}>
                Auto Daily Email: {emailSchedQ.data.schedule.enabled ? `Enabled at ${emailSchedQ.data.schedule.sendTime}` : 'Disabled'}
              </Text>
            ) : null}
            {state.invoices.slice(0, 20).map((inv) => (
              <RecordCard
                key={inv.id}
                title={`${inv.invoiceNumber} • ${inv.guestName}`}
                subtitle={`Rm ${inv.roomNumber || '—'} • ${formatDateShort(inv.dateCreated || inv.date)}`}
                amount={formatCurrency(inv.finalAmount)}
                status={inv.isPaid ? 'Paid' : 'Pending'}
              />
            ))}
          </SectionCard>
        ) : null}

        {/* NIGHT AUDIT */}
        {currentTab === 'night-audit' ? (
          <SectionCard title="Night Audit & Close Business Day">
            <Text style={styles.muted}>
              Expected Closing Cash: {formatCurrency(safeNum(sheet.expectedClosingCash))} • In-House: {activeCheckins.length}
            </Text>
            <FormInput label="Physical Cash Counted (₹)" value={nightCash} onChangeText={setNightCash} keyboardType="numeric" />
            <FormInput label="Night Audit Notes" value={nightNotes} onChangeText={setNightNotes} multiline />
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={async () => {
                try {
                  await nightAuditMut.mutateAsync({
                    date: today,
                    openingCash: safeNum(sheet.openingBalance),
                    actualCash: safeNum(nightCash),
                    notes: nightNotes.trim(),
                  });
                  setNightCash('');
                  setNightNotes('');
                  Alert.alert('Night Audit Closed', `Business day ${today} finalized.`);
                } catch (err: any) {
                  Alert.alert('Night Audit Failed', err?.message || 'Could not close business day.');
                }
              }}
            >
              <Moon size={15} color={colors.espresso} />
              <Text style={styles.primaryBtnTxt}>Close Business Day (Night Audit)</Text>
            </TouchableOpacity>
          </SectionCard>
        ) : null}

        {/* ARRIVALS & DEPARTURES */}
        {currentTab === 'arrivals-departures' ? (
          <SectionCard title={`Arrivals & Departures (${state.bookings.length})`}>
            {state.bookings.slice(0, 30).map((b) => (
              <RecordCard
                key={b.id}
                title={`${b.guestName} • Rm ${b.roomNumber || 'TBA'}`}
                subtitle={`${formatDateShort(b.checkInDate)} → ${formatDateShort(b.checkOutDate)} • ${b.bookingSource || 'Direct'}`}
                amount={formatCurrency(b.totalPayable || b.bookingAmount)}
                status={b.status}
              />
            ))}
          </SectionCard>
        ) : null}

        {/* IN-HOUSE LIST */}
        {currentTab === 'in-house' ? (
          <SectionCard title={`In-House Guests (${activeCheckins.length})`}>
            {activeCheckins.length === 0 ? (
              <EmptyState title="No In-House Guests" />
            ) : (
              activeCheckins.map((c) => (
                <RecordCard
                  key={c.id}
                  title={`Rm ${c.roomNumber} • ${c.guestName}`}
                  subtitle={`GRC ${c.grcNumber || '—'} • ${formatDateShort(c.checkInDate)} → ${formatDateShort(c.checkOutDate)}`}
                  amount={formatCurrency(c.roomRate) + '/nt'}
                  status="Checked In"
                />
              ))
            )}
          </SectionCard>
        ) : null}

        {/* PENDING DUES */}
        {currentTab === 'pending-dues' ? (
          <SectionCard title={`Pending Dues (${pendingInvoices.length})`}>
            {pendingInvoices.length === 0 ? (
              <EmptyState title="Zero Pending Dues" subtitle="All active invoices are fully settled." />
            ) : (
              pendingInvoices.map((i) => (
                <RecordCard
                  key={i.id}
                  title={`${i.invoiceNumber} • ${i.guestName}`}
                  subtitle={`Rm ${i.roomNumber || '—'} • Total ${formatCurrency(i.finalAmount)}`}
                  amount={`Due ${formatCurrency(i.pendingAmount)}`}
                  status="Pending"
                />
              ))
            )}
          </SectionCard>
        ) : null}

        {/* GSTR-1 */}
        {currentTab === 'gstr1' ? (
          <SectionCard
            title={`GSTR-1 Tax Register (${gstInvoices.length})`}
            right={
              <TouchableOpacity onPress={exportGstr1Csv} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <FileSpreadsheet size={14} color={colors.goldDark} />
                <Text style={{ fontSize: 12, fontWeight: '700', color: colors.goldDark }}>Export CSV</Text>
              </TouchableOpacity>
            }
          >
            {gstInvoices.map((i) => (
              <RecordCard
                key={i.id}
                title={`${i.invoiceNumber} • ${i.guestName}`}
                subtitle={`${i.guestGstNumber || i.gstNumber || 'B2C'} • Taxable ${formatCurrency(i.taxableAmount || i.subtotal)}`}
                amount={`GST ${formatCurrency(i.gst || i.taxAmount)}`}
                status="GST"
              />
            ))}
          </SectionCard>
        ) : null}

        {/* POLICE SARAI / C-FORM */}
        {currentTab === 'police-cform' ? (
          <SectionCard title="Police Sarai & Foreign Guest C-Form Register">
            {state.checkins.slice(0, 30).map((c) => (
              <RecordCard
                key={c.id}
                title={`Rm ${c.roomNumber} • ${c.guestName}`}
                subtitle={`${c.nationality || 'Indian'} • ${c.idType || 'ID'}: ${c.idNumber || c.aadhaarNumber || '—'}`}
                status={c.isCFormRequired ? 'Form C' : 'Sarai'}
                details={[
                  { label: 'Address', value: c.address || '—' },
                  { label: 'Coming From', value: c.comingFrom || '—' },
                  { label: 'Going To', value: c.goingTo || '—' },
                  { label: 'Passport', value: c.cFormData?.passportNumber || '—' },
                ]}
              />
            ))}
          </SectionCard>
        ) : null}

        {/* OTA PAYOUTS */}
        {currentTab === 'ota-payouts' ? (
          <SectionCard title="OTA Channel Bookings & Payouts">
            {state.bookings
              .filter((b) =>
                ['makemytrip', 'goibibo', 'booking.com', 'agoda', 'expedia', 'ota'].some((k) =>
                  String(b.bookingSource || '').toLowerCase().includes(k)
                )
              )
              .map((b) => (
                <RecordCard
                  key={b.id}
                  title={`${b.bookingSource} • ${b.guestName}`}
                  subtitle={`${formatDateShort(b.checkInDate)} → ${formatDateShort(b.checkOutDate)}`}
                  amount={formatCurrency(b.totalPayable || b.bookingAmount)}
                  status={b.status}
                />
              ))}
          </SectionCard>
        ) : null}

        {/* WATER LOGS */}
        {currentTab === 'water-logs' ? (
          <SectionCard title={`Water Bottle Register (${state.waterBottles.length})`}>
            {state.waterBottles.map((w) => (
              <RecordCard
                key={w.id}
                title={`Rm ${w.roomNumber || '—'} • ${w.guestName || 'Guest'}`}
                subtitle={`Comp: ${w.complimentaryQty || 0} • Chargeable: ${w.chargeableQty || 0} • ${formatDateShort(w.date)}`}
                amount={formatCurrency(w.chargeAmount || w.amount)}
                status="Logged"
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
  content: { padding: 14, paddingBottom: 36 },
  hubCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 10,
  },
  hubCat: { fontSize: 10.5, fontWeight: '800', color: colors.goldDark, textTransform: 'uppercase' },
  hubTitle: { fontSize: 15, fontWeight: '800', color: colors.textPrimary, marginTop: 2 },
  hubDesc: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  hubOpen: { fontSize: 12.5, fontWeight: '800', color: colors.espresso, marginLeft: 8 },
  modeRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  modeChip: {
    flex: 1,
    height: 36,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeChipActive: { backgroundColor: colors.espresso, borderColor: colors.espresso },
  modeTxt: { fontSize: 12.5, fontWeight: '700', color: colors.textSecondary },
  modeTxtActive: { color: colors.gold },
  presetRow: { flexDirection: 'row', gap: 6, marginBottom: 10 },
  presetBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: radius.sm,
    backgroundColor: colors.goldSoft,
    alignItems: 'center',
  },
  presetTxt: { fontSize: 11, fontWeight: '800', color: colors.espresso },
  twoCol: { flexDirection: 'row', gap: 10 },
  actionRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.gold,
  },
  primaryBtnTxt: { fontSize: 13, fontWeight: '800', color: colors.espresso },
  darkBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.espresso,
  },
  darkBtnTxt: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  muted: { fontSize: 12.5, color: colors.textSecondary, marginBottom: 10 },
});

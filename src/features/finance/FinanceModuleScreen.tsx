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
import { Plus, CheckCircle2, Printer, ArrowLeftRight } from 'lucide-react-native';
import { colors, radius } from '../../theme/theme';
import { HotelProfile, PmsStateSnapshot } from '../../types/pms';
import { ModuleTabs, SubTabItem } from '../../shared/components/ModuleTabs';
import { KpiRail, SectionCard, EmptyState } from '../../shared/components/StateViews';
import { RecordCard } from '../../shared/components/RecordCard';
import { FormInput, ChipSelect } from '../../shared/components/FormInput';
import {
  addDaysIso,
  formatCurrency,
  formatDateShort,
  getTodayIso,
  safeNum,
} from '../../shared/utils/formatters';
import { useFinanceHubQuery } from '../../data/queries/usePmsQueries';
import {
  useApproveExpenseMutation,
  useCreateExpenseMutation,
  useDailyClosingMutation,
  useOwnerTransactionMutation,
  usePayExpenseMutation,
  useSyncPatchMutation,
} from '../../data/mutations/usePmsMutations';
import { printService } from '../../services/print.service';

interface FinanceModuleScreenProps {
  hotelId: string;
  hotel: HotelProfile | null;
  state: PmsStateSnapshot;
  activeSubTab: string;
  canApprove: boolean;
  isRefreshing: boolean;
  onRefresh: () => void;
  onSubTabChange: (tab: string) => void;
}

const EXPENSE_CATS = ['Housekeeping', 'Utilities', 'Kitchen / Groceries', 'Maintenance', 'Salary', 'Marketing', 'Taxes', 'Miscellaneous'];
const PAY_MODES = ['Cash', 'UPI', 'Bank Transfer', 'Card', 'Cheque'];

export function FinanceModuleScreen({
  hotelId,
  hotel,
  state,
  activeSubTab,
  canApprove,
  isRefreshing,
  onRefresh,
  onSubTabChange,
}: FinanceModuleScreenProps) {
  const today = getTodayIso();
  const [fromDate, setFromDate] = useState(addDaysIso(today, -30));
  const [toDate, setToDate] = useState(today);

  // Forms across the 12 Finance Hub subtabs
  const [expDesc, setExpDesc] = useState('');
  const [expCat, setExpCat] = useState(EXPENSE_CATS[0]);
  const [expVendor, setExpVendor] = useState('');
  const [expAmt, setExpAmt] = useState('');
  const [expMode, setExpMode] = useState('Cash');

  const [pettyType, setPettyType] = useState<'Cash Out' | 'Cash In'>('Cash Out');
  const [pettyDesc, setPettyDesc] = useState('');
  const [pettyAmt, setPettyAmt] = useState('');

  const [accName, setAccName] = useState('');
  const [accType, setAccType] = useState('Bank');
  const [accBal, setAccBal] = useState('');

  const [vParty, setVParty] = useState('');
  const [vAmt, setVAmt] = useState('');
  const [vMode, setVMode] = useState('Cash');
  const [vNarr, setVNarr] = useState('');

  const [ownerName, setOwnerName] = useState('');
  const [ownerType, setOwnerType] = useState('Drawing');
  const [ownerAmt, setOwnerAmt] = useState('');
  const [ownerMode, setOwnerMode] = useState('Bank Transfer');

  const [reimbStaff, setReimbStaff] = useState('');
  const [reimbDesc, setReimbDesc] = useState('');
  const [reimbAmt, setReimbAmt] = useState('');

  const [otherIncTitle, setOtherIncTitle] = useState('');
  const [otherIncAmt, setOtherIncAmt] = useState('');
  const [otherIncMode, setOtherIncMode] = useState('Cash');

  const [closingPhysical, setClosingPhysical] = useState('');
  const [closingNotes, setClosingNotes] = useState('');

  const hubQ = useFinanceHubQuery(hotelId, fromDate, toDate, today);
  const createExpenseMut = useCreateExpenseMutation(hotelId);
  const approveExpenseMut = useApproveExpenseMutation(hotelId);
  const payExpenseMut = usePayExpenseMutation(hotelId);
  const ownerTxMut = useOwnerTransactionMutation(hotelId);
  const dailyClosingMut = useDailyClosingMutation(hotelId, 'daily_closing');
  const syncMut = useSyncPatchMutation(hotelId);

  const tabs: SubTabItem[] = useMemo(
    () => [
      { id: 'overview', label: 'Finance Overview' },
      { id: 'income', label: 'Income Ledger' },
      { id: 'expenses', label: 'Expense Register', count: state.expenses.length },
      { id: 'petty-cash', label: 'Petty Cash', count: state.pettyCash.length },
      { id: 'cash-bank', label: 'Cash & Bank A/c', count: state.cashBankAccounts.length },
      { id: 'payment-vouchers', label: 'Payment Vouchers' },
      { id: 'receipt-vouchers', label: 'Receipt Vouchers' },
      { id: 'vendors', label: 'Vendor Payments', count: state.vendors.length },
      { id: 'owner-drawings', label: 'Owner / Director', count: state.ownerPayments.length },
      { id: 'reimbursements', label: 'Reimbursements', count: state.reimbursements.length },
      { id: 'shift-closing', label: 'Daily Shift Closing', count: state.dailyClosings.length },
      { id: 'pnl-gst', label: 'P&L & GST Summary' },
    ],
    [
      state.expenses.length,
      state.pettyCash.length,
      state.cashBankAccounts.length,
      state.vendors.length,
      state.ownerPayments.length,
      state.reimbursements.length,
      state.dailyClosings.length,
    ]
  );

  const currentTab = tabs.some((t) => t.id === activeSubTab) ? activeSubTab : 'overview';

  const summary = hubQ.data?.financialSummary || {};
  const dayFin = hubQ.data?.dayFinancials || {};
  const cashDrawer = hubQ.data?.cashDrawer || {};

  const totalRoomReceipts = useMemo(
    () =>
      state.invoices
        .filter((i) => i.invoiceStatus !== 'Superseded' && i.documentType !== 'CreditNote')
        .reduce((s, i) => s + safeNum(i.paidAmount), 0),
    [state.invoices]
  );
  const totalPosIncome = useMemo(
    () =>
      state.posOrders
        .filter((o) => o.status !== 'Cancelled')
        .reduce((s, o) => s + safeNum(o.grandTotal || o.totalAmount), 0),
    [state.posOrders]
  );
  const totalExpenses = useMemo(
    () => state.expenses.reduce((s, e) => s + safeNum(e.amount), 0),
    [state.expenses]
  );
  const totalGstCollected = useMemo(
    () =>
      state.invoices
        .filter((i) => i.invoiceStatus !== 'Superseded' && !i.isWithoutGst && i.documentType !== 'CreditNote')
        .reduce((s, i) => s + safeNum(i.gst || i.taxAmount), 0),
    [state.invoices]
  );

  const paymentVouchers = state.vouchers.filter((v) => v.voucherType === 'Payment');
  const receiptVouchers = state.vouchers.filter((v) => v.voucherType === 'Receipt');

  const handlePrintPnl = () => {
    const rev = safeNum(summary.totalRevenue, totalRoomReceipts + totalPosIncome);
    const exp = safeNum(summary.totalExpenses, totalExpenses);
    const html = `<html><body style="font-family:sans-serif;padding:24px;">
      <h2>${hotel?.name || 'DirectStay'} — P&L & GST Summary</h2>
      <p>Period: ${fromDate} to ${toDate}</p><hr/>
      <p><b>Total Revenue:</b> ${formatCurrency(rev)}</p>
      <p><b>Total Expenses:</b> ${formatCurrency(exp)}</p>
      <p><b>Net Operating Surplus:</b> ${formatCurrency(rev - exp)}</p>
      <p><b>Total GST Liability:</b> ${formatCurrency(totalGstCollected)} (CGST ${formatCurrency(totalGstCollected / 2)} + SGST ${formatCurrency(totalGstCollected / 2)})</p>
    </body></html>`;
    printService.printHtml(html, `PnL-${fromDate}-${toDate}`);
  };

  return (
    <View style={styles.container}>
      <ModuleTabs
        moduleTitle="Financial Hub"
        tabs={tabs}
        activeTabId={currentTab}
        onSelectTab={onSubTabChange}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing || hubQ.isFetching}
            onRefresh={() => {
              onRefresh();
              hubQ.refetch();
            }}
            tintColor={colors.gold}
          />
        }
      >
        {/* 1. FINANCE OVERVIEW */}
        {currentTab === 'overview' ? (
          <>
            <View style={styles.dateRow}>
              <View style={{ flex: 1 }}>
                <FormInput label="From" value={fromDate} onChangeText={setFromDate} placeholder="YYYY-MM-DD" />
              </View>
              <View style={{ flex: 1 }}>
                <FormInput label="To" value={toDate} onChangeText={setToDate} placeholder="YYYY-MM-DD" />
              </View>
            </View>

            <KpiRail
              items={[
                {
                  label: 'Total Revenue',
                  value: formatCurrency(safeNum(summary.totalRevenue, totalRoomReceipts + totalPosIncome)),
                  tone: 'success',
                },
                {
                  label: 'Total Expenses',
                  value: formatCurrency(safeNum(summary.totalExpenses, totalExpenses)),
                  tone: 'danger',
                },
                {
                  label: 'Net Surplus',
                  value: formatCurrency(
                    safeNum(summary.netProfit, totalRoomReceipts + totalPosIncome - totalExpenses)
                  ),
                  tone: 'gold',
                },
                {
                  label: 'Cash Drawer',
                  value: formatCurrency(safeNum(cashDrawer.expectedClosingCash ?? cashDrawer.currentBalance)),
                  tone: 'info',
                },
              ]}
            />

            <SectionCard title="Payment Mode Counters (Today)">
              <View style={styles.counterGrid}>
                {[
                  { k: 'Cash Collected', v: safeNum(dayFin.cashCollected ?? dayFin.cashIn) },
                  { k: 'UPI / QR', v: safeNum(dayFin.upiCollected ?? dayFin.upiIn) },
                  { k: 'Card / POS', v: safeNum(dayFin.cardCollected ?? dayFin.cardIn) },
                  { k: 'Bank / NEFT', v: safeNum(dayFin.bankCollected ?? dayFin.bankIn) },
                ].map((c) => (
                  <View key={c.k} style={styles.counterTile}>
                    <Text style={styles.counterK}>{c.k}</Text>
                    <Text style={styles.counterV}>{formatCurrency(c.v)}</Text>
                  </View>
                ))}
              </View>
            </SectionCard>

            <SectionCard title="Cash & Bank Balances">
              {state.cashBankAccounts.length === 0 ? (
                <Text style={styles.muted}>No bank/cash accounts configured yet. Add in Cash & Bank A/c.</Text>
              ) : (
                state.cashBankAccounts.map((a) => (
                  <View key={a.id} style={styles.rowLine}>
                    <View>
                      <Text style={styles.rowTitle}>{a.accountName}</Text>
                      <Text style={styles.rowSub}>{a.accountType} {a.bankName ? `• ${a.bankName}` : ''}</Text>
                    </View>
                    <Text style={styles.rowVal}>{formatCurrency(a.balance)}</Text>
                  </View>
                ))
              )}
            </SectionCard>
          </>
        ) : null}

        {/* 2. INCOME LEDGER & OTHER INCOME */}
        {currentTab === 'income' ? (
          <>
            <KpiRail
              items={[
                { label: 'Room Receipts', value: formatCurrency(totalRoomReceipts), tone: 'success' },
                { label: 'POS F&B Income', value: formatCurrency(totalPosIncome), tone: 'info' },
                { label: 'Other Income', value: String((state.otherIncome || []).length) + ' entries', tone: 'gold' },
              ]}
            />
            <SectionCard title="Record Other / Miscellaneous Income">
              <FormInput label="Source / Description" value={otherIncTitle} onChangeText={setOtherIncTitle} placeholder="Hall rent, parking, scrap..." />
              <FormInput label="Amount (₹)" value={otherIncAmt} onChangeText={setOtherIncAmt} keyboardType="numeric" />
              <ChipSelect label="Mode" options={PAY_MODES} value={otherIncMode} onChange={setOtherIncMode} />
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={async () => {
                  if (!otherIncTitle.trim() || safeNum(otherIncAmt) <= 0) return;
                  await syncMut.mutateAsync((raw) => ({
                    otherIncome: [
                      {
                        id: `INC-${Date.now()}`,
                        hotelId,
                        title: otherIncTitle.trim(),
                        amount: safeNum(otherIncAmt),
                        paymentMethod: otherIncMode,
                        date: today,
                      },
                      ...(Array.isArray(raw.otherIncome) ? raw.otherIncome : []),
                    ],
                  }));
                  setOtherIncTitle('');
                  setOtherIncAmt('');
                  Alert.alert('Income Logged', 'Other income saved.');
                }}
              >
                <Plus size={15} color={colors.espresso} />
                <Text style={styles.primaryBtnTxt}>Save Income Entry</Text>
              </TouchableOpacity>
            </SectionCard>
            {(state.otherIncome || []).map((inc: any) => (
              <RecordCard
                key={inc.id}
                title={inc.title || inc.description}
                subtitle={`${formatDateShort(inc.date)} • ${inc.paymentMethod || 'Cash'}`}
                amount={formatCurrency(inc.amount)}
                status="Received"
              />
            ))}
          </>
        ) : null}

        {/* 3. EXPENSE REGISTER */}
        {currentTab === 'expenses' ? (
          <>
            <SectionCard title="Record Hotel Expense">
              <FormInput label="Description" required value={expDesc} onChangeText={setExpDesc} placeholder="Electricity bill, vegetables, laundry soap..." />
              <ChipSelect label="Category" options={EXPENSE_CATS} value={expCat} onChange={setExpCat} />
              <View style={styles.dateRow}>
                <View style={{ flex: 1 }}>
                  <FormInput label="Vendor Name" value={expVendor} onChangeText={setExpVendor} />
                </View>
                <View style={{ flex: 1 }}>
                  <FormInput label="Amount (₹)" required value={expAmt} onChangeText={setExpAmt} keyboardType="numeric" />
                </View>
              </View>
              <ChipSelect label="Payment Mode" options={PAY_MODES} value={expMode} onChange={setExpMode} />
              <TouchableOpacity
                style={styles.primaryBtn}
                disabled={createExpenseMut.isPending}
                onPress={async () => {
                  if (!expDesc.trim() || safeNum(expAmt) <= 0) return;
                  try {
                    await createExpenseMut.mutateAsync({
                      category: expCat,
                      vendorName: expVendor.trim(),
                      description: expDesc.trim(),
                      amount: safeNum(expAmt),
                      paymentMethod: expMode,
                      date: today,
                    });
                    setExpDesc('');
                    setExpVendor('');
                    setExpAmt('');
                    Alert.alert('Expense Saved', 'Recorded in authoritative Expense Register.');
                  } catch (err: any) {
                    Alert.alert('Error', err?.message || 'Unable to save expense.');
                  }
                }}
              >
                <Plus size={15} color={colors.espresso} />
                <Text style={styles.primaryBtnTxt}>Save Expense</Text>
              </TouchableOpacity>
            </SectionCard>

            {state.expenses.length === 0 ? (
              <EmptyState title="No Expenses Recorded" />
            ) : (
              state.expenses.map((exp) => (
                <RecordCard
                  key={exp.id}
                  title={exp.description || exp.title || exp.category}
                  subtitle={`${exp.category} • ${exp.vendorName || 'Direct'} • ${formatDateShort(exp.date)}`}
                  amount={formatCurrency(exp.amount)}
                  status={exp.approvalStatus || 'Pending'}
                  actions={
                    canApprove
                      ? [
                          ...(exp.approvalStatus !== 'Approved'
                            ? [
                                {
                                  label: 'Approve',
                                  variant: 'primary' as const,
                                  onPress: () =>
                                    approveExpenseMut.mutate({ expenseId: exp.id, decision: 'Approved' }),
                                },
                              ]
                            : []),
                          {
                            label: 'Mark Paid',
                            variant: 'dark' as const,
                            onPress: () =>
                              payExpenseMut.mutate({
                                expenseId: exp.id,
                                amount: exp.amount,
                                paymentMethod: exp.paymentMethod || 'Cash',
                              }),
                          },
                        ]
                      : []
                  }
                />
              ))
            )}
          </>
        ) : null}

        {/* 4. PETTY CASH */}
        {currentTab === 'petty-cash' ? (
          <>
            <SectionCard title="Petty Cash Entry (Spend / Replenish)">
              <ChipSelect
                label="Type"
                options={['Cash Out', 'Cash In']}
                value={pettyType}
                onChange={(v) => setPettyType(v as any)}
              />
              <FormInput label="Description" value={pettyDesc} onChangeText={setPettyDesc} placeholder="Tea/snacks, courier, auto fare..." />
              <FormInput label="Amount (₹)" value={pettyAmt} onChangeText={setPettyAmt} keyboardType="numeric" />
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={async () => {
                  if (!pettyDesc.trim() || safeNum(pettyAmt) <= 0) return;
                  await syncMut.mutateAsync((raw) => ({
                    pettyCash: [
                      {
                        id: `PC-${Date.now()}`,
                        hotelId,
                        type: pettyType,
                        description: pettyDesc.trim(),
                        amount: safeNum(pettyAmt),
                        date: today,
                      },
                      ...(Array.isArray(raw.pettyCash) ? raw.pettyCash : []),
                    ],
                  }));
                  setPettyDesc('');
                  setPettyAmt('');
                }}
              >
                <Text style={styles.primaryBtnTxt}>Record Petty Cash</Text>
              </TouchableOpacity>
            </SectionCard>
            {state.pettyCash.map((pc) => (
              <RecordCard
                key={pc.id}
                title={pc.description}
                subtitle={formatDateShort(pc.date)}
                amount={formatCurrency(pc.amount)}
                status={pc.type}
              />
            ))}
          </>
        ) : null}

        {/* 5. CASH & BANK ACCOUNTS */}
        {currentTab === 'cash-bank' ? (
          <>
            <SectionCard title="Add Cash / Bank Account">
              <FormInput label="Account Name" value={accName} onChangeText={setAccName} placeholder="HDFC Current A/c / Front Desk Cash" />
              <ChipSelect label="Type" options={['Bank', 'Cash', 'UPI Wallet']} value={accType} onChange={setAccType} />
              <FormInput label="Opening Balance (₹)" value={accBal} onChangeText={setAccBal} keyboardType="numeric" />
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={async () => {
                  if (!accName.trim()) return;
                  await syncMut.mutateAsync((raw) => ({
                    cashBankAccounts: [
                      {
                        id: `ACC-${Date.now()}`,
                        hotelId,
                        accountName: accName.trim(),
                        accountType: accType,
                        balance: safeNum(accBal),
                      },
                      ...(Array.isArray(raw.cashBankAccounts) ? raw.cashBankAccounts : []),
                    ],
                  }));
                  setAccName('');
                  setAccBal('');
                }}
              >
                <ArrowLeftRight size={15} color={colors.espresso} />
                <Text style={styles.primaryBtnTxt}>Save Account</Text>
              </TouchableOpacity>
            </SectionCard>
            {state.cashBankAccounts.map((acc) => (
              <RecordCard
                key={acc.id}
                title={acc.accountName}
                subtitle={acc.accountType}
                amount={formatCurrency(acc.balance)}
                status="Active"
              />
            ))}
          </>
        ) : null}

        {/* 6 & 7. PAYMENT / RECEIPT VOUCHERS */}
        {(currentTab === 'payment-vouchers' || currentTab === 'receipt-vouchers') ? (
          <>
            <SectionCard
              title={currentTab === 'payment-vouchers' ? 'Create Payment Voucher' : 'Create Receipt Voucher'}
            >
              <FormInput label="Party / Payee Name" value={vParty} onChangeText={setVParty} />
              <FormInput label="Amount (₹)" value={vAmt} onChangeText={setVAmt} keyboardType="numeric" />
              <ChipSelect label="Mode" options={PAY_MODES} value={vMode} onChange={setVMode} />
              <FormInput label="Narration" value={vNarr} onChangeText={setVNarr} />
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={async () => {
                  if (!vParty.trim() || safeNum(vAmt) <= 0) return;
                  const type = currentTab === 'payment-vouchers' ? 'Payment' : 'Receipt';
                  await syncMut.mutateAsync((raw) => ({
                    vouchers: [
                      {
                        id: `VCH-${Date.now()}`,
                        hotelId,
                        voucherNo: `${type === 'Payment' ? 'PV' : 'RV'}-${String(Date.now()).slice(-5)}`,
                        voucherType: type,
                        partyName: vParty.trim(),
                        amount: safeNum(vAmt),
                        paymentMode: vMode,
                        narration: vNarr.trim(),
                        date: today,
                      },
                      ...(Array.isArray(raw.vouchers) ? raw.vouchers : []),
                    ],
                  }));
                  setVParty('');
                  setVAmt('');
                  setVNarr('');
                }}
              >
                <Text style={styles.primaryBtnTxt}>Issue Voucher</Text>
              </TouchableOpacity>
            </SectionCard>
            {(currentTab === 'payment-vouchers' ? paymentVouchers : receiptVouchers).map((v) => (
              <RecordCard
                key={v.id}
                title={`${v.voucherNo} • ${v.partyName}`}
                subtitle={`${formatDateShort(v.date)} • ${v.paymentMode} • ${v.narration || ''}`}
                amount={formatCurrency(v.amount)}
                status={v.voucherType}
              />
            ))}
          </>
        ) : null}

        {/* 8. VENDOR PAYMENTS */}
        {currentTab === 'vendors' ? (
          <>
            {state.vendors.length === 0 ? (
              <EmptyState title="No Vendors Configured" subtitle="Add suppliers under Inventory → Suppliers." />
            ) : (
              state.vendors.map((v) => (
                <RecordCard
                  key={v.id}
                  title={v.name}
                  subtitle={`${v.category || 'Supplier'} • ${v.phone || ''}`}
                  amount={formatCurrency(v.pendingBalance)}
                  status={safeNum(v.pendingBalance) > 0 ? 'Pending' : 'Paid'}
                />
              ))
            )}
          </>
        ) : null}

        {/* 9. OWNER / DIRECTOR TRANSACTIONS */}
        {currentTab === 'owner-drawings' ? (
          <>
            <SectionCard title="Record Owner Drawing / Capital Injection">
              <FormInput label="Owner / Director Name" value={ownerName} onChangeText={setOwnerName} />
              <ChipSelect label="Type" options={['Drawing', 'Capital Injection', 'Dividend']} value={ownerType} onChange={setOwnerType} />
              <FormInput label="Amount (₹)" value={ownerAmt} onChangeText={setOwnerAmt} keyboardType="numeric" />
              <ChipSelect label="Mode" options={PAY_MODES} value={ownerMode} onChange={setOwnerMode} />
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={async () => {
                  if (!ownerName.trim() || safeNum(ownerAmt) <= 0) return;
                  try {
                    await ownerTxMut.mutateAsync({
                      directorName: ownerName.trim(),
                      type: ownerType,
                      amount: safeNum(ownerAmt),
                      paymentMethod: ownerMode,
                      date: today,
                    });
                    setOwnerName('');
                    setOwnerAmt('');
                    Alert.alert('Recorded', 'Owner transaction saved.');
                  } catch (err: any) {
                    Alert.alert('Error', err?.message || 'Unable to save owner transaction.');
                  }
                }}
              >
                <Text style={styles.primaryBtnTxt}>Save Owner Transaction</Text>
              </TouchableOpacity>
            </SectionCard>
            {state.ownerPayments.map((op: any) => (
              <RecordCard
                key={op.id}
                title={`${op.directorName || op.ownerName || 'Owner'} • ${op.type}`}
                subtitle={`${formatDateShort(op.date)} • ${op.paymentMethod || 'Bank'}`}
                amount={formatCurrency(op.amount)}
                status={op.type}
              />
            ))}
          </>
        ) : null}

        {/* 10. STAFF REIMBURSEMENTS */}
        {currentTab === 'reimbursements' ? (
          <>
            <SectionCard title="Submit Staff Reimbursement">
              <FormInput label="Staff Member" value={reimbStaff} onChangeText={setReimbStaff} />
              <FormInput label="Expense Purpose" value={reimbDesc} onChangeText={setReimbDesc} />
              <FormInput label="Amount (₹)" value={reimbAmt} onChangeText={setReimbAmt} keyboardType="numeric" />
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={async () => {
                  if (!reimbStaff.trim() || safeNum(reimbAmt) <= 0) return;
                  await syncMut.mutateAsync((raw) => ({
                    reimbursements: [
                      {
                        id: `RMB-${Date.now()}`,
                        hotelId,
                        staffName: reimbStaff.trim(),
                        description: reimbDesc.trim(),
                        amount: safeNum(reimbAmt),
                        status: 'Pending',
                        date: today,
                      },
                      ...(Array.isArray(raw.reimbursements) ? raw.reimbursements : []),
                    ],
                  }));
                  setReimbStaff('');
                  setReimbDesc('');
                  setReimbAmt('');
                }}
              >
                <Text style={styles.primaryBtnTxt}>Submit Claim</Text>
              </TouchableOpacity>
            </SectionCard>
            {state.reimbursements.map((r: any) => (
              <RecordCard
                key={r.id}
                title={r.staffName || 'Staff Claim'}
                subtitle={`${r.description || ''} • ${formatDateShort(r.date)}`}
                amount={formatCurrency(r.amount)}
                status={r.status || 'Pending'}
              />
            ))}
          </>
        ) : null}

        {/* 11. DAILY SHIFT CLOSING */}
        {currentTab === 'shift-closing' ? (
          <>
            <SectionCard title="Close Daily Cash Shift (Authoritative)">
              <Text style={styles.muted}>
                Expected Closing Cash: {formatCurrency(safeNum(cashDrawer.expectedClosingCash))}
              </Text>
              <FormInput
                label="Physical Cash Counted (₹)"
                value={closingPhysical}
                onChangeText={setClosingPhysical}
                keyboardType="numeric"
              />
              <FormInput label="Handover Remarks" value={closingNotes} onChangeText={setClosingNotes} multiline />
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={async () => {
                  try {
                    await dailyClosingMut.mutateAsync({
                      date: today,
                      openingCash: safeNum(cashDrawer.openingBalance),
                      actualCash: safeNum(closingPhysical),
                      notes: closingNotes.trim(),
                    });
                    setClosingPhysical('');
                    setClosingNotes('');
                    Alert.alert('Shift Closed', 'Daily closing saved & audited.');
                  } catch (err: any) {
                    Alert.alert('Closing Error', err?.message || 'Unable to close shift.');
                  }
                }}
              >
                <CheckCircle2 size={15} color={colors.espresso} />
                <Text style={styles.primaryBtnTxt}>Finalize Daily Shift Closing</Text>
              </TouchableOpacity>
            </SectionCard>
            {state.dailyClosings.map((dc) => (
              <RecordCard
                key={dc.id}
                title={`Closing • ${formatDateShort(dc.date)}`}
                subtitle={`By ${dc.closedBy || 'Desk'} • ${dc.notes || ''}`}
                amount={formatCurrency(dc.closingCash)}
                status="Closed"
              />
            ))}
          </>
        ) : null}

        {/* 12. P&L & GST SUMMARY */}
        {currentTab === 'pnl-gst' ? (
          <SectionCard
            title="Profit & Loss + GST Liability"
            right={
              <TouchableOpacity onPress={handlePrintPnl} style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}>
                <Printer size={14} color={colors.goldDark} />
                <Text style={{ fontSize: 12, fontWeight: '700', color: colors.goldDark }}>Print PDF</Text>
              </TouchableOpacity>
            }
          >
            <View style={styles.rowLine}>
              <Text style={styles.rowTitle}>Room Receipts</Text>
              <Text style={styles.rowVal}>{formatCurrency(totalRoomReceipts)}</Text>
            </View>
            <View style={styles.rowLine}>
              <Text style={styles.rowTitle}>POS / F&B Income</Text>
              <Text style={styles.rowVal}>{formatCurrency(totalPosIncome)}</Text>
            </View>
            <View style={styles.rowLine}>
              <Text style={styles.rowTitle}>Operating Expenses</Text>
              <Text style={[styles.rowVal, { color: colors.danger }]}>-{formatCurrency(totalExpenses)}</Text>
            </View>
            <View style={styles.rowLine}>
              <Text style={styles.rowTitle}>Net Operating Surplus</Text>
              <Text style={[styles.rowVal, { color: colors.success }]}>
                {formatCurrency(totalRoomReceipts + totalPosIncome - totalExpenses)}
              </Text>
            </View>
            <View style={styles.rowLine}>
              <Text style={styles.rowTitle}>CGST Output</Text>
              <Text style={styles.rowVal}>{formatCurrency(totalGstCollected / 2)}</Text>
            </View>
            <View style={styles.rowLine}>
              <Text style={styles.rowTitle}>SGST Output</Text>
              <Text style={styles.rowVal}>{formatCurrency(totalGstCollected / 2)}</Text>
            </View>
          </SectionCard>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 14, paddingBottom: 36 },
  dateRow: { flexDirection: 'row', gap: 10 },
  counterGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  counterTile: {
    width: '48%',
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: 10,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  counterK: { fontSize: 11, fontWeight: '700', color: colors.textSecondary },
  counterV: { fontSize: 15, fontWeight: '900', color: colors.textPrimary, marginTop: 3 },
  rowLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  rowTitle: { fontSize: 13.5, fontWeight: '700', color: colors.textPrimary },
  rowSub: { fontSize: 11, color: colors.textMuted, marginTop: 1 },
  rowVal: { fontSize: 14, fontWeight: '800', color: colors.textPrimary },
  muted: { fontSize: 12.5, color: colors.textSecondary, marginBottom: 10 },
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

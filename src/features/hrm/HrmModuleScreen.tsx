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
import { UserPlus, Mail, ShieldCheck, CheckCircle2 } from 'lucide-react-native';
import { colors, radius } from '../../theme/theme';
import { HotelProfile, PmsStateSnapshot, StaffMember } from '../../types/pms';
import { ModuleTabs, SubTabItem } from '../../shared/components/ModuleTabs';
import { KpiRail, SectionCard, EmptyState } from '../../shared/components/StateViews';
import { RecordCard } from '../../shared/components/RecordCard';
import { FormInput, ChipSelect } from '../../shared/components/FormInput';
import { formatCurrency, getTodayIso, safeNum } from '../../shared/utils/formatters';
import { useEmailDispatchMutation, useSyncPatchMutation } from '../../data/mutations/usePmsMutations';
import { printService } from '../../services/print.service';

interface HrmModuleScreenProps {
  hotelId: string;
  hotel: HotelProfile | null;
  state: PmsStateSnapshot;
  activeSubTab: string;
  isRefreshing: boolean;
  onRefresh: () => void;
  onSubTabChange: (tab: string) => void;
}

const RBAC_MODULES = [
  'dashboard',
  'stay-overview',
  'front-office',
  'pos',
  'billing',
  'finance',
  'reports',
  'guests',
  'rooms',
  'housekeeping',
  'inventory',
  'hrm',
  'ota',
  'booking-engine',
  'audit-logs',
  'settings',
];

export function HrmModuleScreen({
  hotelId,
  hotel,
  state,
  activeSubTab,
  isRefreshing,
  onRefresh,
  onSubTabChange,
}: HrmModuleScreenProps) {
  const today = getTodayIso();
  const [name, setName] = useState('');
  const [role, setRole] = useState('Receptionist');
  const [dept, setDept] = useState('Front Office');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [salary, setSalary] = useState('15000');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [shift, setShift] = useState('Morning (8AM - 4PM)');
  const [selectedRbac, setSelectedRbac] = useState<string[]>([
    'dashboard',
    'front-office',
    'stay-overview',
    'guests',
    'housekeeping',
  ]);

  const syncMut = useSyncPatchMutation(hotelId);
  const emailMut = useEmailDispatchMutation();

  const tabs: SubTabItem[] = useMemo(
    () => [
      { id: 'directory', label: 'Staff Directory', count: state.staff.length },
      { id: 'onboard', label: 'Add Staff' },
      { id: 'roles', label: 'Roles & RBAC' },
      { id: 'attendance', label: 'Attendance' },
      { id: 'payroll', label: 'Payroll' },
      { id: 'roster', label: 'Shift Roster' },
      { id: 'leaves', label: 'Leaves' },
    ],
    [state.staff.length]
  );

  const currentTab = tabs.some((t) => t.id === activeSubTab) ? activeSubTab : 'directory';

  const markAttendance = async (staffId: string, status: 'Present' | 'Half-Day' | 'Absent') => {
    await syncMut.mutateAsync((raw) => ({
      staff: (raw.staff || []).map((s: any) =>
        s.id === staffId
          ? { ...s, attendanceHistory: { ...(s.attendanceHistory || {}), [today]: status } }
          : s
      ),
    }));
  };

  const sendStaffCredentials = async (s: StaffMember) => {
    if (!s.email) {
      if (s.mobile) {
        printService.openWhatsApp(
          s.mobile,
          `Welcome to ${hotel?.name || 'DirectStay'}!\nUsername: ${s.username || s.name}\nRole: ${s.role || s.designation}`
        );
      }
      return;
    }
    try {
      await emailMut.mutateAsync({
        path: '/api/email/staff-credentials',
        body: {
          recipientEmail: s.email,
          hotelId,
          hotelName: hotel?.name,
          staffName: s.name,
          role: s.role || s.designation,
          department: s.department,
          shift: s.shiftTiming,
          username: s.username,
          password: s.plainPassword || '(set by admin)',
        },
      });
      Alert.alert('Credentials Sent', `Dispatched to ${s.email}.`);
    } catch (err: any) {
      Alert.alert('Email Error', err?.message || 'Unable to email credentials.');
    }
  };

  const sendPayslipEmail = async (s: StaffMember) => {
    if (!s.email) {
      Alert.alert('Missing Email', 'Add staff email to send payslip.');
      return;
    }
    try {
      await emailMut.mutateAsync({
        path: '/api/email/salary-payslip',
        body: {
          recipientEmail: s.email,
          hotelId,
          hotelName: hotel?.name,
          staffName: s.name,
          role: s.role || s.designation,
          month: today.slice(0, 7),
          baseSalary: safeNum(s.salary),
          allowances: 0,
          deductions: 0,
          netAmount: safeNum(s.salary),
          paymentMethod: 'Bank Transfer',
          paidDate: today,
        },
      });
      Alert.alert('Payslip Sent', `Payslip emailed to ${s.email}.`);
    } catch (err: any) {
      Alert.alert('Payslip Error', err?.message || 'Could not email payslip.');
    }
  };

  const totalMonthlyPayroll = state.staff.reduce((s, st) => s + safeNum(st.salary), 0);

  return (
    <View style={styles.container}>
      <ModuleTabs
        moduleTitle="HRM, Staff & RBAC"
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
            { label: 'Total Staff', value: String(state.staff.length), tone: 'info' },
            {
              label: 'Present Today',
              value: String(state.staff.filter((s) => s.attendanceHistory?.[today] === 'Present').length),
              tone: 'success',
            },
            { label: 'Monthly Payroll', value: formatCurrency(totalMonthlyPayroll), tone: 'gold' },
          ]}
        />

        {currentTab === 'directory' ? (
          state.staff.length === 0 ? (
            <EmptyState title="No Staff Members" actionLabel="Onboard Staff" onAction={() => onSubTabChange('onboard')} />
          ) : (
            state.staff.map((s) => (
              <RecordCard
                key={s.id}
                title={`${s.name} • ${s.role || s.designation || 'Staff'}`}
                subtitle={`${s.department} • ${s.mobile || '—'} • @${s.username || 'no-login'}`}
                amount={formatCurrency(s.salary)}
                status={s.status || 'Active'}
                details={[
                  { label: 'Shift', value: s.shiftTiming || 'General' },
                  { label: 'Modules', value: `${s.allowedModules?.length || 'Role default'}` },
                ]}
                actions={[
                  { label: 'Send Login', variant: 'primary', onPress: () => sendStaffCredentials(s) },
                  { label: 'Email Payslip', variant: 'outline', onPress: () => sendPayslipEmail(s) },
                ]}
              />
            ))
          )
        ) : null}

        {currentTab === 'onboard' ? (
          <SectionCard title="Onboard Staff Member & Assign Portal Access">
            <FormInput label="Full Name" required value={name} onChangeText={setName} />
            <ChipSelect
              label="Role"
              options={['Manager', 'Receptionist', 'Accountant', 'Housekeeping', 'POS / Kitchen']}
              value={role}
              onChange={setRole}
            />
            <FormInput label="Department" value={dept} onChangeText={setDept} />
            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <FormInput label="Mobile" value={mobile} onChangeText={setMobile} keyboardType="phone-pad" />
              </View>
              <View style={{ flex: 1 }}>
                <FormInput label="Monthly Salary (₹)" value={salary} onChangeText={setSalary} keyboardType="numeric" />
              </View>
            </View>
            <FormInput label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <FormInput label="Login Username" value={username} onChangeText={setUsername} autoCapitalize="none" />
              </View>
              <View style={{ flex: 1 }}>
                <FormInput label="Login Password" value={password} onChangeText={setPassword} secureTextEntry />
              </View>
            </View>
            <ChipSelect
              label="Shift Timing"
              options={['Morning (8AM - 4PM)', 'Evening (4PM - 12AM)', 'Night (12AM - 8AM)', 'General']}
              value={shift}
              onChange={setShift}
            />

            <Text style={styles.subLbl}>Allowed Modules (16-Module RBAC)</Text>
            <View style={styles.rbacWrap}>
              {RBAC_MODULES.map((m) => {
                const on = selectedRbac.includes(m);
                return (
                  <TouchableOpacity
                    key={m}
                    style={[styles.rbacChip, on && styles.rbacChipOn]}
                    onPress={() =>
                      setSelectedRbac((prev) =>
                        prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]
                      )
                    }
                  >
                    <Text style={[styles.rbacTxt, on && styles.rbacTxtOn]}>{m}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={async () => {
                if (!name.trim()) return;
                await syncMut.mutateAsync((raw) => ({
                  staff: [
                    {
                      id: `STF-${Date.now()}`,
                      hotelId,
                      name: name.trim(),
                      role,
                      designation: role,
                      department: dept,
                      mobile: mobile.trim(),
                      email: email.trim(),
                      salary: safeNum(salary),
                      username: username.trim() || undefined,
                      plainPassword: password || undefined,
                      password: password || undefined,
                      shiftTiming: shift,
                      allowedModules: selectedRbac,
                      status: 'Active',
                    },
                    ...(Array.isArray(raw.staff) ? raw.staff : []),
                  ],
                }));
                setName('');
                setMobile('');
                setEmail('');
                setUsername('');
                setPassword('');
                Alert.alert('Staff Onboarded', 'Account & RBAC permissions saved.');
                onSubTabChange('directory');
              }}
            >
              <UserPlus size={15} color={colors.espresso} />
              <Text style={styles.primaryBtnTxt}>Save Staff & Permissions</Text>
            </TouchableOpacity>
          </SectionCard>
        ) : null}

        {currentTab === 'roles' ? (
          <SectionCard title="16-Module RBAC Matrix">
            <Text style={styles.muted}>
              Admin & Owner accounts have full access across all 16 modules. Staff members inherit their assigned allowedModules below.
            </Text>
            {state.staff.map((s) => (
              <RecordCard
                key={s.id}
                title={`${s.name} (${s.role || s.designation || 'Staff'})`}
                subtitle={(s.allowedModules || ['Role Default']).join(', ')}
                status={s.status || 'Active'}
              />
            ))}
          </SectionCard>
        ) : null}

        {currentTab === 'attendance' ? (
          <SectionCard title={`Daily Attendance (${today})`}>
            {state.staff.map((s) => {
              const att = s.attendanceHistory?.[today] || 'Unmarked';
              return (
                <RecordCard
                  key={s.id}
                  title={s.name}
                  subtitle={`${s.department} • ${s.shiftTiming || 'General'}`}
                  status={att}
                  actions={[
                    { label: 'Present', variant: 'primary', onPress: () => markAttendance(s.id, 'Present') },
                    { label: 'Half-Day', variant: 'outline', onPress: () => markAttendance(s.id, 'Half-Day') },
                    { label: 'Absent', variant: 'danger', onPress: () => markAttendance(s.id, 'Absent') },
                  ]}
                />
              );
            })}
          </SectionCard>
        ) : null}

        {currentTab === 'payroll' ? (
          <SectionCard title="Monthly Payroll & Payslip Dispatch">
            {state.staff.map((s) => (
              <RecordCard
                key={s.id}
                title={s.name}
                subtitle={`${s.role || s.designation || 'Staff'} • ${s.email || 'No email'}`}
                amount={formatCurrency(s.salary)}
                actions={[{ label: 'Email Payslip', variant: 'primary', onPress: () => sendPayslipEmail(s) }]}
              />
            ))}
          </SectionCard>
        ) : null}

        {currentTab === 'roster' ? (
          <SectionCard title="Shift Roster">
            {state.staff.map((s) => (
              <RecordCard
                key={s.id}
                title={s.name}
                subtitle={`${s.department} • ${s.role || 'Staff'}`}
                status={s.shiftTiming || 'General'}
              />
            ))}
          </SectionCard>
        ) : null}

        {currentTab === 'leaves' ? (
          <SectionCard title="Staff Leave Requests">
            {state.staff.every((s) => !s.leaveHistory || s.leaveHistory.length === 0) ? (
              <EmptyState title="No Leave Requests" subtitle="Submitted staff leave requests appear here." />
            ) : (
              state.staff.flatMap((s) =>
                (s.leaveHistory || []).map((lv) => (
                  <RecordCard
                    key={lv.id}
                    title={`${s.name} • ${lv.date}`}
                    subtitle={lv.reason}
                    status={lv.status}
                  />
                ))
              )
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
  twoCol: { flexDirection: 'row', gap: 10 },
  subLbl: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, marginBottom: 8 },
  rbacWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 14 },
  rbacChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rbacChipOn: { backgroundColor: colors.espresso, borderColor: colors.espresso },
  rbacTxt: { fontSize: 11, fontWeight: '700', color: colors.textSecondary },
  rbacTxtOn: { color: colors.gold },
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
  muted: { fontSize: 12.5, color: colors.textSecondary, marginBottom: 10 },
});

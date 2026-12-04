import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  RefreshControl,
} from 'react-native';
import { Save, CreditCard, ShieldCheck, LogOut } from 'lucide-react-native';
import { colors, radius } from '../../theme/theme';
import { AdminSession, HotelProfile, PmsStateSnapshot } from '../../types/pms';
import { ModuleTabs, SubTabItem } from '../../shared/components/ModuleTabs';
import { SectionCard } from '../../shared/components/StateViews';
import { RecordCard } from '../../shared/components/RecordCard';
import { FormInput, ChipSelect } from '../../shared/components/FormInput';
import { formatDateShort, safeNum } from '../../shared/utils/formatters';
import { useInvoiceNumberingQuery } from '../../data/queries/usePmsQueries';
import {
  useInvoiceNumberingMutation,
  useSubscriptionRenewMutation,
  useSyncPatchMutation,
} from '../../data/mutations/usePmsMutations';
import { isFullAdminRole } from '../auth/rbac';
import { useAuth } from '../auth/AuthContext';
import { API_ENVIRONMENTS, ApiEnvironment } from '../../config/env';

interface SettingsModuleScreenProps {
  hotelId: string;
  session: AdminSession;
  hotel: HotelProfile | null;
  state: PmsStateSnapshot;
  activeSubTab: string;
  isRefreshing: boolean;
  onRefresh: () => void;
  onSubTabChange: (tab: string) => void;
}

export function SettingsModuleScreen({
  hotelId,
  session,
  hotel,
  state,
  activeSubTab,
  isRefreshing,
  onRefresh,
  onSubTabChange,
}: SettingsModuleScreenProps) {
  const { apiEnv, setApiEnv, logout } = useAuth();
  const isAdmin = isFullAdminRole(session.role, session.rawRole);

  const [hotelName, setHotelName] = useState(hotel?.name || '');
  const [address, setAddress] = useState(hotel?.address || '');
  const [phone, setPhone] = useState(hotel?.phoneNumber || hotel?.phone || '');
  const [email, setEmail] = useState(hotel?.emailAddress || hotel?.email || '');
  const [gstNumber, setGstNumber] = useState(hotel?.gstNumber || '');
  const [checkInTime, setCheckInTime] = useState(hotel?.checkInTime || '12:00');
  const [checkOutTime, setCheckOutTime] = useState(hotel?.checkOutTime || '11:00');
  const [waterRate, setWaterRate] = useState(String(safeNum(hotel?.waterBottleRate, 20)));
  const [isGstEnabled, setIsGstEnabled] = useState(hotel?.isGstEnabled !== false);
  const [roomGstRate, setRoomGstRate] = useState(String(safeNum(hotel?.roomGstRate ?? hotel?.defaultGstRate, 12)));
  const [foodGstRate, setFoodGstRate] = useState(String(safeNum(hotel?.foodGstRate, 5)));
  const [upiId, setUpiId] = useState(hotel?.upiId || '');
  const [upiPayee, setUpiPayee] = useState(hotel?.upiPayeeName || hotel?.name || '');
  const [waTemplate, setWaTemplate] = useState(
    hotel?.whatsappTemplate || 'Namaste {guestName}, thank you for staying at {hotelName}!'
  );

  // Dynamic Invoice Numbering
  const invNumQ = useInvoiceNumberingQuery(hotelId);
  const invNumMut = useInvoiceNumberingMutation(hotelId);
  const [gstPrefix, setGstPrefix] = useState('INV');
  const [nonGstPrefix, setNonGstPrefix] = useState('BOS');
  const [gstStartNo, setGstStartNo] = useState('1');
  const [nonGstStartNo, setNonGstStartNo] = useState('1');

  // Coupons
  const [couponCode, setCouponCode] = useState('');
  const [couponPct, setCouponPct] = useState('10');

  // Subscription renewal
  const [renewPlan, setRenewPlan] = useState('Monthly');
  const [utrNumber, setUtrNumber] = useState('');
  const renewMut = useSubscriptionRenewMutation(hotelId);
  const syncMut = useSyncPatchMutation(hotelId);

  useEffect(() => {
    if (invNumQ.data?.settings) {
      setGstPrefix(invNumQ.data.settings.gstPrefix || 'INV');
      setNonGstPrefix(invNumQ.data.settings.nonGstPrefix || 'BOS');
      setGstStartNo(String(invNumQ.data.settings.gstStartingNumber || 1));
      setNonGstStartNo(String(invNumQ.data.settings.nonGstStartingNumber || 1));
    }
  }, [invNumQ.data]);

  const tabs: SubTabItem[] = useMemo(
    () =>
      isAdmin
        ? [
            { id: 'master', label: 'Master Setup' },
            { id: 'tax-numbering', label: 'Tax & Invoice #' },
            { id: 'payments', label: 'Payment & UPI' },
            { id: 'whatsapp', label: 'WhatsApp' },
            { id: 'coupons', label: 'Coupons' },
            { id: 'subscription', label: 'Subscription' },
            { id: 'environment', label: 'App & Account' },
          ]
        : [
            { id: 'profile', label: 'My Profile' },
            { id: 'environment', label: 'App & Account' },
          ],
    [isAdmin]
  );

  const currentTab = tabs.some((t) => t.id === activeSubTab) ? activeSubTab : tabs[0].id;

  const saveHotelPatch = async (patch: Partial<HotelProfile>, msg = 'Property settings updated.') => {
    try {
      await syncMut.mutateAsync((raw) => ({
        hotels: (raw.hotels || []).map((h: any) =>
          String(h.id) === String(hotelId) ? { ...h, ...patch } : h
        ),
      }));
      Alert.alert('Saved', msg);
    } catch (err: any) {
      Alert.alert('Save Failed', err?.message || 'Unable to save settings.');
    }
  };

  return (
    <View style={styles.container}>
      <ModuleTabs
        moduleTitle={isAdmin ? 'Configuration & Settings' : 'My Profile'}
        tabs={tabs}
        activeTabId={currentTab}
        onSelectTab={onSubTabChange}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={colors.gold} />}
      >
        {currentTab === 'profile' ? (
          <SectionCard title="Staff Profile">
            <Text style={styles.profRow}>Username: {session.username}</Text>
            <Text style={styles.profRow}>Role: {session.rawRole || session.role}</Text>
            <Text style={styles.profRow}>Property: {hotel?.name || hotelId}</Text>
          </SectionCard>
        ) : null}

        {currentTab === 'master' ? (
          <SectionCard title="Master Property Setup">
            <FormInput label="Property / Hotel Name" value={hotelName} onChangeText={setHotelName} />
            <FormInput label="Full Address" value={address} onChangeText={setAddress} multiline />
            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <FormInput label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
              </View>
              <View style={{ flex: 1 }}>
                <FormInput label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" />
              </View>
            </View>
            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <FormInput label="Check-In Time" value={checkInTime} onChangeText={setCheckInTime} />
              </View>
              <View style={{ flex: 1 }}>
                <FormInput label="Check-Out Time" value={checkOutTime} onChangeText={setCheckOutTime} />
              </View>
            </View>
            <FormInput label="Water Bottle Rate (₹)" value={waterRate} onChangeText={setWaterRate} keyboardType="numeric" />
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() =>
                saveHotelPatch({
                  name: hotelName.trim(),
                  address: address.trim(),
                  phoneNumber: phone.trim(),
                  emailAddress: email.trim(),
                  checkInTime,
                  checkOutTime,
                  waterBottleRate: safeNum(waterRate, 20),
                })
              }
            >
              <Save size={15} color={colors.espresso} />
              <Text style={styles.primaryBtnTxt}>Save Master Setup</Text>
            </TouchableOpacity>
          </SectionCard>
        ) : null}

        {currentTab === 'tax-numbering' ? (
          <>
            <SectionCard title="GST & Tax Configuration">
              <View style={styles.switchRow}>
                <Text style={styles.switchLbl}>Enable GST Billing</Text>
                <Switch value={isGstEnabled} onValueChange={setIsGstEnabled} />
              </View>
              <FormInput label="Hotel GSTIN" value={gstNumber} onChangeText={setGstNumber} autoCapitalize="characters" />
              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <FormInput label="Room GST %" value={roomGstRate} onChangeText={setRoomGstRate} keyboardType="numeric" />
                </View>
                <View style={{ flex: 1 }}>
                  <FormInput label="Food GST %" value={foodGstRate} onChangeText={setFoodGstRate} keyboardType="numeric" />
                </View>
              </View>
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() =>
                  saveHotelPatch({
                    isGstEnabled,
                    gstNumber: gstNumber.trim().toUpperCase(),
                    roomGstRate: safeNum(roomGstRate, 12),
                    defaultGstRate: safeNum(roomGstRate, 12),
                    foodGstRate: safeNum(foodGstRate, 5),
                  })
                }
              >
                <Text style={styles.primaryBtnTxt}>Save Tax Setup</Text>
              </TouchableOpacity>
            </SectionCard>

            <SectionCard title="Dynamic Invoice Numbering Series">
              <Text style={styles.muted}>
                Next GST Preview: {invNumQ.data?.nextGstPreview || 'INV-0001'} • Next Non-GST:{' '}
                {invNumQ.data?.nextNonGstPreview || 'BOS-0001'}
              </Text>
              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <FormInput label="GST Prefix" value={gstPrefix} onChangeText={setGstPrefix} />
                </View>
                <View style={{ flex: 1 }}>
                  <FormInput label="GST Start #" value={gstStartNo} onChangeText={setGstStartNo} keyboardType="number-pad" />
                </View>
              </View>
              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <FormInput label="Non-GST Prefix" value={nonGstPrefix} onChangeText={setNonGstPrefix} />
                </View>
                <View style={{ flex: 1 }}>
                  <FormInput label="Non-GST Start #" value={nonGstStartNo} onChangeText={setNonGstStartNo} keyboardType="number-pad" />
                </View>
              </View>
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={async () => {
                  try {
                    await invNumMut.mutateAsync({
                      gstPrefix: gstPrefix.trim(),
                      nonGstPrefix: nonGstPrefix.trim(),
                      gstStartingNumber: safeNum(gstStartNo, 1),
                      nonGstStartingNumber: safeNum(nonGstStartNo, 1),
                    });
                    Alert.alert('Updated', 'Invoice numbering series updated.');
                  } catch (err: any) {
                    Alert.alert('Error', err?.message || 'Unable to update numbering.');
                  }
                }}
              >
                <Text style={styles.primaryBtnTxt}>Save Invoice Numbering</Text>
              </TouchableOpacity>
            </SectionCard>
          </>
        ) : null}

        {currentTab === 'payments' ? (
          <SectionCard title="UPI & Payment Gateway Config">
            <FormInput label="Hotel UPI ID (VPA)" value={upiId} onChangeText={setUpiId} placeholder="hotel@okaxis" />
            <FormInput label="UPI Payee Name" value={upiPayee} onChangeText={setUpiPayee} />
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => saveHotelPatch({ upiId: upiId.trim(), upiPayeeName: upiPayee.trim() })}
            >
              <Text style={styles.primaryBtnTxt}>Save Payment Config</Text>
            </TouchableOpacity>
          </SectionCard>
        ) : null}

        {currentTab === 'whatsapp' ? (
          <SectionCard title="WhatsApp Guest Message Template">
            <FormInput label="Template" value={waTemplate} onChangeText={setWaTemplate} multiline />
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => saveHotelPatch({ whatsappTemplate: waTemplate })}
            >
              <Text style={styles.primaryBtnTxt}>Save WhatsApp Template</Text>
            </TouchableOpacity>
          </SectionCard>
        ) : null}

        {currentTab === 'coupons' ? (
          <>
            <SectionCard title="Create Discount Coupon">
              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <FormInput label="Coupon Code" value={couponCode} onChangeText={setCouponCode} autoCapitalize="characters" placeholder="DIRECT10" />
                </View>
                <View style={{ flex: 1 }}>
                  <FormInput label="Discount %" value={couponPct} onChangeText={setCouponPct} keyboardType="numeric" />
                </View>
              </View>
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() => {
                  if (!couponCode.trim()) return;
                  const existing = hotel?.coupons || [];
                  saveHotelPatch({
                    coupons: [
                      ...existing,
                      { id: `CPN-${Date.now()}`, code: couponCode.trim().toUpperCase(), discountPct: safeNum(couponPct, 10), active: true },
                    ],
                  });
                  setCouponCode('');
                }}
              >
                <Text style={styles.primaryBtnTxt}>Add Coupon</Text>
              </TouchableOpacity>
            </SectionCard>
            {(hotel?.coupons || []).map((c) => (
              <RecordCard key={c.id} title={c.code} subtitle="Promo discount" amount={`${c.discountPct}% OFF`} status={c.active ? 'Active' : 'Inactive'} />
            ))}
          </>
        ) : null}

        {currentTab === 'subscription' ? (
          <SectionCard title="DirectStay SaaS Subscription & Renewal">
            <Text style={styles.profRow}>Current Plan: {hotel?.subscriptionPlan || 'Active Plan'}</Text>
            <Text style={styles.profRow}>Status: {hotel?.subscriptionStatus || hotel?.status || 'Active'}</Text>
            <Text style={styles.profRow}>Valid Until: {formatDateShort(hotel?.subscriptionEndDate)}</Text>
            <View style={{ height: 10 }} />
            <ChipSelect
              label="Select Renewal Pack"
              options={['Monthly', 'HalfYearly', 'Yearly']}
              value={renewPlan}
              onChange={setRenewPlan}
            />
            <FormInput
              label="UPI Transaction / UTR Reference (min 6 chars)"
              value={utrNumber}
              onChangeText={setUtrNumber}
              placeholder="Enter UTR after UPI transfer"
            />
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={async () => {
                if (utrNumber.trim().length < 6) {
                  Alert.alert('UTR Required', 'Enter at least 6 characters of the UPI UTR reference.');
                  return;
                }
                try {
                  await renewMut.mutateAsync({ plan: renewPlan, utrNumber: utrNumber.trim(), paymentMethod: 'UPI' });
                  setUtrNumber('');
                  Alert.alert('Renewal Submitted', 'Your renewal UTR has been sent to DirectStay SuperAdmin for verification.');
                } catch (err: any) {
                  Alert.alert('Renewal Error', err?.message || 'Unable to submit renewal request.');
                }
              }}
            >
              <CreditCard size={15} color={colors.espresso} />
              <Text style={styles.primaryBtnTxt}>Submit SaaS Renewal Request</Text>
            </TouchableOpacity>
          </SectionCard>
        ) : null}

        {currentTab === 'environment' ? (
          <SectionCard title="Mobile App Session & Server Environment">
            <Text style={styles.profRow}>Logged In: {session.username} ({session.rawRole || session.role})</Text>
            <Text style={styles.profRow}>Hotel ID: {hotelId}</Text>
            <Text style={styles.profRow}>Server: {API_ENVIRONMENTS[apiEnv].label} ({API_ENVIRONMENTS[apiEnv].baseUrl})</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, marginBottom: 14 }}>
              {(['staging', 'production'] as ApiEnvironment[]).map((env) => (
                <TouchableOpacity
                  key={env}
                  style={[styles.envBtn, apiEnv === env && styles.envBtnActive]}
                  onPress={() => setApiEnv(env)}
                >
                  <ShieldCheck size={14} color={apiEnv === env ? colors.gold : colors.textSecondary} />
                  <Text style={[styles.envBtnTxt, apiEnv === env && styles.envBtnTxtActive]}>
                    {API_ENVIRONMENTS[env].label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              style={styles.logoutBtn}
              onPress={() =>
                Alert.alert('Sign Out', 'End your DirectStay Admin session?', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Sign Out', style: 'destructive', onPress: () => logout() },
                ])
              }
            >
              <LogOut size={15} color="#FFFFFF" />
              <Text style={styles.logoutTxt}>Sign Out of DirectStay</Text>
            </TouchableOpacity>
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
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  switchLbl: { fontSize: 13.5, fontWeight: '700', color: colors.textPrimary },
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
  profRow: { fontSize: 13.5, fontWeight: '600', color: colors.textPrimary, marginBottom: 6 },
  muted: { fontSize: 12, color: colors.textSecondary, marginBottom: 10 },
  envBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 40,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  envBtnActive: { backgroundColor: colors.espresso, borderColor: colors.espresso },
  envBtnTxt: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  envBtnTxtActive: { color: colors.gold },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.danger,
  },
  logoutTxt: { fontSize: 13.5, fontWeight: '800', color: '#FFFFFF' },
});

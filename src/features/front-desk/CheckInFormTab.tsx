import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  ActivityIndicator,
} from 'react-native';
import {
  UserCheck,
  CalendarPlus,
  Camera,
  Image as ImageIcon,
  Calculator,
  Printer,
  CheckCircle2,
} from 'lucide-react-native';
import { colors, radius } from '../../theme/theme';
import { HotelProfile, PmsStateSnapshot } from '../../types/pms';
import { RoutePrefill } from '../../types/navigation';
import { FormInput, ChipSelect } from '../../shared/components/FormInput';
import { SectionCard } from '../../shared/components/StateViews';
import {
  addDaysIso,
  calcNights,
  formatCurrency,
  getTodayIso,
  safeNum,
} from '../../shared/utils/formatters';
import {
  useBillingPreviewMutation,
  useCheckInMutation,
  useSyncPatchMutation,
} from '../../data/mutations/usePmsMutations';
import { uploadService } from '../../services/upload.service';
import { printService } from '../../services/print.service';
import { buildGrcHtml } from '../../shared/utils/documentHtmlTemplates';

interface CheckInFormTabProps {
  hotelId: string;
  hotel: HotelProfile | null;
  state: PmsStateSnapshot;
  prefill?: RoutePrefill;
  onSuccess: (targetSubTab: string) => void;
}

const BOOKING_TYPES = ['Individual', 'Group', 'Corporate', 'Event / Banquet'] as const;
const MEAL_PLANS = ['EP (Room Only)', 'CP (Breakfast)', 'MAP (Half Board)', 'AP (Full Board)'];
const BOOKING_SOURCES = ['Walk-In', 'Direct', 'Phone', 'MakeMyTrip', 'Goibibo', 'Booking.com', 'Agoda', 'Travel Agent', 'Corporate'];
const ID_TYPES = ['Aadhaar Card', 'Passport', 'Driving License', 'Voter ID', 'PAN Card'];
const PAYMENT_MODES = ['Cash', 'UPI', 'Card', 'Bank Transfer', 'OTA Prepaid', 'Corporate Credit'];

export function CheckInFormTab({
  hotelId,
  hotel,
  state,
  prefill,
  onSuccess,
}: CheckInFormTabProps) {
  const today = getTodayIso();
  const [entryMode, setEntryMode] = useState<'checkin' | 'advance'>(
    prefill?.mode || 'checkin'
  );
  const [bookingType, setBookingType] = useState<string>(
    prefill?.bookingType || 'Individual'
  );
  const [bookingSource, setBookingSource] = useState<string>('Walk-In');

  // Section 1: Stay & Rooms
  const [selectedRoomNumbers, setSelectedRoomNumbers] = useState<string[]>(
    prefill?.roomNumber ? [prefill.roomNumber] : []
  );
  const [checkInDate, setCheckInDate] = useState(prefill?.checkInDate || today);
  const [checkOutDate, setCheckOutDate] = useState(
    prefill?.checkOutDate || addDaysIso(prefill?.checkInDate || today, 1)
  );
  const [isOpenStay, setIsOpenStay] = useState(false);
  const [isBackdated, setIsBackdated] = useState(false);
  const [roomRate, setRoomRate] = useState(prefill?.rate ? String(prefill.rate) : '');
  const [adults, setAdults] = useState('2');
  const [children, setChildren] = useState('0');
  const [mealPlan, setMealPlan] = useState(MEAL_PLANS[0]);
  const [extraBedCharge, setExtraBedCharge] = useState('0');
  const [extraPersonCharge, setExtraPersonCharge] = useState('0');
  const [earlyCheckInCharge, setEarlyCheckInCharge] = useState('0');

  // Section 2: Guest KYC & Corporate / C-Form
  const [guestName, setGuestName] = useState(prefill?.guestName || '');
  const [mobile, setMobile] = useState(prefill?.mobile || '');
  const [email, setEmail] = useState(prefill?.email || '');
  const [address, setAddress] = useState('');
  const [nationality, setNationality] = useState('Indian');
  const [comingFrom, setComingFrom] = useState('');
  const [goingTo, setGoingTo] = useState('');
  const [purposeOfVisit, setPurposeOfVisit] = useState('Leisure');
  const [idType, setIdType] = useState(ID_TYPES[0]);
  const [idNumber, setIdNumber] = useState('');
  const [idDocumentDataUri, setIdDocumentDataUri] = useState<string>('');
  const [idDocumentName, setIdDocumentName] = useState<string>('');

  // Foreign C-Form
  const [isForeignGuest, setIsForeignGuest] = useState(false);
  const [passportNumber, setPassportNumber] = useState('');
  const [visaNumber, setVisaNumber] = useState('');
  const [portOfArrival, setPortOfArrival] = useState('');

  // B2B / GST Billing & NC
  const [gstMode, setGstMode] = useState<'gst_extra' | 'including_gst' | 'non_gst'>(
    hotel?.isGstEnabled === false
      ? 'non_gst'
      : hotel?.roomRateIncludesGst
      ? 'including_gst'
      : 'gst_extra'
  );
  const [isNc, setIsNc] = useState(false);
  const [isB2B, setIsB2B] = useState(bookingType === 'Corporate');
  const [companyName, setCompanyName] = useState(prefill?.companyName || '');
  const [gstNumber, setGstNumber] = useState(prefill?.gstNumber || '');
  const [discount, setDiscount] = useState('0');

  // Section 5: Payment & Split Payment
  const [advanceAmount, setAdvanceAmount] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paymentRef, setPaymentRef] = useState('');
  const [splitSecondAmount, setSplitSecondAmount] = useState('0');
  const [splitSecondMethod, setSplitSecondMethod] = useState('UPI');
  const [notes, setNotes] = useState('');
  const [lastCreatedCheckin, setLastCreatedCheckin] = useState<any>(null);

  const previewMutation = useBillingPreviewMutation();
  const checkinMutation = useCheckInMutation(hotelId);
  const syncMutation = useSyncPatchMutation(hotelId);

  // Available rooms
  const selectableRooms = useMemo(
    () =>
      state.rooms.filter(
        (r) =>
          r.status === 'Available' ||
          r.status === 'Clean' ||
          r.status === 'Reserved' ||
          selectedRoomNumbers.includes(r.number)
      ),
    [state.rooms, selectedRoomNumbers]
  );

  useEffect(() => {
    if (selectedRoomNumbers.length > 0 && !roomRate) {
      const first = state.rooms.find((r) => r.number === selectedRoomNumbers[0]);
      if (first) setRoomRate(String(first.rate));
    }
  }, [selectedRoomNumbers, state.rooms, roomRate]);

  const nights = isOpenStay ? 1 : calcNights(checkInDate, checkOutDate);

  const toggleRoom = (roomNo: string, rate: number) => {
    setSelectedRoomNumbers((prev) => {
      if (prev.includes(roomNo)) {
        return prev.filter((n) => n !== roomNo);
      }
      if (!roomRate) setRoomRate(String(rate));
      return [...prev, roomNo];
    });
  };

  const runServerPreview = async () => {
    const rateNum = isNc ? 0 : safeNum(roomRate);
    try {
      await previewMutation.mutateAsync({
        hotelId,
        mode: 'booking_quote',
        checkInDate,
        checkOutDate: isOpenStay ? addDaysIso(checkInDate, 1) : checkOutDate,
        roomRate: rateNum * Math.max(1, selectedRoomNumbers.length),
        gstMode,
        isNc,
        discount: safeNum(discount),
        extraCharges: [
          ...(safeNum(extraBedCharge) > 0
            ? [{ category: 'Extra Bed', amount: safeNum(extraBedCharge) }]
            : []),
          ...(safeNum(extraPersonCharge) > 0
            ? [{ category: 'Extra Person', amount: safeNum(extraPersonCharge) }]
            : []),
          ...(safeNum(earlyCheckInCharge) > 0
            ? [{ category: 'Early Check-In', amount: safeNum(earlyCheckInCharge) }]
            : []),
        ],
      });
    } catch (err: any) {
      Alert.alert('Preview Error', err?.message || 'Could not compute authoritative preview.');
    }
  };

  const handlePickId = async (source: 'camera' | 'gallery') => {
    try {
      const picked =
        source === 'camera'
          ? await uploadService.captureIdFromCamera()
          : await uploadService.pickIdFromLibrary();
      if (picked) {
        setIdDocumentDataUri(picked.dataUri);
        setIdDocumentName(picked.fileName);
      }
    } catch (err: any) {
      Alert.alert('Upload Failed', err?.message || 'Unable to access camera/gallery.');
    }
  };

  const handleSubmit = async () => {
    if (!guestName.trim()) {
      Alert.alert('Missing Field', 'Guest full name is required.');
      return;
    }
    if (!mobile.trim() || mobile.replace(/\D/g, '').length < 10) {
      Alert.alert('Invalid Mobile', 'Enter a valid 10-digit guest mobile number.');
      return;
    }
    if (entryMode === 'checkin' && selectedRoomNumbers.length === 0) {
      Alert.alert('Select Room', 'Select at least one available room for check-in.');
      return;
    }

    const rateNum = isNc ? 0 : safeNum(roomRate);
    const firstRoom = state.rooms.find((r) => r.number === selectedRoomNumbers[0]);
    const payments: any[] = [];
    if (safeNum(advanceAmount) > 0) {
      payments.push({
        id: `PAY-${Date.now()}-1`,
        amount: safeNum(advanceAmount),
        method: paymentMethod,
        paymentType: 'Advance',
        date: today,
        reference: paymentRef.trim() || undefined,
      });
    }
    if (safeNum(splitSecondAmount) > 0) {
      payments.push({
        id: `PAY-${Date.now()}-2`,
        amount: safeNum(splitSecondAmount),
        method: splitSecondMethod,
        paymentType: 'Advance',
        date: today,
      });
    }
    const totalAdv = payments.reduce((s, p) => s + safeNum(p.amount), 0);

    const extraCharges: any[] = [];
    if (safeNum(extraBedCharge) > 0) {
      extraCharges.push({
        id: `EXT-BED-${Date.now()}`,
        category: 'Extra Bed',
        description: 'Extra Bed Charge',
        amount: safeNum(extraBedCharge),
        date: checkInDate,
      });
    }
    if (safeNum(extraPersonCharge) > 0) {
      extraCharges.push({
        id: `EXT-PER-${Date.now()}`,
        category: 'Extra Person',
        description: 'Extra Person Charge',
        amount: safeNum(extraPersonCharge),
        date: checkInDate,
      });
    }
    if (safeNum(earlyCheckInCharge) > 0) {
      extraCharges.push({
        id: `EXT-ECI-${Date.now()}`,
        category: 'Early Check-In',
        description: 'Early Check-In Charge',
        amount: safeNum(earlyCheckInCharge),
        date: checkInDate,
      });
    }

    if (entryMode === 'checkin') {
      try {
        const res = await checkinMutation.mutateAsync({
          bookingId: prefill?.bookingId,
          checkin: {
            bookingId: prefill?.bookingId,
            guestName: guestName.trim(),
            mobile: mobile.trim(),
            email: email.trim(),
            address: address.trim(),
            nationality: nationality.trim() || 'Indian',
            comingFrom: comingFrom.trim(),
            goingTo: goingTo.trim(),
            purposeOfVisit,
            bookingType,
            bookingSource,
            mealPlan,
            idType,
            idNumber: idNumber.trim(),
            idDocumentUrl: idDocumentDataUri || undefined,
            isCFormRequired: isForeignGuest,
            cFormData: isForeignGuest
              ? { passportNumber, passportCountry: nationality, visaNumber, portOfArrival }
              : undefined,
            companyName: isB2B ? companyName.trim() : '',
            gstNumber: isB2B ? gstNumber.trim().toUpperCase() : '',
            roomNumber: selectedRoomNumbers[0],
            bookedRooms: selectedRoomNumbers,
            roomType: firstRoom?.category || 'Standard',
            roomRate: rateNum,
            checkInDate,
            checkOutDate: isOpenStay ? '' : checkOutDate,
            isOpenStay,
            isBackdated,
            nights,
            adults: Math.max(1, safeNum(adults, 1)),
            children: safeNum(children),
            discount: safeNum(discount),
            gstMode,
            isWithoutGst: gstMode === 'non_gst',
            roomRateIncludesGst: gstMode === 'including_gst',
            isNc,
            advanceAmount: totalAdv,
            advancePaid: totalAdv,
            paymentMethod,
            payments,
            extraCharges,
            notes: notes.trim(),
          },
        });
        setLastCreatedCheckin(res?.checkin || res?.booking);
        Alert.alert(
          'Check-In Completed',
          `Guest ${guestName.trim()} checked into Room ${selectedRoomNumbers.join(', ')}. GRC: ${res?.checkin?.grcNumber || 'Allocated'}`
        );
      } catch (err: any) {
        Alert.alert('Check-In Failed', err?.message || 'Unable to complete check-in.');
      }
      return;
    }

    // Advance Reservation creation
    try {
      const bookingId = `BK-${Date.now()}`;
      const totalRoom = rateNum * nights * Math.max(1, selectedRoomNumbers.length);
      const newBooking = {
        id: bookingId,
        hotelId,
        bookingNo: `RES-${String(Date.now()).slice(-6)}`,
        bookingType,
        bookingSource,
        guestName: guestName.trim(),
        mobile: mobile.trim(),
        email: email.trim(),
        address: address.trim(),
        nationality: nationality.trim() || 'Indian',
        companyName: isB2B ? companyName.trim() : '',
        gstNumber: isB2B ? gstNumber.trim().toUpperCase() : '',
        idType,
        idNumber: idNumber.trim(),
        idDocumentUrl: idDocumentDataUri || undefined,
        roomNumber: selectedRoomNumbers[0] || '',
        roomNumbers: selectedRoomNumbers,
        roomType: firstRoom?.category || 'Standard',
        mealPlan,
        checkInDate,
        checkOutDate,
        nights,
        adults: Math.max(1, safeNum(adults, 1)),
        children: safeNum(children),
        bookingAmount: totalRoom,
        roomSubtotal: totalRoom,
        discount: safeNum(discount),
        isWithoutGst: gstMode === 'non_gst',
        isNoCharge: isNc,
        advanceAmount: totalAdv,
        amountPaid: totalAdv,
        paymentMethod,
        payments,
        status: 'Confirmed',
        bookingDate: today,
        notes: notes.trim(),
      };
      await syncMutation.mutateAsync((raw) => ({
        bookings: [newBooking, ...(Array.isArray(raw.bookings) ? raw.bookings : [])],
      }));
      Alert.alert(
        'Reservation Confirmed',
        `Booking ${newBooking.bookingNo} saved for ${guestName.trim()}.`
      );
      onSuccess('reservations');
    } catch (err: any) {
      Alert.alert('Reservation Failed', err?.message || 'Unable to create reservation.');
    }
  };

  const previewBill = previewMutation.data?.bill;
  const submitting = checkinMutation.isPending || syncMutation.isPending;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {/* Mode Switch: Walk-In Check-In vs Advance Reservation */}
      <View style={styles.modeSwitch}>
        <TouchableOpacity
          style={[styles.modeBtn, entryMode === 'checkin' && styles.modeBtnActive]}
          onPress={() => setEntryMode('checkin')}
        >
          <UserCheck size={16} color={entryMode === 'checkin' ? colors.espresso : colors.textSecondary} />
          <Text style={[styles.modeBtnText, entryMode === 'checkin' && styles.modeBtnTextActive]}>
            Walk-In / Check-In
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.modeBtn, entryMode === 'advance' && styles.modeBtnActive]}
          onPress={() => setEntryMode('advance')}
        >
          <CalendarPlus size={16} color={entryMode === 'advance' ? colors.espresso : colors.textSecondary} />
          <Text style={[styles.modeBtnText, entryMode === 'advance' && styles.modeBtnTextActive]}>
            Advance Reservation
          </Text>
        </TouchableOpacity>
      </View>

      {lastCreatedCheckin ? (
        <View style={styles.successBox}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <CheckCircle2 size={18} color={colors.success} />
            <Text style={styles.successTitle}>
              Check-In Active • GRC {lastCreatedCheckin.grcNumber || 'Allocated'}
            </Text>
          </View>
          <View style={styles.successActions}>
            <TouchableOpacity
              style={styles.grcBtn}
              onPress={() =>
                printService.printHtml(
                  buildGrcHtml(lastCreatedCheckin, hotel),
                  `GRC-${lastCreatedCheckin.grcNumber || lastCreatedCheckin.roomNumber}`
                )
              }
            >
              <Printer size={14} color={colors.espresso} />
              <Text style={styles.grcBtnText}>Print GRC</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.viewInHouseBtn}
              onPress={() => onSuccess('in-house')}
            >
              <Text style={styles.viewInHouseText}>Go to In-House →</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {/* Section 1: Booking Type & Source */}
      <SectionCard title="1. Booking Type & Channel">
        <View style={styles.typeGrid}>
          {BOOKING_TYPES.map((bt) => {
            const active = bookingType === bt;
            return (
              <TouchableOpacity
                key={bt}
                style={[styles.typeCard, active && styles.typeCardActive]}
                onPress={() => {
                  setBookingType(bt);
                  if (bt === 'Corporate') setIsB2B(true);
                }}
              >
                <Text style={[styles.typeCardText, active && styles.typeCardTextActive]}>{bt}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <ChipSelect
          label="Booking Source"
          options={BOOKING_SOURCES}
          value={bookingSource}
          onChange={setBookingSource}
        />
      </SectionCard>

      {/* Section 2: Stay Dates & Room Allocation */}
      <SectionCard title="2. Stay Dates, Tariff & Rooms">
        <View style={styles.twoCol}>
          <View style={{ flex: 1 }}>
            <FormInput
              label="Check-In Date"
              required
              value={checkInDate}
              onChangeText={setCheckInDate}
              placeholder="YYYY-MM-DD"
            />
          </View>
          <View style={{ flex: 1 }}>
            <FormInput
              label="Check-Out Date"
              value={checkOutDate}
              onChangeText={setCheckOutDate}
              placeholder="YYYY-MM-DD"
              editable={!isOpenStay}
            />
          </View>
        </View>

        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Open Checkout Date (Open Stay)</Text>
          <Switch value={isOpenStay} onValueChange={setIsOpenStay} />
        </View>
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Backdated Entry</Text>
          <Switch value={isBackdated} onValueChange={setIsBackdated} />
        </View>

        <Text style={styles.subLabel}>
          Select Room(s) ({selectedRoomNumbers.length} selected • {nights} night{nights > 1 ? 's' : ''})
        </Text>
        <View style={styles.roomPickGrid}>
          {selectableRooms.map((room) => {
            const selected = selectedRoomNumbers.includes(room.number);
            return (
              <TouchableOpacity
                key={room.id}
                style={[styles.roomPickChip, selected && styles.roomPickChipActive]}
                onPress={() => toggleRoom(room.number, room.rate)}
              >
                <Text style={[styles.roomPickNum, selected && styles.roomPickNumActive]}>
                  Rm {room.number}
                </Text>
                <Text style={[styles.roomPickRate, selected && styles.roomPickNumActive]}>
                  {formatCurrency(room.rate)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.twoCol}>
          <View style={{ flex: 1 }}>
            <FormInput
              label="Tariff / Night (₹)"
              value={isNc ? '0' : roomRate}
              onChangeText={setRoomRate}
              keyboardType="numeric"
              editable={!isNc}
            />
          </View>
          <View style={{ flex: 1 }}>
            <FormInput
              label="Discount (₹)"
              value={discount}
              onChangeText={setDiscount}
              keyboardType="numeric"
            />
          </View>
        </View>

        <View style={styles.threeCol}>
          <View style={{ flex: 1 }}>
            <FormInput label="Adults" value={adults} onChangeText={setAdults} keyboardType="number-pad" />
          </View>
          <View style={{ flex: 1 }}>
            <FormInput label="Children" value={children} onChangeText={setChildren} keyboardType="number-pad" />
          </View>
          <View style={{ flex: 1 }}>
            <FormInput label="Extra Bed ₹" value={extraBedCharge} onChangeText={setExtraBedCharge} keyboardType="numeric" />
          </View>
        </View>

        <View style={styles.twoCol}>
          <View style={{ flex: 1 }}>
            <FormInput
              label="Extra Person (₹)"
              value={extraPersonCharge}
              onChangeText={setExtraPersonCharge}
              keyboardType="numeric"
            />
          </View>
          <View style={{ flex: 1 }}>
            <FormInput
              label="Early Check-In (₹)"
              value={earlyCheckInCharge}
              onChangeText={setEarlyCheckInCharge}
              keyboardType="numeric"
            />
          </View>
        </View>

        <ChipSelect label="Meal Plan" options={MEAL_PLANS} value={mealPlan} onChange={setMealPlan} />
      </SectionCard>

      {/* Section 3: Guest Details, KYC ID & Foreign C-Form */}
      <SectionCard title="3. Guest KYC & Identity Proof">
        <FormInput
          label="Guest Full Name"
          required
          value={guestName}
          onChangeText={setGuestName}
          placeholder="e.g. Rajesh Kumar"
        />
        <View style={styles.twoCol}>
          <View style={{ flex: 1 }}>
            <FormInput
              label="Mobile Number"
              required
              value={mobile}
              onChangeText={setMobile}
              placeholder="10-digit mobile"
              keyboardType="phone-pad"
            />
          </View>
          <View style={{ flex: 1 }}>
            <FormInput
              label="Email Address"
              value={email}
              onChangeText={setEmail}
              placeholder="guest@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>
        </View>

        <FormInput
          label="Residential Address"
          value={address}
          onChangeText={setAddress}
          placeholder="City, State"
        />

        <View style={styles.twoCol}>
          <View style={{ flex: 1 }}>
            <FormInput label="Coming From" value={comingFrom} onChangeText={setComingFrom} placeholder="City" />
          </View>
          <View style={{ flex: 1 }}>
            <FormInput label="Going To" value={goingTo} onChangeText={setGoingTo} placeholder="City" />
          </View>
        </View>

        <ChipSelect label="ID Proof Type" options={ID_TYPES} value={idType} onChange={setIdType} />
        <FormInput
          label={`${idType} Number`}
          value={idNumber}
          onChangeText={setIdNumber}
          placeholder="Enter ID number"
        />

        <View style={styles.uploadRow}>
          <TouchableOpacity style={styles.uploadBtn} onPress={() => handlePickId('camera')}>
            <Camera size={15} color={colors.espresso} />
            <Text style={styles.uploadBtnText}>Capture ID</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.uploadBtn} onPress={() => handlePickId('gallery')}>
            <ImageIcon size={15} color={colors.espresso} />
            <Text style={styles.uploadBtnText}>Upload ID Image</Text>
          </TouchableOpacity>
        </View>
        {idDocumentName ? (
          <Text style={styles.uploadAttached}>Attached: {idDocumentName}</Text>
        ) : null}

        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Foreign Guest (Form C Required)</Text>
          <Switch
            value={isForeignGuest}
            onValueChange={(v) => {
              setIsForeignGuest(v);
              if (v) setNationality('');
            }}
          />
        </View>
        {isForeignGuest ? (
          <View style={styles.cformBox}>
            <FormInput label="Nationality" value={nationality} onChangeText={setNationality} placeholder="Country" />
            <FormInput label="Passport Number" value={passportNumber} onChangeText={setPassportNumber} />
            <FormInput label="Visa Number" value={visaNumber} onChangeText={setVisaNumber} />
            <FormInput label="Port of Arrival" value={portOfArrival} onChangeText={setPortOfArrival} />
          </View>
        ) : null}
      </SectionCard>

      {/* Section 4: GST Mode, NC & Corporate B2B */}
      <SectionCard title="4. Tax Mode, B2B & Complimentary (NC)">
        <View style={styles.gstRow}>
          {[
            { id: 'gst_extra', label: 'GST Extra' },
            { id: 'including_gst', label: 'Incl. GST' },
            { id: 'non_gst', label: 'Non-GST' },
          ].map((m) => {
            const active = gstMode === m.id;
            return (
              <TouchableOpacity
                key={m.id}
                style={[styles.gstChip, active && styles.gstChipActive]}
                onPress={() => setGstMode(m.id as any)}
              >
                <Text style={[styles.gstChipText, active && styles.gstChipTextActive]}>
                  {m.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>No Charge / Complimentary Stay (NC ₹0)</Text>
          <Switch value={isNc} onValueChange={setIsNc} />
        </View>
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Corporate B2B Tax Invoice (GSTIN)</Text>
          <Switch value={isB2B} onValueChange={setIsB2B} />
        </View>
        {isB2B ? (
          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <FormInput label="Company Name" value={companyName} onChangeText={setCompanyName} />
            </View>
            <View style={{ flex: 1 }}>
              <FormInput
                label="GSTIN"
                value={gstNumber}
                onChangeText={setGstNumber}
                autoCapitalize="characters"
              />
            </View>
          </View>
        ) : null}
      </SectionCard>

      {/* Section 5: Authoritative Preview & Advance / Split Payment */}
      <SectionCard title="5. Authoritative Estimate & Advance Payment">
        <TouchableOpacity
          style={styles.previewBtn}
          onPress={runServerPreview}
          disabled={previewMutation.isPending}
        >
          <Calculator size={15} color={colors.goldDark} />
          <Text style={styles.previewBtnText}>
            {previewMutation.isPending
              ? 'Calculating from Backend...'
              : 'Calculate Authoritative Tax Breakdown'}
          </Text>
        </TouchableOpacity>

        {previewBill ? (
          <View style={styles.previewBox}>
            <View style={styles.previewLine}>
              <Text style={styles.previewKey}>Room & Extras</Text>
              <Text style={styles.previewVal}>
                {formatCurrency(safeNum(previewBill.subtotal || previewBill.roomCharges))}
              </Text>
            </View>
            <View style={styles.previewLine}>
              <Text style={styles.previewKey}>GST / Tax</Text>
              <Text style={styles.previewVal}>{formatCurrency(safeNum(previewBill.totalTax || previewBill.gst))}</Text>
            </View>
            <View style={[styles.previewLine, styles.previewTotalRow]}>
              <Text style={styles.previewTotalKey}>Authoritative Total</Text>
              <Text style={styles.previewTotalVal}>
                {formatCurrency(safeNum(previewBill.grandTotal || previewBill.finalAmount))}
              </Text>
            </View>
          </View>
        ) : null}

        <View style={styles.twoCol}>
          <View style={{ flex: 1 }}>
            <FormInput
              label="Advance Payment (₹)"
              value={advanceAmount}
              onChangeText={setAdvanceAmount}
              keyboardType="numeric"
            />
          </View>
          <View style={{ flex: 1 }}>
            <FormInput
              label="UTR / Reference No"
              value={paymentRef}
              onChangeText={setPaymentRef}
              placeholder="Optional"
            />
          </View>
        </View>
        <ChipSelect
          label="Primary Payment Mode"
          options={PAYMENT_MODES}
          value={paymentMethod}
          onChange={setPaymentMethod}
        />

        <View style={styles.twoCol}>
          <View style={{ flex: 1 }}>
            <FormInput
              label="Split 2nd Payment (₹)"
              value={splitSecondAmount}
              onChangeText={setSplitSecondAmount}
              keyboardType="numeric"
            />
          </View>
          <View style={{ flex: 1 }}>
            <ChipSelect
              label="2nd Mode"
              options={['UPI', 'Card', 'Cash', 'Bank Transfer']}
              value={splitSecondMethod}
              onChange={setSplitSecondMethod}
            />
          </View>
        </View>

        <FormInput
          label="Special Remarks / Notes"
          value={notes}
          onChangeText={setNotes}
          multiline
          placeholder="VIP requests, corporate instructions, late arrival note..."
        />

        <TouchableOpacity
          style={[styles.submitBtn, submitting && { opacity: 0.65 }]}
          onPress={handleSubmit}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color={colors.espresso} />
          ) : (
            <Text style={styles.submitBtnText}>
              {entryMode === 'checkin'
                ? 'Complete Authoritative Check-In & Issue GRC'
                : 'Confirm Advance Reservation'}
            </Text>
          )}
        </TouchableOpacity>
      </SectionCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 14, paddingBottom: 36 },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
    marginBottom: 12,
    gap: 6,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 40,
    borderRadius: radius.sm,
  },
  modeBtnActive: { backgroundColor: colors.gold },
  modeBtnText: { fontSize: 13, fontWeight: '700', color: colors.textSecondary },
  modeBtnTextActive: { color: colors.espresso, fontWeight: '800' },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  typeCard: {
    width: '48%',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
  },
  typeCardActive: { borderColor: colors.gold, backgroundColor: colors.goldSoft },
  typeCardText: { fontSize: 12.5, fontWeight: '700', color: colors.textSecondary },
  typeCardTextActive: { color: colors.espresso, fontWeight: '800' },
  twoCol: { flexDirection: 'row', gap: 10 },
  threeCol: { flexDirection: 'row', gap: 8 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    marginBottom: 6,
  },
  switchLabel: { fontSize: 13, fontWeight: '600', color: colors.textPrimary, flex: 1 },
  subLabel: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, marginBottom: 8 },
  roomPickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  roomPickChip: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    minWidth: 78,
    alignItems: 'center',
  },
  roomPickChipActive: { backgroundColor: colors.espresso, borderColor: colors.espresso },
  roomPickNum: { fontSize: 12.5, fontWeight: '800', color: colors.textPrimary },
  roomPickRate: { fontSize: 10.5, color: colors.textSecondary, marginTop: 1 },
  roomPickNumActive: { color: colors.gold },
  uploadRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  uploadBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.goldSoft,
    borderWidth: 1,
    borderColor: '#E8D296',
  },
  uploadBtnText: { fontSize: 12.5, fontWeight: '700', color: colors.espresso },
  uploadAttached: { fontSize: 12, fontWeight: '600', color: colors.success, marginBottom: 8 },
  cformBox: {
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: 10,
    marginTop: 6,
  },
  gstRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  gstChip: {
    flex: 1,
    height: 38,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gstChipActive: { backgroundColor: colors.espresso, borderColor: colors.espresso },
  gstChipText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  gstChipTextActive: { color: colors.gold },
  previewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.goldSoft,
    borderWidth: 1,
    borderColor: colors.gold,
    marginBottom: 12,
  },
  previewBtnText: { fontSize: 12.5, fontWeight: '800', color: colors.espresso },
  previewBox: {
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: 12,
    marginBottom: 12,
    gap: 6,
  },
  previewLine: { flexDirection: 'row', justifyContent: 'space-between' },
  previewKey: { fontSize: 12.5, color: colors.textSecondary },
  previewVal: { fontSize: 12.5, fontWeight: '700', color: colors.textPrimary },
  previewTotalRow: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 6,
    marginTop: 4,
  },
  previewTotalKey: { fontSize: 13.5, fontWeight: '800', color: colors.textPrimary },
  previewTotalVal: { fontSize: 15, fontWeight: '900', color: colors.success },
  submitBtn: {
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  submitBtnText: { fontSize: 14, fontWeight: '900', color: colors.espresso },
  successBox: {
    backgroundColor: colors.successBg,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: radius.lg,
    padding: 12,
    marginBottom: 12,
  },
  successTitle: { fontSize: 13.5, fontWeight: '800', color: colors.success },
  successActions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  grcBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.gold,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.sm,
  },
  grcBtnText: { fontSize: 12, fontWeight: '800', color: colors.espresso },
  viewInHouseBtn: {
    backgroundColor: colors.espresso,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.sm,
  },
  viewInHouseText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
});

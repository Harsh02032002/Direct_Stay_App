export type RoomStatus =
  | 'Available'
  | 'Occupied'
  | 'Reserved'
  | 'Dirty'
  | 'Clean'
  | 'Inspection'
  | 'Out of Service'
  | 'Blocked';

export interface HotelProfile {
  id: string;
  name: string;
  address?: string;
  city?: string;
  state?: string;
  placeOfSupply?: string;
  phoneNumber?: string;
  phone?: string;
  emailAddress?: string;
  email?: string;
  gstNumber?: string;
  panNumber?: string;
  logoUrl?: string;
  website?: string;
  checkInTime?: string;
  checkOutTime?: string;
  invoicePrefix?: string;
  nonGstInvoicePrefix?: string;
  nextInvoiceSequence?: number;
  grcPrefix?: string;
  nextGrcSequence?: number;
  defaultGstRate?: number;
  roomGstRate?: number;
  foodGstRate?: number;
  roomRateIncludesGst?: boolean;
  taxOnAncillary?: boolean;
  waterBottleRate?: number;
  isGstEnabled?: boolean;
  earlyCheckInEnabled?: boolean;
  earlyCheckInType?: 'hourly' | 'fixed';
  earlyCheckInFixedRate?: number;
  earlyCheckInHourlyRate?: number;
  earlyCheckInFee?: number;
  lateCheckOutFee?: number;
  upiId?: string;
  upiPayeeName?: string;
  whatsappTemplate?: string;
  coupons?: Array<{ id: string; code: string; discountPct: number; active: boolean }>;
  status?: string;
  packageId?: string;
  subscriptionPlan?: string;
  subscriptionStatus?: string;
  subscriptionPrice?: number;
  subscriptionEndDate?: string;
  renewalRequest?: any;
}

export interface AdminSession {
  token: string;
  role: string;
  rawRole: string;
  hotelId: string;
  username: string;
  allowedModules?: string[];
  hotel?: HotelProfile | null;
  staff?: StaffMember | null;
}

export interface Room {
  id: string;
  hotelId?: string;
  number: string;
  category: string;
  floor?: string;
  building?: string;
  bedType?: string;
  rate: number;
  status: RoomStatus;
  cleaningStatus?: string;
  maxOccupancy?: number;
  extraPersonCharge?: number;
  amenities?: string[];
  blockReason?: string;
}

export interface Booking {
  id: string;
  hotelId?: string;
  bookingNo?: string;
  grcNumber?: string;
  bookingType?: 'Individual' | 'Group' | 'Corporate' | 'Event / Banquet' | string;
  guestName: string;
  customerName?: string;
  mobile: string;
  email?: string;
  aadhaarNumber?: string;
  idType?: string;
  idNumber?: string;
  idDocumentUrl?: string;
  address?: string;
  nationality?: string;
  companyName?: string;
  gstNumber?: string;
  checkInDate: string;
  checkOutDate: string;
  arrivalTime?: string;
  departureTime?: string;
  nights: number;
  adults: number;
  children: number;
  roomNumber: string;
  roomNumbers?: string[];
  roomType: string;
  mealPlan?: string;
  bookingAmount?: number;
  roomSubtotal?: number;
  discountAmount?: number;
  discount?: number;
  gstRate?: number;
  gstAmount?: number;
  isWithoutGst?: boolean;
  gstInvoice?: boolean;
  isNoCharge?: boolean;
  totalPayable?: number;
  advanceAmount: number;
  amountPaid?: number;
  dueAmount?: number;
  paymentMethod: string;
  payments?: Array<{
    id?: string;
    amount: number;
    method?: string;
    mode?: string;
    date?: string;
    dateTime?: string;
    reference?: string;
    type?: string;
  }>;
  bookingSource: string;
  status: string;
  isCheckedIn?: boolean;
  isCompleted?: boolean;
  bookingDate?: string;
  notes?: string;
  bookedServices?: Array<{ serviceId: string; serviceName: string; amount: number }>;
  extraPersonCharge?: number;
  extraBedCharge?: number;
  earlyCheckInCharge?: number;
  lateCheckOutCharge?: number;
  damageFine?: number;
}

export interface GuestCheckIn {
  id: string;
  hotelId?: string;
  bookingId?: string;
  grcNumber?: string;
  guestName: string;
  mobile?: string;
  phone?: string;
  email?: string;
  address?: string;
  nationality?: string;
  comingFrom?: string;
  goingTo?: string;
  purposeOfVisit?: string;
  mealPlan?: string;
  idType?: string;
  idNumber?: string;
  aadhaarNumber?: string;
  idDocumentUrl?: string;
  companyName?: string;
  gstNumber?: string;
  roomNumber: string;
  roomType?: string;
  roomRate: number;
  nights?: number;
  checkInDate: string;
  checkOutDate: string;
  arrivalTime?: string;
  departureTime?: string;
  adults?: number;
  children?: number;
  discount?: number;
  advanceAmount?: number;
  advancePaid?: number;
  paymentMethod?: string;
  payments?: any[];
  extraCharges?: Array<{ id: string; category: string; description: string; amount: number; date?: string }>;
  earlyCheckInCharge?: number;
  lateCheckOutCharge?: number;
  extraBedCharge?: number;
  extraPersonChargeApplied?: number;
  gstRate?: number;
  isWithoutGst?: boolean;
  isCFormRequired?: boolean;
  cFormData?: {
    passportNumber?: string;
    passportCountry?: string;
    visaNumber?: string;
    portOfArrival?: string;
  };
  status?: string;
  checkedOutDateTime?: string;
}

export interface Invoice {
  id: string;
  hotelId?: string;
  invoiceNumber: string;
  bookingId: string;
  checkInId?: string;
  guestName: string;
  guestMobile?: string;
  mobile?: string;
  guestAddress?: string;
  companyName?: string;
  guestGstNumber?: string;
  gstNumber?: string;
  roomNumber: string;
  roomNumbers?: string[];
  checkInDate: string;
  checkOutDate: string;
  nights?: number;
  roomCharges: number;
  foodCharges: number;
  waterCharges: number;
  laundryCharges?: number;
  serviceCharges?: number;
  fineCharges?: number;
  otherCharges: number;
  subtotal: number;
  discount: number;
  taxableAmount?: number;
  gstRate?: number;
  gst: number;
  cgst?: number;
  sgst?: number;
  taxAmount?: number;
  finalAmount: number;
  totalAmount?: number;
  advancePaid?: number;
  paidAmount?: number;
  pendingAmount?: number;
  isPaid?: boolean;
  isWithoutGst?: boolean;
  isSeparateInvoice?: boolean;
  invoiceScope?: string;
  invoiceType?: string;
  documentType?: 'Invoice' | 'CreditNote';
  invoiceStatus?: string;
  supersededByCreditNoteId?: string;
  originalInvoiceNumber?: string;
  creditNoteReason?: string;
  paymentMethod?: string;
  paymentHistory?: any[];
  dateCreated?: string;
  date?: string;
}

export interface PosItemVariant {
  id?: string;
  name: string;
  price: number;
}

export interface PosItem {
  id: string;
  hotelId?: string;
  name: string;
  category: string;
  subcategory?: string;
  price: number;
  isVeg?: boolean;
  available?: boolean;
  variants?: PosItemVariant[];
  gstRate?: number;
}

export interface PosOrder {
  id: string;
  hotelId?: string;
  orderNumber?: string;
  orderType?: 'Dine-In' | 'Room Service' | 'Takeaway' | string;
  roomNumber?: string;
  tableNo?: string;
  bookingId?: string;
  checkInId?: string;
  guestName?: string;
  items: Array<{
    itemId?: string;
    name: string;
    variantName?: string;
    quantity: number;
    price: number;
  }>;
  subtotal?: number;
  discount?: number;
  gstAmount?: number;
  grandTotal?: number;
  totalAmount?: number;
  paymentMethod?: string;
  postedToRoom?: boolean;
  postToRoom?: boolean;
  status?: string;
  kotStatus?: string;
  date?: string;
  createdAt?: string;
}

export interface HousekeepingLog {
  id: string;
  hotelId?: string;
  roomNumber: string;
  assignedStaff: string;
  cleaningType: string;
  status: string;
  notes?: string;
  date?: string;
}

export interface LaundryOrder {
  id: string;
  hotelId?: string;
  roomNumber: string;
  guestName: string;
  itemsSummary: string;
  amount: number;
  status: string;
  date?: string;
}

export interface LostFoundItem {
  id: string;
  hotelId?: string;
  itemName: string;
  roomNumber: string;
  foundBy: string;
  status: string;
  dateFound?: string;
  notes?: string;
}

export interface InventoryProduct {
  id: string;
  hotelId?: string;
  name: string;
  category: string;
  unit: string;
  currentStock: number;
  minStockLevel: number;
  unitPrice: number;
}

export interface InventoryPurchase {
  id: string;
  hotelId?: string;
  supplierName: string;
  itemName: string;
  quantity: number;
  totalAmount: number;
  date?: string;
  status?: string;
}

export interface SupplierRecord {
  id: string;
  hotelId?: string;
  name: string;
  phone?: string;
  category?: string;
  pendingBalance?: number;
}

export interface OtaChannel {
  id: string;
  hotelId?: string;
  name: string;
  commissionPct?: number;
  status?: string;
  lastSyncedAt?: string;
}

export interface TravelAgent {
  id: string;
  hotelId?: string;
  name: string;
  agencyName?: string;
  phone?: string;
  commissionRate?: number;
}

export interface Expense {
  id: string;
  hotelId?: string;
  title?: string;
  category: string;
  vendorName?: string;
  description?: string;
  amount: number;
  paymentMethod?: string;
  date?: string;
  approvalStatus?: string;
}

export interface PettyCashRecord {
  id: string;
  hotelId?: string;
  type: 'Cash In' | 'Cash Out' | string;
  description: string;
  amount: number;
  date?: string;
}

export interface CashBankAccount {
  id: string;
  hotelId?: string;
  accountName: string;
  accountType: string;
  bankName?: string;
  accountNumber?: string;
  balance: number;
}

export interface FinanceVoucher {
  id: string;
  hotelId?: string;
  voucherNo: string;
  voucherType: 'Payment' | 'Receipt' | string;
  partyName: string;
  amount: number;
  paymentMode: string;
  narration?: string;
  date: string;
}

export interface DailyClosing {
  id: string;
  hotelId?: string;
  date: string;
  shift?: string;
  openingCash?: number;
  cashCollected?: number;
  upiCollected?: number;
  expensesTotal?: number;
  closingCash?: number;
  closedBy?: string;
  notes?: string;
}

export interface WaterBottleLog {
  id: string;
  hotelId?: string;
  recordType?: string;
  roomNumber?: string;
  guestName?: string;
  bookingId?: string;
  checkInId?: string;
  totalBottles?: number;
  complimentaryQty?: number;
  chargeableQty?: number;
  ratePerBottle?: number;
  amount?: number;
  chargeAmount?: number;
  configuredAmount?: number;
  serviceName?: string;
  date?: string;
}

export interface StaffMember {
  id: string;
  hotelId?: string;
  employeeId?: string;
  name: string;
  department: string;
  designation?: string;
  role?: string;
  mobile?: string;
  email?: string;
  salary?: number;
  username?: string;
  plainPassword?: string;
  status?: string;
  shiftTiming?: string;
  allowedModules?: string[];
  attendanceHistory?: Record<string, 'Present' | 'Half-Day' | 'Absent'>;
  leaveHistory?: Array<{ id: string; date: string; reason: string; status: string }>;
}

export interface AuditLogItem {
  id: string;
  hotelId?: string;
  action: string;
  performedBy: string;
  details: string;
  dateTime: string;
}

export interface AppNotificationItem {
  id: string;
  hotelId?: string;
  title: string;
  message: string;
  type?: string;
  severity?: string;
  read?: boolean;
  createdAt?: string;
}

export interface PmsStateSnapshot {
  _stateRevision?: number;
  hotels: HotelProfile[];
  rooms: Room[];
  bookings: Booking[];
  checkins: GuestCheckIn[];
  invoices: Invoice[];
  posItems: PosItem[];
  posCategories?: Array<{ id: string; name: string; subcategories?: string[] }>;
  posTables?: Array<{ id: string; name: string; capacity?: number; status?: string }>;
  posOrders: PosOrder[];
  posAdvanceBookings: any[];
  cleaningLogs: HousekeepingLog[];
  laundryOrders: LaundryOrder[];
  lostAndFound: LostFoundItem[];
  inventoryProducts: InventoryProduct[];
  inventoryPurchases: InventoryPurchase[];
  vendors: SupplierRecord[];
  otaChannels: OtaChannel[];
  travelAgents: TravelAgent[];
  expenses: Expense[];
  pettyCash: PettyCashRecord[];
  cashBankAccounts: CashBankAccount[];
  vouchers: FinanceVoucher[];
  handovers?: any[];
  ownerPayments: any[];
  reimbursements: any[];
  otherIncome?: any[];
  dailyClosings: DailyClosing[];
  waterBottles: WaterBottleLog[];
  staff: StaffMember[];
  rolePermissions?: Array<{ id: string; roleName: string; allowedModules: string[] }>;
  auditLogs: AuditLogItem[];
  notifications: AppNotificationItem[];
  packages?: any[];
  systemWebsite?: any;
}

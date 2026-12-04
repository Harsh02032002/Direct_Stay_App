import { Booking, GuestCheckIn, HotelProfile, Invoice } from '../../types/pms';
import { formatDdmmyyyy, formatINR } from '../utils/formatters';

export function buildClassicInvoiceHtml(invoice: Invoice, hotel?: HotelProfile | null): string {
  const isGst = !invoice.isWithoutGst && Number(invoice.gst || invoice.taxAmount || 0) > 0;
  const title =
    invoice.documentType === 'CreditNote'
      ? 'CREDIT NOTE'
      : isGst
      ? 'TAX INVOICE'
      : 'BILL OF SUPPLY';
  const cgst = Number(invoice.cgst ?? Number(invoice.gst || 0) / 2);
  const sgst = Number(invoice.sgst ?? Number(invoice.gst || 0) / 2);
  const grandTotal = Number(invoice.finalAmount ?? invoice.totalAmount ?? 0);
  const paid = Number(invoice.paidAmount ?? invoice.advancePaid ?? 0);
  const bal = Math.max(0, grandTotal - paid);

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"/><style>
body{font-family:Arial,sans-serif;font-size:12px;color:#111;padding:18px;}
.box{border:1.5px solid #111;max-width:760px;margin:0 auto;}
.hdr{text-align:center;padding:10px;border-bottom:1.5px solid #111;}
.hdr h1{margin:0;font-size:18px;letter-spacing:0.6px;}
.hdr p{margin:2px 0;font-size:11px;}
.meta{display:flex;justify-content:space-between;padding:8px 12px;border-bottom:1px solid #111;}
table{width:100%;border-collapse:collapse;}
th,td{border:1px solid #111;padding:6px 8px;text-align:left;}
th{background:#f5f5f5;font-size:11px;}
.r{text-align:right;}
.tot{font-weight:bold;background:#fafafa;}
.ftr{display:flex;justify-content:space-between;padding:18px 12px 10px;}
</style></head><body>
<div class="box">
  <div class="hdr">
    <h1>${hotel?.name || 'DIRECTSTAY HOTEL'}</h1>
    <p>${hotel?.address || ''} ${hotel?.phoneNumber ? `| Ph: ${hotel.phoneNumber}` : ''}</p>
    ${hotel?.gstNumber ? `<p><strong>GSTIN:</strong> ${hotel.gstNumber}</p>` : ''}
    <p style="margin-top:6px;font-weight:bold;text-decoration:underline;">${title}</p>
  </div>
  <div class="meta">
    <div>
      <div><strong>Guest:</strong> ${invoice.guestName}</div>
      ${invoice.companyName ? `<div><strong>Company:</strong> ${invoice.companyName}</div>` : ''}
      ${invoice.guestGstNumber || invoice.gstNumber ? `<div><strong>Guest GSTIN:</strong> ${invoice.guestGstNumber || invoice.gstNumber}</div>` : ''}
      <div><strong>Mobile:</strong> ${invoice.guestMobile || invoice.mobile || '-'}</div>
    </div>
    <div style="text-align:right;">
      <div><strong>Invoice No:</strong> ${invoice.invoiceNumber}</div>
      <div><strong>Date:</strong> ${formatDdmmyyyy(invoice.dateCreated || invoice.date)}</div>
      <div><strong>Room:</strong> ${invoice.roomNumber} (${invoice.nights || 1} Night)</div>
      <div><strong>Stay:</strong> ${formatDdmmyyyy(invoice.checkInDate)} to ${formatDdmmyyyy(invoice.checkOutDate)}</div>
    </div>
  </div>
  <table>
    <thead><tr><th>Particulars</th><th class="r">SAC</th><th class="r">Amount (₹)</th></tr></thead>
    <tbody>
      ${Number(invoice.roomCharges) > 0 ? `<tr><td>Room Tariff Charges</td><td class="r">996311</td><td class="r">${formatINR(invoice.roomCharges)}</td></tr>` : ''}
      ${Number(invoice.foodCharges) > 0 ? `<tr><td>Food &amp; Beverage Charges</td><td class="r">996331</td><td class="r">${formatINR(invoice.foodCharges)}</td></tr>` : ''}
      ${Number(invoice.waterCharges) > 0 ? `<tr><td>Water Bottle Charges</td><td class="r">996331</td><td class="r">${formatINR(invoice.waterCharges)}</td></tr>` : ''}
      ${Number(invoice.laundryCharges) > 0 ? `<tr><td>Laundry Charges</td><td class="r">999712</td><td class="r">${formatINR(invoice.laundryCharges)}</td></tr>` : ''}
      ${Number(invoice.serviceCharges) > 0 ? `<tr><td>Extra Services</td><td class="r">996311</td><td class="r">${formatINR(invoice.serviceCharges)}</td></tr>` : ''}
      ${Number(invoice.fineCharges) > 0 ? `<tr><td>Damage Fine (GST Exempt)</td><td class="r">-</td><td class="r">${formatINR(invoice.fineCharges)}</td></tr>` : ''}
      ${Number(invoice.otherCharges) > 0 ? `<tr><td>Other Charges</td><td class="r">996311</td><td class="r">${formatINR(invoice.otherCharges)}</td></tr>` : ''}
      ${Number(invoice.discount) > 0 ? `<tr><td>Discount</td><td class="r">-</td><td class="r">- ${formatINR(invoice.discount)}</td></tr>` : ''}
      ${isGst ? `<tr><td>CGST (${(Number(invoice.gstRate || 5) / 2).toFixed(1)}%)</td><td class="r">-</td><td class="r">${formatINR(cgst)}</td></tr>` : ''}
      ${isGst ? `<tr><td>SGST (${(Number(invoice.gstRate || 5) / 2).toFixed(1)}%)</td><td class="r">-</td><td class="r">${formatINR(sgst)}</td></tr>` : ''}
      <tr class="tot"><td colspan="2">GRAND TOTAL</td><td class="r">${formatINR(grandTotal)}</td></tr>
      <tr><td colspan="2">Amount Received (${invoice.paymentMethod || 'Cash'})</td><td class="r">${formatINR(paid)}</td></tr>
      <tr class="tot"><td colspan="2">BALANCE DUE</td><td class="r">${formatINR(bal)}</td></tr>
    </tbody>
  </table>
  <div class="ftr">
    <div>Guest Signature</div>
    <div>For ${hotel?.name || 'Hotel'} (Authorized Signatory)</div>
  </div>
</div></body></html>`;
}

export function buildGrcSlipHtml(
  booking: Booking,
  checkin?: GuestCheckIn | null,
  hotel?: HotelProfile | null
): string {
  const grc = checkin?.grcNumber || booking.grcNumber || booking.bookingNo || booking.id;
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"/><style>
body{font-family:Arial,sans-serif;font-size:12px;padding:18px;color:#111;}
.card{border:1.5px solid #111;padding:14px;max-width:700px;margin:0 auto;}
h2{margin:0 0 4px;text-align:center;}
table{width:100%;border-collapse:collapse;margin-top:10px;}
td{border:1px solid #333;padding:6px 8px;}
</style></head><body>
<div class="card">
  <h2>${hotel?.name || 'DIRECTSTAY HOTEL'} — GUEST REGISTRATION CARD (GRC)</h2>
  <div style="text-align:center;font-size:11px;">GRC No: <strong>${grc}</strong></div>
  <table>
    <tr><td><strong>Guest Name:</strong> ${booking.guestName}</td><td><strong>Mobile:</strong> ${booking.mobile || '-'}</td></tr>
    <tr><td><strong>Room No:</strong> ${booking.roomNumber} (${booking.roomType || 'Standard'})</td><td><strong>Pax:</strong> ${booking.adults || 1}A / ${booking.children || 0}C</td></tr>
    <tr><td><strong>Check-In:</strong> ${formatDdmmyyyy(booking.checkInDate)}</td><td><strong>Check-Out:</strong> ${formatDdmmyyyy(booking.checkOutDate)}</td></tr>
    <tr><td><strong>ID Proof:</strong> ${checkin?.idType || booking.idType || 'Aadhaar'} — ${checkin?.aadhaarNumber || booking.aadhaarNumber || '-'}</td><td><strong>Source:</strong> ${booking.bookingSource || 'Direct'}</td></tr>
    <tr><td colspan="2"><strong>Address:</strong> ${checkin?.address || booking.address || '-'}</td></tr>
    <tr><td><strong>Total Payable:</strong> ${formatINR(booking.totalPayable ?? booking.bookingAmount)}</td><td><strong>Advance Paid:</strong> ${formatINR(booking.amountPaid ?? booking.advanceAmount)} (${booking.paymentMethod || 'Cash'})</td></tr>
  </table>
  <div style="display:flex;justify-content:space-between;margin-top:34px;">
    <span>Guest Signature</span>
    <span>Receptionist Signature</span>
  </div>
</div></body></html>`;
}

export const buildInvoiceHtml = buildClassicInvoiceHtml;

export function buildGrcHtml(stay: GuestCheckIn | Booking, hotel?: HotelProfile | null): string {
  const b = stay as any;
  const bookingLike: Booking = {
    id: b.bookingId || b.id,
    grcNumber: b.grcNumber,
    guestName: b.guestName || 'Guest',
    mobile: b.mobile || b.phone || '',
    roomNumber: b.roomNumber || '',
    roomType: b.roomType || 'Standard',
    checkInDate: b.checkInDate || '',
    checkOutDate: b.checkOutDate || '',
    nights: b.nights || 1,
    adults: b.adults || 1,
    children: b.children || 0,
    advanceAmount: b.advancePaid ?? b.advanceAmount ?? 0,
    paymentMethod: b.paymentMethod || 'Cash',
    bookingSource: b.bookingSource || 'Direct',
    status: b.status || 'Checked In',
    bookingAmount: b.bookingAmount ?? b.roomRate ?? 0,
    idType: b.idType,
    aadhaarNumber: b.idNumber || b.aadhaarNumber,
    address: b.address,
  };
  return buildGrcSlipHtml(bookingLike, stay as GuestCheckIn, hotel);
}

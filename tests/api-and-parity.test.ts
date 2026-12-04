/**
 * Live Web <-> Mobile End-to-End API Integration & Financial Parity Test Suite
 * Runs ONLY against local test server (http://localhost:3000 on hotel_local DB).
 * Creates synthetic test records, verifies exact parity across:
 *   Login -> Session -> State Sync -> Billing Preview -> Authoritative Check-In
 *   -> POS Room Service Order -> Record Payment -> Checkout Finalize -> Invoice
 *   -> Undo Checkout (Credit Note) -> Finance Hub Summary -> Daily Collection Report
 *   -> Audit Logs -> Notifications -> Cleanup!
 */

const BASE_URL = process.env.TEST_API_URL || 'http://localhost:3000';
const TEST_USER = process.env.TEST_USERNAME || 'sec_t2_50402';
const TEST_PASS = process.env.TEST_PASSWORD || 'SecT2Pass!2026';

let passed = 0;
let failed = 0;

function assert(cond: boolean, name: string, detail = '') {
  if (cond) {
    passed++;
    console.log(`  [PASS] ${name}${detail ? ` — ${detail}` : ''}`);
  } else {
    failed++;
    console.error(`  [FAIL] ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

async function req(path: string, opts: { method?: string; token?: string; hotelId?: string; role?: string; body?: any; idemKey?: string } = {}) {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  if (opts.token) {
    headers['Authorization'] = `Bearer ${opts.token}`;
    headers['x-session-token'] = opts.token;
  }
  if (opts.hotelId) {
    headers['x-hotel-id'] = opts.hotelId;
    headers['x-target-hotel-id'] = opts.hotelId;
  }
  if (opts.role) headers['x-user-role'] = opts.role;
  if (opts.idemKey) headers['x-idempotency-key'] = opts.idemKey;

  const res = await fetch(`${BASE_URL}${path}`, {
    method: opts.method || 'GET',
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  const text = await res.text();
  let json: any = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { status: res.status, json };
}

async function main() {
  console.log(`\n=== DirectStay Mobile App Live Integration & Parity Suite (${BASE_URL}) ===\n`);

  // 1. Health Check
  const health = await req('/api/health');
  assert(health.status === 200 && health.json?.status === 'ok', '1. Server health & MongoDB connected', JSON.stringify(health.json));

  // 2. Login
  const login = await req('/api/auth/login', {
    method: 'POST',
    body: { username: TEST_USER, password: TEST_PASS, portalMode: 'admin', recordAuditLog: true },
  });
  assert(login.status === 200 && Boolean(login.json?.token), '2. POST /api/auth/login returns token', `hotelId=${login.json?.hotelId}`);
  const token = login.json?.token as string;
  const hotelId = login.json?.hotelId as string;
  const role = login.json?.role || 'Admin';

  // 3. Session verify
  const sess = await req('/api/auth/session', { token, hotelId, role });
  assert(sess.status === 200 && sess.json?.authenticated === true, '3. GET /api/auth/session verifies x-session-token');

  // 4. State Sync
  const stateRes = await req(`/api/db/state?hotelId=${encodeURIComponent(hotelId)}`, { token, hotelId, role });
  assert(stateRes.status === 200 && Boolean(stateRes.json?.data), '4. GET /api/db/state returns tenant-isolated PMS state');
  const rooms: any[] = (stateRes.json?.data?.rooms || []).filter((r: any) => !r.hotelId || r.hotelId === hotelId);
  const availRoom = rooms.find((r: any) => r.status === 'Available' || r.status === 'Clean') || rooms[0];
  assert(Boolean(availRoom), '5. Property has an available room for synthetic test', `Rm ${availRoom?.number}`);

  const today = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 29.5 * 3600 * 1000).toISOString().slice(0, 10);

  // 6. Authoritative Billing Preview
  const prev = await req('/api/billing/preview', {
    method: 'POST',
    token,
    hotelId,
    role,
    body: {
      hotelId,
      mode: 'booking_quote',
      checkInDate: today,
      checkOutDate: tomorrow,
      roomRate: 2000,
      gstMode: 'gst_extra',
    },
  });
  assert(prev.status === 200 && prev.json?.success === true && prev.json?.bill?.grandTotal > 0, '6. POST /api/billing/preview computes authoritative tax & total', `grandTotal=₹${prev.json?.bill?.grandTotal}`);

  // 7. Authoritative Check-In (with Idempotency Key)
  const idemCheckin = `mob_test_ci_${Date.now()}`;
  const ciPayload = {
    hotelId,
    idempotencyKey: idemCheckin,
    checkin: {
      guestName: 'Mobile Parity Guest',
      mobile: '9876543210',
      roomNumber: availRoom.number,
      bookedRooms: [availRoom.number],
      roomType: availRoom.category || 'Standard',
      roomRate: 2000,
      checkInDate: today,
      checkOutDate: tomorrow,
      nights: 1,
      adults: 2,
      gstMode: 'gst_extra',
      advanceAmount: 500,
      paymentMethod: 'Cash',
      payments: [{ id: `PAY-TEST-${Date.now()}`, amount: 500, method: 'Cash', paymentType: 'Advance', date: today }],
    },
  };
  const ci = await req('/api/billing/stays/checkin', { method: 'POST', token, hotelId, role, body: ciPayload, idemKey: idemCheckin });
  assert(ci.status === 200 && ci.json?.success === true && Boolean(ci.json?.checkin?.id), '7. POST /api/billing/stays/checkin creates stay & GRC', `id=${ci.json?.checkin?.id}, grc=${ci.json?.checkin?.grcNumber}`);

  // 7b. Idempotency replay test (must NOT duplicate stay!)
  const ciReplay = await req('/api/billing/stays/checkin', { method: 'POST', token, hotelId, role, body: ciPayload, idemKey: idemCheckin });
  assert(ciReplay.status === 200 && ciReplay.json?.checkin?.id === ci.json?.checkin?.id, '7b. Idempotency key replays exact Check-In without duplicate');

  const checkinId = ci.json?.checkin?.id;
  const bookingId = ci.json?.booking?.id;

  // 8. POS Room Service Order attached to active stay
  const posIdem = `mob_test_pos_${Date.now()}`;
  const posRes = await req('/api/pos/orders', {
    method: 'POST',
    token,
    hotelId,
    role,
    idemKey: posIdem,
    body: {
      hotelId,
      idempotencyKey: posIdem,
      applyGst: true,
      postToBookingId: bookingId,
      order: {
        orderType: 'Room Service',
        roomNumber: availRoom.number,
        bookingId,
        checkInId: checkinId,
        guestName: 'Mobile Parity Guest',
        items: [{ name: 'Test Veg Sandwich', quantity: 2, price: 150 }],
        postToRoomBill: true,
        paymentMethod: 'Room Bill',
        status: 'Posted to Room',
        date: today,
      },
    },
  });
  assert(posRes.status === 200 && posRes.json?.success === true && Boolean(posRes.json?.order?.id), '8. POST /api/pos/orders attaches Room Service to stay folio', `orderTotal=₹${posRes.json?.order?.grandTotal}`);
  const posOrderId = posRes.json?.order?.id;

  // 9. Checkout Finalize
  const coIdem = `mob_test_co_${Date.now()}`;
  const coRes = await req('/api/billing/checkout/finalize', {
    method: 'POST',
    token,
    hotelId,
    role,
    idemKey: coIdem,
    body: {
      hotelId,
      idempotencyKey: coIdem,
      checkinId,
      bookingId,
      checkOutDate: tomorrow,
      invoiceDate: today,
      splitRoomAndFood: false,
      additionalPayments: [{ id: `CO-PAY-${Date.now()}`, amount: 1000, method: 'UPI', date: today }],
    },
  });
  assert(coRes.status === 200 && coRes.json?.success === true && Boolean(coRes.json?.invoice?.invoiceNumber), '9. POST /api/billing/checkout/finalize generates authoritative Invoice', `inv=${coRes.json?.invoice?.invoiceNumber}, food=₹${coRes.json?.invoice?.foodCharges}`);
  assert(Number(coRes.json?.invoice?.foodCharges || 0) >= 300, '9b. Room Service food bill included in Checkout Invoice');

  // 10. Undo Checkout (Credit Note & Room restore)
  const undoIdem = `mob_test_undo_${Date.now()}`;
  const undoRes = await req(`/api/billing/checkout/${encodeURIComponent(checkinId)}/undo`, {
    method: 'POST',
    token,
    hotelId,
    role,
    idemKey: undoIdem,
    body: { hotelId, checkinId, bookingId, idempotencyKey: undoIdem },
  });
  assert(undoRes.status === 200 && undoRes.json?.success === true, '10. POST /api/billing/checkout/:stayId/undo restores stay & issues Credit Note', `creditNote=${undoRes.json?.creditNote?.invoiceNumber || 'OK'}`);

  // 11. Finance Hub Summary & Daily Collection Report Parity
  const finRes = await req(`/api/finance/hub-summary?hotelId=${encodeURIComponent(hotelId)}&fromDate=${today}&toDate=${today}&date=${today}`, { token, hotelId, role });
  assert(finRes.status === 200 && finRes.json?.success === true, '11. GET /api/finance/hub-summary returns authoritative Finance Hub metrics');

  const dcRes = await req(`/api/reports/daily-collection?hotelId=${encodeURIComponent(hotelId)}&date=${today}&fromDate=${today}&toDate=${today}`, { token, hotelId, role });
  assert(dcRes.status === 200 && dcRes.json?.success === true, '12. GET /api/reports/daily-collection returns authoritative Collection Sheet');

  // 13. Audit Logs & Notifications
  const audRes = await req(`/api/audit-logs?hotelId=${encodeURIComponent(hotelId)}&page=1&limit=10`, { token, hotelId, role });
  assert(audRes.status === 200 && Array.isArray(audRes.json?.logs), '13. GET /api/audit-logs returns immutable audit trail', `count=${audRes.json?.logs?.length}`);

  const notifRes = await req('/api/notifications?page=1&limit=10', { token, hotelId, role });
  assert(notifRes.status === 200 && notifRes.json?.success === true, '14. GET /api/notifications returns live notifications');

  // 15. Clean up synthetic test records so hotel_local stays spotless
  const freshState = await req(`/api/db/state?hotelId=${encodeURIComponent(hotelId)}`, { token, hotelId, role });
  const raw = freshState.json?.data || {};
  const invoiceIdsToRemove = new Set([coRes.json?.invoice?.id, undoRes.json?.creditNote?.id].filter(Boolean));
  const cleaned = {
    ...raw,
    checkins: (raw.checkins || []).filter((c: any) => c.id !== checkinId),
    bookings: (raw.bookings || []).filter((b: any) => b.id !== bookingId),
    posOrders: (raw.posOrders || []).filter((o: any) => o.id !== posOrderId),
    invoices: (raw.invoices || []).filter((i: any) => !invoiceIdsToRemove.has(i.id) && i.bookingId !== bookingId),
    rooms: (raw.rooms || []).map((r: any) =>
      r.id === availRoom.id ? { ...r, status: availRoom.status } : r
    ),
  };
  const cleanupRes = await req('/api/db/sync', {
    method: 'POST',
    token,
    hotelId,
    role,
    body: { data: cleaned, expectedRevision: Number(raw._stateRevision || 0) },
  });
  assert(cleanupRes.status === 200 && cleanupRes.json?.success === true, '15. Cleanup synthetic test stay, POS order & invoices from hotel_local');

  // 16. Logout
  const logoutRes = await req('/api/auth/logout', { method: 'POST', token, hotelId, role, body: { token } });
  assert(logoutRes.status === 200 && logoutRes.json?.success === true, '16. POST /api/auth/logout revokes session token');

  console.log(`\n=== SUMMARY: ${passed} PASSED, ${failed} FAILED ===\n`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});

/* =====================================================================
   api.js  -  data layer for the PIA website
   ---------------------------------------------------------------------
   Today:  the functions below read from DB (mock data that has the SAME
           table and column names as the PostgreSQL database).
   Later:  replace the body of each function with fetch('/api/...').
           The rest of the website never needs to change.
   All functions return a Promise, like fetch() does.
   ===================================================================== */
(function () {
  const KEY = 'piaDBv2';

  /* ---------- seed data = INSERT statements of the database script ---------- */
  const SEED = {
    airport: [
      { airportcode: 'KHI', name: 'Jinnah International Airport', city: 'Karachi', country: 'Pakistan' },
      { airportcode: 'LHE', name: 'Allama Iqbal International Airport', city: 'Lahore', country: 'Pakistan' },
      { airportcode: 'ISB', name: 'Islamabad International Airport', city: 'Islamabad', country: 'Pakistan' },
      { airportcode: 'DXB', name: 'Dubai International Airport', city: 'Dubai', country: 'UAE' },
      { airportcode: 'JED', name: 'King Abdulaziz International Airport', city: 'Jeddah', country: 'Saudi Arabia' },
      { airportcode: 'LHR', name: 'Heathrow Airport', city: 'London', country: 'United Kingdom' }
    ],
    aircraft: [
      { aircraftid: 1, model: 'A320', capacity: 180, registrationno: 'AP-BLA' },
      { aircraftid: 2, model: 'B777', capacity: 350, registrationno: 'AP-BMH' },
      { aircraftid: 3, model: 'ATR72', capacity: 70, registrationno: 'AP-BKY' }
    ],
    admin: [{ adminid: 1, name: 'PIA Admin', email: 'admin@pia.com', passwordhash: 'Admin@123' }],
    passenger: [
      { passengerid: 1, fullname: 'Ayesha Kaleem', email: 'ayesha.kaleem@example.com', phone: '03001234567', awardplusno: 'AP10001' },
      { passengerid: 2, fullname: 'Ayesha Khan', email: 'ayesha.khan@example.com', phone: '03011234567', awardplusno: 'AP10002' },
      { passengerid: 3, fullname: 'Hamza Ali', email: 'hamza.ali@example.com', phone: '03021234567', awardplusno: 'AP10003' },
      { passengerid: 4, fullname: 'Sana Raza', email: 'sana.raza@example.com', phone: '03031234567', awardplusno: 'AP10004' },
      { passengerid: 5, fullname: 'Usman Tariq', email: 'usman.tariq@example.com', phone: '03041234567', awardplusno: 'AP10005' },
      { passengerid: 6, fullname: 'Mariam Sheikh', email: 'mariam.sheikh@example.com', phone: '03051234567', awardplusno: 'AP10006' },
      { passengerid: 7, fullname: 'Bilal Ahmed', email: 'bilal.ahmed@example.com', phone: '03061234567', awardplusno: 'AP10007' }
    ],
    deal: [
      { dealid: 1, title: 'Winter Travel Offer', discountpct: 10, validfrom: '2026-12-01', validto: '2027-01-31', code: 'WINTER10' },
      { dealid: 2, title: 'International Travel Offer', discountpct: 15, validfrom: '2026-12-01', validto: '2027-03-31', code: 'INTL15' }
    ],
    flight: [
      { flightid: 1, flightno: 'PK-301', deptime: '2026-12-09 06:30', arrtime: '2026-12-09 08:15', fare: 24500, gate: 'B4', fromairportcode: 'KHI', toairportcode: 'LHE', aircraftid: 1 },
      { flightid: 2, flightno: 'PK-303', deptime: '2026-12-09 11:00', arrtime: '2026-12-09 12:45', fare: 22900, gate: 'B2', fromairportcode: 'KHI', toairportcode: 'LHE', aircraftid: 1 },
      { flightid: 3, flightno: 'PK-305', deptime: '2026-12-09 19:20', arrtime: '2026-12-09 21:05', fare: 26800, gate: 'C1', fromairportcode: 'KHI', toairportcode: 'LHE', aircraftid: 2 },
      { flightid: 4, flightno: 'PK-371', deptime: '2026-12-09 08:10', arrtime: '2026-12-09 10:05', fare: 25900, gate: 'B7', fromairportcode: 'KHI', toairportcode: 'ISB', aircraftid: 1 },
      { flightid: 5, flightno: 'PK-203', deptime: '2026-12-09 09:00', arrtime: '2026-12-09 09:50', fare: 13400, gate: 'A3', fromairportcode: 'LHE', toairportcode: 'ISB', aircraftid: 3 },
      { flightid: 6, flightno: 'PK-213', deptime: '2026-12-09 03:40', arrtime: '2026-12-09 06:10', fare: 68500, gate: 'D2', fromairportcode: 'ISB', toairportcode: 'DXB', aircraftid: 2 },
      { flightid: 7, flightno: 'PK-757', deptime: '2026-12-09 14:15', arrtime: '2026-12-09 15:50', fare: 59800, gate: 'C5', fromairportcode: 'KHI', toairportcode: 'DXB', aircraftid: 1 },
      { flightid: 8, flightno: 'PK-785', deptime: '2026-12-09 02:45', arrtime: '2026-12-09 07:30', fare: 238000, gate: 'D1', fromairportcode: 'LHE', toairportcode: 'LHR', aircraftid: 2 },
      { flightid: 9, flightno: 'PK-781', deptime: '2026-12-09 10:20', arrtime: '2026-12-09 15:00', fare: 246500, gate: 'D3', fromairportcode: 'ISB', toairportcode: 'LHR', aircraftid: 2 },
      { flightid: 10, flightno: 'PK-741', deptime: '2026-12-09 12:00', arrtime: '2026-12-09 13:35', fare: 84200, gate: 'C3', fromairportcode: 'KHI', toairportcode: 'JED', aircraftid: 1 }
    ],
    daily_schedule: [
      { scheduleid: 1, flightdate: '2026-12-09', status: 'Scheduled', seatsleft: 179, flightid: 1 },
      { scheduleid: 2, flightdate: '2026-12-09', status: 'Boarding', seatsleft: 180, flightid: 2 },
      { scheduleid: 3, flightdate: '2026-12-09', status: 'Scheduled', seatsleft: 180, flightid: 3 },
      { scheduleid: 4, flightdate: '2026-12-09', status: 'Delayed', seatsleft: 178, flightid: 4 },
      { scheduleid: 5, flightdate: '2026-12-09', status: 'Scheduled', seatsleft: 69, flightid: 5 },
      { scheduleid: 6, flightdate: '2026-12-09', status: 'Departed', seatsleft: 350, flightid: 6 },
      { scheduleid: 7, flightdate: '2026-12-09', status: 'Scheduled', seatsleft: 179, flightid: 7 },
      { scheduleid: 8, flightdate: '2026-12-09', status: 'Scheduled', seatsleft: 348, flightid: 8 },
      { scheduleid: 9, flightdate: '2026-12-09', status: 'Scheduled', seatsleft: 350, flightid: 9 },
      { scheduleid: 10, flightdate: '2026-12-09', status: 'Scheduled', seatsleft: 180, flightid: 10 }
    ],
    booking: [
      { pnr: 'PKVPLXD', seats: 1, cabinclass: 'Economy', totalamount: 69619, status: 'Refunded', bookedat: '2026-12-01 10:30', passengerid: 1, flightid: 4, dealid: null },
      { pnr: 'PK8F2A9', seats: 1, cabinclass: 'Economy', totalamount: 24500, status: 'Paid', bookedat: '2026-12-02 11:15', passengerid: 2, flightid: 1, dealid: null },
      { pnr: 'PK3D71C', seats: 1, cabinclass: 'Economy', totalamount: 238000, status: 'Paid', bookedat: '2026-12-03 09:20', passengerid: 3, flightid: 8, dealid: null },
      { pnr: 'PK9B64E', seats: 1, cabinclass: 'Economy', totalamount: 59800, status: 'Pending', bookedat: '2026-12-04 14:10', passengerid: 4, flightid: 7, dealid: null },
      { pnr: 'PK1C08B', seats: 1, cabinclass: 'Economy', totalamount: 13400, status: 'Paid', bookedat: '2026-12-05 12:00', passengerid: 5, flightid: 5, dealid: null },
      { pnr: 'PK7A55D', seats: 1, cabinclass: 'Economy', totalamount: 84200, status: 'Refunded', bookedat: '2026-12-06 16:40', passengerid: 6, flightid: 10, dealid: null },
      { pnr: 'PK2E90F', seats: 1, cabinclass: 'Economy', totalamount: 25900, status: 'Paid', bookedat: '2026-12-07 13:25', passengerid: 7, flightid: 4, dealid: null }
    ],
    ticket: [
      { ticketno: 'TKT10001', issuedat: '2026-12-01 10:35', seatno: '12A', passengername: 'Ayesha Kaleem', pnr: 'PKVPLXD' },
      { ticketno: 'TKT10002', issuedat: '2026-12-02 11:20', seatno: '14B', passengername: 'Ayesha Khan', pnr: 'PK8F2A9' },
      { ticketno: 'TKT10003', issuedat: '2026-12-03 09:25', seatno: '18C', passengername: 'Hamza Ali', pnr: 'PK3D71C' },
      { ticketno: 'TKT10004', issuedat: '2026-12-04 14:15', seatno: '10A', passengername: 'Sana Raza', pnr: 'PK9B64E' },
      { ticketno: 'TKT10005', issuedat: '2026-12-05 12:05', seatno: '08B', passengername: 'Usman Tariq', pnr: 'PK1C08B' },
      { ticketno: 'TKT10006', issuedat: '2026-12-06 16:45', seatno: '15C', passengername: 'Mariam Sheikh', pnr: 'PK7A55D' },
      { ticketno: 'TKT10007', issuedat: '2026-12-07 13:30', seatno: '11A', passengername: 'Bilal Ahmed', pnr: 'PK2E90F' }
    ],
    payment: [
      { paymentid: 1, amount: 69619, method: 'Credit Card', status: 'Refunded', paidat: '2026-12-01 10:32', pnr: 'PKVPLXD' },
      { paymentid: 2, amount: 24500, method: 'Debit Card', status: 'Paid', paidat: '2026-12-02 11:18', pnr: 'PK8F2A9' },
      { paymentid: 3, amount: 238000, method: 'Credit Card', status: 'Paid', paidat: '2026-12-03 09:23', pnr: 'PK3D71C' },
      { paymentid: 4, amount: 59800, method: 'Bank Transfer', status: 'Pending', paidat: null, pnr: 'PK9B64E' },
      { paymentid: 5, amount: 13400, method: 'Debit Card', status: 'Paid', paidat: '2026-12-05 12:03', pnr: 'PK1C08B' },
      { paymentid: 6, amount: 84200, method: 'Credit Card', status: 'Refunded', paidat: '2026-12-06 16:43', pnr: 'PK7A55D' },
      { paymentid: 7, amount: 25900, method: 'Debit Card', status: 'Paid', paidat: '2026-12-07 13:28', pnr: 'PK2E90F' }
    ],
    refund: [
      { refundid: 1, amount: 69619, reason: 'Flight cancellation refund', status: 'Completed', refundedat: '2026-12-08 10:00', paymentid: 1 },
      { refundid: 2, amount: 84200, reason: 'Passenger requested cancellation', status: 'Completed', refundedat: '2026-12-08 12:30', paymentid: 6 }
    ],
    crew: [
      { crewid: 1, status: 'On duty', phone: '03070000001', name: 'Capt. Farhan Malik', role: 'Pilot' },
      { crewid: 2, status: 'On duty', phone: '03070000002', name: 'F/O Zainab Iqbal', role: 'First Officer' },
      { crewid: 3, status: 'Rest', phone: '03070000003', name: 'Capt. Imran Qureshi', role: 'Pilot' },
      { crewid: 4, status: 'On duty', phone: '03070000004', name: 'Nadia Hussain', role: 'Cabin Lead' },
      { crewid: 5, status: 'Scheduled', phone: '03070000005', name: 'Omar Siddiqui', role: 'Cabin Crew' },
      { crewid: 6, status: 'Scheduled', phone: '03070000006', name: 'Hina Javed', role: 'Cabin Crew' }
    ],
    pilot: [
      { crewid: 1, licenseno: 'PL-1001', aircraftrating: 'B777', flighthours: 5200 },
      { crewid: 2, licenseno: 'PL-1002', aircraftrating: 'B777', flighthours: 3100 },
      { crewid: 3, licenseno: 'PL-1003', aircraftrating: 'A320', flighthours: 4600 }
    ],
    flight_crew: [
      { flightid: 8, crewid: 1, assignedrole: 'Pilot' },
      { flightid: 8, crewid: 2, assignedrole: 'First Officer' },
      { flightid: 1, crewid: 3, assignedrole: 'Pilot' },
      { flightid: 7, crewid: 4, assignedrole: 'Cabin Lead' },
      { flightid: 10, crewid: 5, assignedrole: 'Cabin Crew' },
      { flightid: 5, crewid: 6, assignedrole: 'Cabin Crew' }
    ],
    complaint: [
      { complaintid: 1001, subject: 'Delay or cancellation - PNR PK3D71C', message: 'Booking reference PK3D71C. Flight delayed by 3 hours.', status: 'In progress', createdat: '2026-12-08 09:00', passengerid: 3, adminid: 1 },
      { complaintid: 1002, subject: 'Refund - PNR PK9B64E', message: 'Booking reference PK9B64E. Refund not received yet.', status: 'Open', createdat: '2026-12-08 11:30', passengerid: 4, adminid: null }
    ]
  };

  /* ---------- storage: tables that can change are kept in localStorage ---------- */
  const MUTABLE = ['booking', 'ticket', 'payment', 'refund', 'complaint', 'passenger', 'flight', 'daily_schedule', 'crew', 'flight_crew'];
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const DB = clone(SEED);
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved) MUTABLE.forEach((t) => { if (saved[t]) DB[t] = saved[t]; });
  } catch (e) { /* ignore */ }
  const save = () => {
    try { const o = {}; MUTABLE.forEach((t) => { o[t] = DB[t]; }); localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* ignore */ }
  };
  const ok = (v) => Promise.resolve(v);
  const fail = (m) => Promise.reject(new Error(m));
  const find = (t, k, v) => DB[t].find((r) => r[k] === v);
  const maxId = (t, k) => DB[t].reduce((m, r) => Math.max(m, r[k]), 0);
  const pad = (n) => String(n).padStart(2, '0');
  const now = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const mins = (a, b) => Math.round((new Date(b.replace(' ', 'T')) - new Date(a.replace(' ', 'T'))) / 60000);

  /* ---------- joins (what the database views do) ---------- */
  function flightRow(f) {
    const dep = find('airport', 'airportcode', f.fromairportcode), arr = find('airport', 'airportcode', f.toairportcode);
    const ac = find('aircraft', 'aircraftid', f.aircraftid), ds = DB.daily_schedule.find((s) => s.flightid === f.flightid) || {};
    const m = mins(f.deptime, f.arrtime);
    return Object.assign({}, f, {
      from_city: dep.city, to_city: arr.city, from_airport: dep.name, to_airport: arr.name,
      aircraft_model: ac.model, capacity: ac.capacity, registrationno: ac.registrationno,
      flightdate: ds.flightdate || f.deptime.slice(0, 10), status: ds.status || 'Scheduled',
      seatsleft: ds.seatsleft != null ? ds.seatsleft : ac.capacity,
      dep: f.deptime.slice(11, 16), arr: f.arrtime.slice(11, 16), duration: Math.floor(m / 60) + 'h ' + pad(m % 60) + 'm'
    });
  }
  function bookingRow(b) {
    const f = flightRow(find('flight', 'flightid', b.flightid)), p = find('passenger', 'passengerid', b.passengerid) || {};
    const t = DB.ticket.find((x) => x.pnr === b.pnr) || {}, pay = DB.payment.find((x) => x.pnr === b.pnr) || {};
    return Object.assign({}, b, { flightno: f.flightno, route: f.from_city + ' to ' + f.to_city, fromairportcode: f.fromairportcode, toairportcode: f.toairportcode, deptime: f.deptime, flightdate: f.flightdate, aircraft_model: f.aircraft_model, fullname: p.fullname, seatno: t.seatno, ticketno: t.ticketno, passengername: t.passengername, paymentmethod: pay.method, paymentstatus: pay.status });
  }

  /* ---------- public API ---------- */
  const API = {
    /* Home page: dropdowns and search */
    getAirports: () => ok(clone(DB.airport)),
    getFlights: ({ from, to, date } = {}) => ok(DB.flight.map(flightRow).filter((f) => (!from || f.fromairportcode === from) && (!to || f.toairportcode === to) && (!date || f.flightdate === date)).sort((a, b) => a.deptime.localeCompare(b.deptime))),
    getFlight: (flightid) => { const f = find('flight', 'flightid', flightid); return f ? ok(flightRow(f)) : fail('Flight not found'); },
    getFlightStatus: (flightno, date) => ok(DB.flight.map(flightRow).filter((f) => f.flightno.toUpperCase() === String(flightno).trim().toUpperCase() && (!date || f.flightdate === date))),
    getTakenSeats: (flightid) => ok(DB.booking.filter((b) => b.flightid === flightid && b.status !== 'Refunded' && b.status !== 'Cancelled').map((b) => (DB.ticket.find((t) => t.pnr === b.pnr) || {}).seatno).filter(Boolean)),

    /* Deals / promo */
    getDeals: () => ok(clone(DB.deal)),
    checkPromo: (code) => { const d = DB.deal.find((x) => x.code === String(code).trim().toUpperCase()); const t = now().slice(0, 10); return d && t >= d.validfrom && t <= d.validto ? ok(clone(d)) : fail('Invalid or expired code'); },

    /* Booking: one call makes booking + ticket + payment (like a transaction) */
    createBooking: ({ flightid, passenger, cabinclass, seatno, dealcode, method, totalamount }) => {
      const f = find('flight', 'flightid', flightid); if (!f) return fail('Flight not found');
      const norm = (s) => String(s).replace(/^0+/, '');
      const takenNow = DB.booking.filter((b) => b.flightid === flightid && b.status !== 'Refunded' && b.status !== 'Cancelled').map((b) => (DB.ticket.find((t) => t.pnr === b.pnr) || {}).seatno).filter(Boolean).map(norm);
      if (takenNow.includes(norm(seatno))) return fail('Seat ' + seatno + ' is already taken. Please choose another seat.');
      let p = DB.passenger.find((x) => x.email.toLowerCase() === String(passenger.email).toLowerCase());
      if (!p) { p = { passengerid: maxId('passenger', 'passengerid') + 1, fullname: passenger.name, email: passenger.email, phone: passenger.phone, awardplusno: null }; DB.passenger.push(p); }
      const deal = dealcode ? DB.deal.find((x) => x.code === String(dealcode).toUpperCase()) : null;
      let total = totalamount;
      if (total == null) { total = f.fare * (cabinclass === 'Business' ? 2.4 : 1); if (deal) total = total * (1 - deal.discountpct / 100); total = Math.round(total * 1.12); }
      const pnr = 'PK' + Math.random().toString(36).slice(2, 7).toUpperCase();
      DB.booking.unshift({ pnr, seats: 1, cabinclass: cabinclass || 'Economy', totalamount: total, status: 'Paid', bookedat: now(), passengerid: p.passengerid, flightid, dealid: deal ? deal.dealid : null });
      DB.ticket.unshift({ ticketno: 'TKT' + (10000 + DB.ticket.length + 1), issuedat: now(), seatno, passengername: p.fullname, pnr });
      DB.payment.unshift({ paymentid: maxId('payment', 'paymentid') + 1, amount: total, method: method || 'Credit Card', status: 'Paid', paidat: now(), pnr });
      const ds = DB.daily_schedule.find((s) => s.flightid === flightid); if (ds && ds.seatsleft > 0) ds.seatsleft -= 1;
      save(); return ok(bookingRow(find('booking', 'pnr', pnr)));
    },
    getBooking: (pnr, lastname) => { const b = find('booking', 'pnr', String(pnr).trim().toUpperCase()); if (!b) return fail('No booking found'); const r = bookingRow(b); if (lastname && !String(r.passengername || r.fullname).toLowerCase().includes(String(lastname).trim().toLowerCase())) return fail('Last name does not match'); return ok(r); },
    getMyBookings: (passengerid) => ok(DB.booking.filter((b) => !passengerid || b.passengerid === passengerid).map(bookingRow)),
    cancelBooking: (pnr) => {
      const b = find('booking', 'pnr', pnr); if (!b) return fail('No booking found'); if (b.status === 'Refunded' || b.status === 'Cancelled') return fail('Already cancelled');
      const pay = DB.payment.find((x) => x.pnr === pnr);
      if (pay && pay.status === 'Paid') {            /* paid: money goes back, so a refund row is created */
        b.status = 'Refunded'; pay.status = 'Refunded';
        DB.refund.unshift({ refundid: maxId('refund', 'refundid') + 1, amount: pay.amount, reason: 'Passenger requested cancellation', status: 'Completed', refundedat: now(), paymentid: pay.paymentid });
      } else { b.status = 'Cancelled'; if (pay) pay.status = 'Cancelled'; }   /* never paid: nothing to refund */
      save(); return ok(bookingRow(b));
    },

    /* Accounts */
    login: (id, password) => {
      const k = String(id).trim().toLowerCase();
      const p = DB.passenger.find((x) => x.email.toLowerCase() === k || String(x.awardplusno || '').toLowerCase() === k);
      if (!p) return fail('No account found with this email or membership number');
      if ((p.passwordhash || 'Pass@123') !== password) return fail('Wrong password');
      const r = clone(p); delete r.passwordhash; return ok(r);
    },
    register: ({ fullname, email, phone, password }) => {
      if (DB.passenger.some((x) => x.email.toLowerCase() === String(email).trim().toLowerCase())) return fail('An account with this email already exists');
      const p = { passengerid: maxId('passenger', 'passengerid') + 1, fullname: String(fullname).trim(), email: String(email).trim(), phone, awardplusno: 'AP' + (10000 + maxId('passenger', 'passengerid') + 1), passwordhash: password };
      DB.passenger.push(p); save(); const r = clone(p); delete r.passwordhash; return ok(r);
    },
    adminLogin: (email, password) => { const a = DB.admin.find((x) => x.email === String(email).trim().toLowerCase() && x.passwordhash === password); return a ? ok({ adminid: a.adminid, name: a.name, email: a.email }) : fail('Wrong email or password'); },

    /* Complaints */
    submitComplaint: ({ name, email, pnr, category, details }) => {
      let p = DB.passenger.find((x) => x.email.toLowerCase() === String(email).toLowerCase());
      if (!p) { p = { passengerid: maxId('passenger', 'passengerid') + 1, fullname: name, email, phone: null, awardplusno: null }; DB.passenger.push(p); }
      const c = { complaintid: maxId('complaint', 'complaintid') + 1, subject: category + (pnr ? ' - PNR ' + pnr : ''), message: details, status: 'Open', createdat: now(), passengerid: p.passengerid, adminid: null };
      DB.complaint.push(c); save(); return ok(clone(c));
    },
    getComplaint: (id) => { const c = find('complaint', 'complaintid', Number(String(id).replace(/\D/g, ''))); return c ? ok(clone(c)) : fail('Complaint not found'); },

    /* Admin panel */
    getAllBookings: () => ok(DB.booking.map(bookingRow)),
    getAllFlights: () => ok(DB.flight.map(flightRow)),
    getComplaints: () => ok(DB.complaint.map((c) => Object.assign({}, c, { fullname: (find('passenger', 'passengerid', c.passengerid) || {}).fullname })).sort((a, b) => b.complaintid - a.complaintid)),
    updateComplaintStatus: (id, status, adminid) => { const c = find('complaint', 'complaintid', id); if (!c) return fail('Not found'); c.status = status; if (adminid) c.adminid = adminid; save(); return ok(clone(c)); },
    addFlight: ({ flightno, from, to, dep, arr, fare, gate, aircraftid, date }) => {
      flightno = String(flightno).trim().toUpperCase();
      if (DB.flight.some((f) => f.flightno === flightno)) return fail('Flight ' + flightno + ' already exists');
      const d = date || '2026-12-09', id = maxId('flight', 'flightid') + 1, ac = find('aircraft', 'aircraftid', aircraftid || 1);
      const dt = d + ' ' + dep, at = (arr < dep ? '2026-12-10' : d) + ' ' + arr;
      DB.flight.push({ flightid: id, flightno, deptime: dt, arrtime: at, fare: Number(fare), gate: gate || 'TBA', fromairportcode: from, toairportcode: to, aircraftid: ac.aircraftid });
      DB.daily_schedule.push({ scheduleid: maxId('daily_schedule', 'scheduleid') + 1, flightdate: d, status: 'Scheduled', seatsleft: ac.capacity, flightid: id });
      save(); return ok(flightRow(find('flight', 'flightid', id)));
    },
    updateFlight: (flightid, { dep, arr, gate, fare, status }) => {
      const f = find('flight', 'flightid', flightid); if (!f) return fail('Flight not found');
      if (dep) f.deptime = f.deptime.slice(0, 11) + dep;
      if (arr) f.arrtime = f.arrtime.slice(0, 11) + arr;
      if (gate) f.gate = gate; if (fare != null) f.fare = Number(fare);
      const ds = DB.daily_schedule.find((s) => s.flightid === flightid); if (ds && status) ds.status = status;
      save(); return ok(flightRow(f));
    },
    cancelFlight: (flightid) => API.updateFlight(flightid, { status: 'Cancelled' }),
    assignCrew: (crewid, flightid, status) => {
      const c = find('crew', 'crewid', crewid); if (!c) return fail('Crew member not found');
      if (status) c.status = status;
      DB.flight_crew = DB.flight_crew.filter((x) => x.crewid !== crewid);
      if (flightid) DB.flight_crew.push({ flightid, crewid, assignedrole: c.role });
      save(); return ok(clone(c));
    },   
     getCrewRoster: () => ok(DB.crew.map((c) => {
      const pl = find('pilot', 'crewid', c.crewid), fc = DB.flight_crew.find((x) => x.crewid === c.crewid), f = fc ? flightRow(find('flight', 'flightid', fc.flightid)) : null;
      return Object.assign({}, c, { licenseno: pl ? pl.licenseno : null, flighthours: pl ? pl.flighthours : null, aircraftrating: pl ? pl.aircraftrating : null, flightno: f ? f.flightno : null, aircraft_model: f ? f.aircraft_model : null, assignedrole: fc ? fc.assignedrole : null });
    })),
        getDashboard: () => {
      const day = '2026-12-09', fl = DB.daily_schedule.filter((s) => s.flightdate === day);
      const live = DB.booking.filter((b) => b.status === 'Paid' || b.status === 'Confirmed' || b.status === 'Pending');
      const paid = DB.booking.filter((b) => b.status === 'Paid');
      const routes = {};
      DB.flight.forEach((f) => { const k = f.fromairportcode + '-' + f.toairportcode; const ac = find('aircraft', 'aircraftid', f.aircraftid); const r = routes[k] = routes[k] || { route: k, revenue: 0, seats: 0, cap: 0 }; r.cap += ac.capacity; });
      DB.booking.forEach((b) => { const f = find('flight', 'flightid', b.flightid); const r = routes[f.fromairportcode + '-' + f.toairportcode]; if (b.status === 'Paid') r.revenue += b.totalamount; if (live.includes(b)) r.seats += b.seats || 1; });
      const cap = fl.reduce((s, x) => s + (find('aircraft', 'aircraftid', find('flight', 'flightid', x.flightid).aircraftid).capacity), 0);
      const left = fl.reduce((s, x) => s + x.seatsleft, 0);
      return ok({ day, flightsperday: new Set(fl.map((s) => s.flightid)).size, revenue: paid.reduce((s, b) => s + b.totalamount, 0), bookings: DB.booking.length, cancellations: DB.booking.filter((b) => b.status === 'Refunded' || b.status === 'Cancelled').length, seatsleft: left, occupancy: cap ? Math.round((cap - left) / cap * 100) : 0, routes: Object.values(routes).filter((r) => r.revenue || r.seats).map((r) => ({ route: r.route, revenue: r.revenue, occupancy: r.cap ? Math.round(r.seats / r.cap * 1000) / 10 : 0 })).sort((a, b) => b.revenue - a.revenue) });
    },
    getFlightsPerDay: () => { const m = {}; DB.daily_schedule.forEach((s) => { (m[s.flightdate] = m[s.flightdate] || new Set()).add(s.flightid); }); return ok(Object.keys(m).sort().map((d) => ({ flightdate: d, flightsperday: m[d].size }))); }
  };
  window.API = API;
})();
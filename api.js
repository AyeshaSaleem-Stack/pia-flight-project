/* =====================================================================
   api.js  -  talks to the backend (backend/server.js) with fetch()
   Same function names as before, so script.js, login.html and
   register.html did not change.  All functions return a Promise.
   If your backend runs on another address, change API_URL below.
   ===================================================================== */
(function () {
  const API_URL = window.PIA_API_URL || 'http://localhost:5000';

  async function call(method, path, body) {
    let res;
    try {
      res = await fetch(API_URL + path, {
        method,
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined
      });
    } catch (e) {
      throw new Error('Cannot reach the server. Start the backend (node server.js) and try again.');
    }
    let data = null;
    try { data = await res.json(); } catch (e) { /* empty body */ }
    if (!res.ok) throw new Error((data && data.error) || 'Request failed (' + res.status + ')');
    return data;
  }
  const get = (p) => call('GET', p);
  const post = (p, b) => call('POST', p, b || {});
  const put = (p, b) => call('PUT', p, b || {});
  const qs = (o) => { const s = Object.entries(o).filter(([, v]) => v != null && v !== '').map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&'); return s ? '?' + s : ''; };

  const API = {
    /* Home page: dropdowns and search */
    getAirports: () => get('/airports'),
    getFlights: ({ from, to } = {}) => get('/flights' + qs({ from, to })),
    getFlight: (flightid) => get('/flights/' + flightid),
    getFlightStatus: (flightno) => get('/flight-status/' + encodeURIComponent(flightno)),
    getTakenSeats: (flightid) => get('/flights/' + flightid + '/taken-seats'),

    /* Deals / promo */
    getDeals: () => get('/deals'),
    checkPromo: (code) => get('/deals/check/' + encodeURIComponent(code)),

    /* Booking (passenger + booking + ticket + payment in one transaction) */
    createBooking: (data) => post('/bookings', data),
    getBooking: (pnr, lastname) => get('/bookings/' + encodeURIComponent(pnr) + qs({ lastname })),
    getMyBookings: (passengerid) => get('/bookings' + qs({ passengerid })),
    cancelBooking: (pnr) => post('/bookings/' + encodeURIComponent(pnr) + '/cancel'),

    /* Accounts */
    login: (id, password) => post('/login', { id, password }),
    register: (data) => post('/register', data),
    adminLogin: (email, password) => post('/admin/login', { email, password }),

    /* Complaints */
    submitComplaint: (data) => post('/complaints', data),
    getComplaint: (id) => get('/complaints/' + encodeURIComponent(String(id).replace(/\D/g, ''))),

    /* Admin panel */
    getAllBookings: () => get('/bookings'),
    getAllFlights: () => get('/flights'),
    getComplaints: () => get('/admin/complaints'),
    updateComplaintStatus: (id, status, adminid) => put('/admin/complaints/' + id, { status, adminid }),
    addFlight: (data) => post('/admin/flights', data),
    updateFlight: (flightid, data) => put('/admin/flights/' + flightid, data),
    cancelFlight: (flightid) => post('/admin/flights/' + flightid + '/cancel'),
    getCrewRoster: () => get('/admin/crew'),
    assignCrew: (crewid, flightid, status) => put('/admin/crew/' + crewid + '/assign', { flightid, status }),
    getDashboard: () => get('/admin/dashboard')
  };
  window.API = API;
})();
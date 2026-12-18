* =====================================================================
   PIA Flight & Reservation Management System - backend API
   Express + PostgreSQL.  Every URL below is called by api.js (frontend).
   Run:  npm install   then   node server.js
   ===================================================================== */
const express = require("express");
const cors = require("cors");
const crypto = require("crypto");
const { types } = require("pg");
const pool = require("./db");
require("dotenv").config();

/* bigint and numeric come back as strings by default; make them numbers */
types.setTypeParser(20, (v) => parseInt(v, 10));
types.setTypeParser(1700, (v) => parseFloat(v));
types.setTypeParser(1082, (v) => v);   /* DATE stays a plain "YYYY-MM-DD" string */

const app = express();
app.use(cors());
app.use(express.json());

const wrap = (fn) => (req, res) =>
  fn(req, res).catch((e) => {
    console.error(e.message);
    res.status(e.status || 500).json({ error: e.message });
  });
const bad = (status, message) => Object.assign(new Error(message), { status });
const q = (sql, params) => pool.query(sql, params).then((r) => r.rows);

/* ---------- passwords: scrypt hash. Seed rows hold DEMO_HASH_NOT_FOR_AUTH,
   for those the demo passwords below are accepted (see README) ---------- */
const DEMO = "DEMO_HASH_NOT_FOR_AUTH";
const hashPw = (pw) => {
  const salt = crypto.randomBytes(16).toString("hex");
  return "scrypt$" + salt + "$" + crypto.scryptSync(pw, salt, 32).toString("hex");
};
const checkPw = (pw, stored, demoPw) => {
  if (stored === DEMO) return pw === demoPw;
  const [alg, salt, h] = String(stored).split("$");
  if (alg !== "scrypt") return false;
  return crypto.timingSafeEqual(Buffer.from(h, "hex"), crypto.scryptSync(pw, salt, 32));
};

/* ---------- one flight = flight + aircraft + airports + today's schedule ----------
   Same fields as the mock data in api.js, so the frontend needs no change. */
const FLIGHT_SQL = `
  SELECT f.flightid, f.flightno, f.fare, f.gate, f.fromairportcode, f.toairportcode, f.aircraftid,
         to_char(f.deptime,'YYYY-MM-DD HH24:MI') AS deptime, to_char(f.arrtime,'YYYY-MM-DD HH24:MI') AS arrtime,
         to_char(f.deptime,'HH24:MI') AS dep, to_char(f.arrtime,'HH24:MI') AS arr,
         floor(EXTRACT(EPOCH FROM (f.arrtime - f.deptime))/3600)::int || 'h ' ||
           lpad(((EXTRACT(EPOCH FROM (f.arrtime - f.deptime))/60)::int % 60)::text, 2, '0') || 'm' AS duration,
         d.city AS from_city, a.city AS to_city, d.name AS from_airport, a.name AS to_airport,
         ac.model AS aircraft_model, ac.capacity, ac.registrationno,
         COALESCE(to_char(s.flightdate,'YYYY-MM-DD'), to_char(f.deptime,'YYYY-MM-DD')) AS flightdate,
         COALESCE(s.status,'Scheduled') AS status, COALESCE(s.seatsleft, ac.capacity) AS seatsleft
  FROM flight f
  JOIN airport d ON d.airportcode = f.fromairportcode
  JOIN airport a ON a.airportcode = f.toairportcode
  JOIN aircraft ac ON ac.aircraftid = f.aircraftid
  LEFT JOIN LATERAL (SELECT * FROM daily_schedule x WHERE x.flightid = f.flightid ORDER BY x.flightdate DESC LIMIT 1) s ON true`;

const BOOKING_SQL = `
  SELECT b.pnr, b.seats, b.cabinclass, b.totalamount, b.status, to_char(b.bookedat,'YYYY-MM-DD HH24:MI') AS bookedat,
         b.passengerid, b.flightid, b.dealid,
         f.flightno, f.fromairportcode, f.toairportcode, fc.city || ' to ' || tc.city AS route,
         to_char(f.deptime,'YYYY-MM-DD HH24:MI') AS deptime,
         COALESCE(to_char(s.flightdate,'YYYY-MM-DD'), to_char(f.deptime,'YYYY-MM-DD')) AS flightdate,
         ac.model AS aircraft_model, p.fullname, t.seatno, t.ticketno, t.passengername,
         pay.method AS paymentmethod, pay.status AS paymentstatus
  FROM booking b
  JOIN passenger p ON p.passengerid = b.passengerid
  JOIN flight f ON f.flightid = b.flightid
  JOIN airport fc ON fc.airportcode = f.fromairportcode
  JOIN airport tc ON tc.airportcode = f.toairportcode
  JOIN aircraft ac ON ac.aircraftid = f.aircraftid
  LEFT JOIN ticket t ON t.pnr = b.pnr
  LEFT JOIN payment pay ON pay.pnr = b.pnr
  LEFT JOIN LATERAL (SELECT * FROM daily_schedule x WHERE x.flightid = f.flightid ORDER BY x.flightdate DESC LIMIT 1) s ON true`;

app.get("/", (req, res) => res.send("PIA API is running!"));

/* ===================== public: flights ===================== */
app.get("/airports", wrap(async (req, res) => res.json(await q("SELECT * FROM airport ORDER BY city"))));

app.get("/flights", wrap(async (req, res) => {
  const { from, to } = req.query;
  const rows = await q(${FLIGHT_SQL} WHERE ($1::text IS NULL OR f.fromairportcode=$1) AND ($2::text IS NULL OR f.toairportcode=$2) ORDER BY f.deptime::time, [from || null, to || null]);
  res.json(rows);
}));

app.get("/flights/:id", wrap(async (req, res) => {
  const rows = await q(${FLIGHT_SQL} WHERE f.flightid=$1, [req.params.id]);
  if (!rows.length) throw bad(404, "Flight not found");
  res.json(rows[0]);
}));

app.get("/flight-status/:flightno", wrap(async (req, res) =>
  res.json(await q(${FLIGHT_SQL} WHERE upper(f.flightno)=upper($1), [req.params.flightno]))));

app.get("/flights/:id/taken-seats", wrap(async (req, res) => {
  const rows = await q(`SELECT t.seatno FROM ticket t JOIN booking b ON b.pnr=t.pnr
                        WHERE b.flightid=$1 AND b.status NOT IN ('Refunded','Cancelled')`, [req.params.id]);
  res.json(rows.map((r) => r.seatno));
}));

/* ===================== deals ===================== */
app.get("/deals", wrap(async (req, res) => res.json(await q("SELECT * FROM deal ORDER BY dealid"))));
app.get("/deals/check/:code", wrap(async (req, res) => {
  const rows = await q("SELECT * FROM deal WHERE upper(code)=upper($1) AND CURRENT_DATE BETWEEN validfrom AND validto", [req.params.code.trim()]);
  if (!rows.length) throw bad(404, "Invalid or expired code");
  res.json(rows[0]);
}));

/* ===================== bookings ===================== */
/* one request = passenger + booking + ticket + payment, all in ONE transaction */
app.post("/bookings", wrap(async (req, res) => {
  const { flightid, passenger, cabinclass, seatno, dealcode, method, totalamount } = req.body;
  if (!flightid || !passenger || !passenger.email || !seatno) throw bad(400, "flightid, passenger and seatno are required");
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const fl = (await c.query(`SELECT f.fare, ds.scheduleid, ds.seatsleft FROM flight f
        LEFT JOIN LATERAL (SELECT * FROM daily_schedule x WHERE x.flightid=f.flightid ORDER BY x.flightdate DESC LIMIT 1) ds ON true
        WHERE f.flightid=$1 FOR UPDATE OF f`, [flightid])).rows[0];
    if (!fl) throw bad(404, "Flight not found");
    const norm = (s) => String(s).replace(/^0+/, "");
    const taken = (await c.query(`SELECT t.seatno FROM ticket t JOIN booking b ON b.pnr=t.pnr
        WHERE b.flightid=$1 AND b.status NOT IN ('Refunded','Cancelled')`, [flightid])).rows.map((r) => norm(r.seatno));
    if (taken.includes(norm(seatno))) throw bad(409, "Seat " + seatno + " is already taken. Please choose another seat.");

    let p = (await c.query("SELECT * FROM passenger WHERE lower(email)=lower($1)", [passenger.email])).rows[0];
    if (!p) p = (await c.query(INSERT INTO passenger (fullname,email,phone,passwordhash) VALUES ($1,$2,$3,'GUEST_NO_LOGIN') RETURNING *,
        [passenger.name, passenger.email, passenger.phone || null])).rows[0];

    const deal = dealcode ? (await c.query("SELECT * FROM deal WHERE upper(code)=upper($1)", [dealcode])).rows[0] : null;
    let total = totalamount;
    if (total == null) {
      total = fl.fare * (cabinclass === "Business" ? 2.4 : 1);
      if (deal) total *= 1 - deal.discountpct / 100;
      total = Math.round(total * 1.12);
    }
    const pnr = "PK" + crypto.randomBytes(4).toString("hex").slice(0, 5).toUpperCase();
    await c.query(INSERT INTO booking (pnr,seats,cabinclass,totalamount,status,passengerid,flightid,dealid) VALUES ($1,1,$2,$3,'Paid',$4,$5,$6),
      [pnr, cabinclass || "Economy", total, p.passengerid, flightid, deal ? deal.dealid : null]);
    await c.query(INSERT INTO ticket (ticketno,seatno,passengername,pnr) VALUES ($1,$2,$3,$4),
      ["TKT" + Date.now().toString().slice(-8) + crypto.randomInt(10, 99), seatno, p.fullname, pnr]);
    await c.query(INSERT INTO payment (amount,method,status,paidat,pnr) VALUES ($1,$2,'Paid',NOW(),$3), [total, method || "Credit Card", pnr]);
    if (fl.scheduleid) await c.query("UPDATE daily_schedule SET seatsleft = seatsleft - 1 WHERE scheduleid=$1 AND seatsleft > 0", [fl.scheduleid]);
    await c.query("COMMIT");
    res.status(201).json((await q(${BOOKING_SQL} WHERE b.pnr=$1, [pnr]))[0]);
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}));

app.get("/bookings", wrap(async (req, res) => {
  const { passengerid } = req.query;
  res.json(await q(${BOOKING_SQL} WHERE ($1::bigint IS NULL OR b.passengerid=$1) ORDER BY b.bookedat DESC, [passengerid || null]));
}));

app.get("/bookings/:pnr", wrap(async (req, res) => {
  const rows = await q(${BOOKING_SQL} WHERE b.pnr=upper($1), [req.params.pnr.trim()]);
  if (!rows.length) throw bad(404, "No booking found");
  const ln = (req.query.lastname || "").trim().toLowerCase();
  if (ln && !String(rows[0].passengername || rows[0].fullname).toLowerCase().includes(ln)) throw bad(403, "Last name does not match");
  res.json(rows[0]);
}));

app.post("/bookings/:pnr/cancel", wrap(async (req, res) => {
  const pnr = req.params.pnr;
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const b = (await c.query("SELECT * FROM booking WHERE pnr=$1 FOR UPDATE", [pnr])).rows[0];
    if (!b) throw bad(404, "No booking found");
    if (["Refunded", "Cancelled"].includes(b.status)) throw bad(409, "Already cancelled");
    const pay = (await c.query("SELECT * FROM payment WHERE pnr=$1", [pnr])).rows[0];
    if (pay && pay.status === "Paid") {          /* money goes back -> refund row */
      await c.query("UPDATE booking SET status='Refunded' WHERE pnr=$1", [pnr]);
      await c.query("UPDATE payment SET status='Refunded' WHERE paymentid=$1", [pay.paymentid]);
      await c.query(INSERT INTO refund (amount,reason,status,refundedat,paymentid) VALUES ($1,'Passenger requested cancellation','Completed',NOW(),$2), [pay.amount, pay.paymentid]);
    } else {                                      /* never paid -> nothing to refund */
      await c.query("UPDATE booking SET status='Cancelled' WHERE pnr=$1", [pnr]);
      if (pay) await c.query("UPDATE payment SET status='Cancelled' WHERE paymentid=$1", [pay.paymentid]);
    }
    await c.query(`UPDATE daily_schedule SET seatsleft = seatsleft + 1 WHERE scheduleid =
        (SELECT scheduleid FROM daily_schedule WHERE flightid=$1 ORDER BY flightdate DESC LIMIT 1)
        AND seatsleft < (SELECT capacity FROM aircraft a JOIN flight f ON f.aircraftid=a.aircraftid WHERE f.flightid=$1)`, [b.flightid]);
    await c.query("COMMIT");
    res.json((await q(${BOOKING_SQL} WHERE b.pnr=$1, [pnr]))[0]);
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}));

/* ===================== accounts ===================== */
const publicUser = (p) => ({ passengerid: p.passengerid, fullname: p.fullname, email: p.email, phone: p.phone, awardplusno: p.awardplusno });

app.post("/login", wrap(async (req, res) => {
  const id = String(req.body.id || "").trim().toLowerCase();
  const p = (await q("SELECT * FROM passenger WHERE lower(email)=$1 OR lower(awardplusno)=$1", [id]))[0];
  if (!p) throw bad(401, "No account found with this email or membership number");
  if (p.passwordhash === "GUEST_NO_LOGIN" || !checkPw(String(req.body.password || ""), p.passwordhash, "Pass@123")) throw bad(401, "Wrong password");
  res.json(publicUser(p));
}));

app.post("/register", wrap(async (req, res) => {
  const { fullname, email, phone, password } = req.body;
  if (!fullname || !email || !password) throw bad(400, "Name, email and password are required");
  const ex = (await q("SELECT * FROM passenger WHERE lower(email)=lower($1)", [email.trim()]))[0];
  if (ex && ex.passwordhash !== "GUEST_NO_LOGIN") throw bad(409, "An account with this email already exists");
  let p;
  if (ex) {   /* booked as guest before: attach the password to the same passenger */
    p = (await q("UPDATE passenger SET fullname=$1, phone=COALESCE($2,phone), passwordhash=$3, awardplusno=COALESCE(awardplusno,'AP'||(10000+passengerid)) WHERE passengerid=$4 RETURNING *",
      [fullname.trim(), phone || null, hashPw(password), ex.passengerid]))[0];
  } else {
    p = (await q("INSERT INTO passenger (fullname,email,phone,passwordhash) VALUES ($1,$2,$3,$4) RETURNING *", [fullname.trim(), email.trim(), phone || null, hashPw(password)]))[0];
    p = (await q("UPDATE passenger SET awardplusno='AP'||(10000+passengerid) WHERE passengerid=$1 RETURNING *", [p.passengerid]))[0];
  }
  res.status(201).json(publicUser(p));
}));

app.post("/admin/login", wrap(async (req, res) => {
  const a = (await q("SELECT * FROM admin WHERE lower(email)=lower($1)", [String(req.body.email || "").trim()]))[0];
  if (!a || !checkPw(String(req.body.password || ""), a.passwordhash, "Admin@123")) throw bad(401, "Wrong email or password");
  res.json({ adminid: a.adminid, name: a.name, email: a.email });
}));

/* ===================== complaints ===================== */
app.post("/complaints", wrap(async (req, res) => {
  const { name, email, pnr, category, details } = req.body;
  if (!name || !email || !details) throw bad(400, "Name, email and details are required");
  let p = (await q("SELECT * FROM passenger WHERE lower(email)=lower($1)", [email]))[0];
  if (!p) p = (await q("INSERT INTO passenger (fullname,email,passwordhash) VALUES ($1,$2,'GUEST_NO_LOGIN') RETURNING *", [name, email]))[0];
  const rows = await q(INSERT INTO complaint (subject,message,status,passengerid) VALUES ($1,$2,'Open',$3) RETURNING *,
    [(category || "General") + (pnr ? " - PNR " + pnr : ""), details, p.passengerid]);
  res.status(201).json(rows[0]);
}));

app.get("/complaints/:id", wrap(async (req, res) => {
  const rows = await q("SELECT * FROM complaint WHERE complaintid=$1", [String(req.params.id).replace(/\D/g, "") || 0]);
  if (!rows.length) throw bad(404, "Complaint not found");
  res.json(rows[0]);
}));

/* ===================== admin panel ===================== */
app.get("/admin/complaints", wrap(async (req, res) =>
  res.json(await q(`SELECT c.*, to_char(c.createdat,'YYYY-MM-DD HH24:MI') AS createdat, p.fullname FROM complaint c
                    JOIN passenger p ON p.passengerid=c.passengerid ORDER BY c.complaintid DESC`))));

app.put("/admin/complaints/:id", wrap(async (req, res) => {
  const rows = await q("UPDATE complaint SET status=$1, adminid=COALESCE($2,adminid) WHERE complaintid=$3 RETURNING *", [req.body.status, req.body.adminid || null, req.params.id]);
  if (!rows.length) throw bad(404, "Not found");
  res.json(rows[0]);
}));

app.post("/admin/flights", wrap(async (req, res) => {
  const { flightno, from, to, dep, arr, fare, gate, aircraftid, date } = req.body;
  const d = date || new Date().toISOString().slice(0, 10);
  const no = String(flightno || "").trim().toUpperCase();
  if ((await q("SELECT 1 FROM flight WHERE flightno=$1", [no])).length) throw bad(409, "Flight " + no + " already exists");
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const f = (await c.query(`INSERT INTO flight (flightno,deptime,arrtime,fare,gate,fromairportcode,toairportcode,aircraftid)
        VALUES ($1, $2::timestamp, ($2::timestamp::date + $3::time) + (CASE WHEN $3::time < $2::timestamp::time THEN interval '1 day' ELSE interval '0' END), $4,$5,$6,$7,$8) RETURNING flightid`,
      [no, d + " " + dep, arr, fare, gate || "TBA", from, to, aircraftid || 1])).rows[0];
    await c.query(`INSERT INTO daily_schedule (flightdate,status,seatsleft,flightid)
        SELECT $1::date,'Scheduled',ac.capacity,$2 FROM flight f JOIN aircraft ac ON ac.aircraftid=f.aircraftid WHERE f.flightid=$2`, [d, f.flightid]);
    await c.query("COMMIT");
    res.status(201).json((await q(${FLIGHT_SQL} WHERE f.flightid=$1, [f.flightid]))[0]);
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}));

app.put("/admin/flights/:id", wrap(async (req, res) => {
  const { dep, arr, gate, fare, status } = req.body;
  const id = req.params.id;
  if (!(await q("SELECT 1 FROM flight WHERE flightid=$1", [id])).length) throw bad(404, "Flight not found");
  await q(`UPDATE flight SET deptime = COALESCE(deptime::date + $1::time, deptime), arrtime = COALESCE(arrtime::date + $2::time, arrtime),
           gate = COALESCE($3,gate), fare = COALESCE($4,fare) WHERE flightid=$5`, [dep || null, arr || null, gate || null, fare == null ? null : fare, id]);
  if (status) await q(UPDATE daily_schedule SET status=$1 WHERE scheduleid = (SELECT scheduleid FROM daily_schedule WHERE flightid=$2 ORDER BY flightdate DESC LIMIT 1), [status, id]);
  res.json((await q(${FLIGHT_SQL} WHERE f.flightid=$1, [id]))[0]);
}));

app.post("/admin/flights/:id/cancel", wrap(async (req, res) => {
  await q(UPDATE daily_schedule SET status='Cancelled' WHERE scheduleid = (SELECT scheduleid FROM daily_schedule WHERE flightid=$1 ORDER BY flightdate DESC LIMIT 1), [req.params.id]);
  res.json((await q(${FLIGHT_SQL} WHERE f.flightid=$1, [req.params.id]))[0]);
}));

app.get("/admin/crew", wrap(async (req, res) =>
  res.json(await q(`SELECT c.*, pl.licenseno, pl.flighthours, pl.aircraftrating, f.flightno, ac.model AS aircraft_model, fc.assignedrole
                    FROM crew c LEFT JOIN pilot pl ON pl.crewid=c.crewid
                    LEFT JOIN LATERAL (SELECT * FROM flight_crew x WHERE x.crewid=c.crewid LIMIT 1) fc ON true
                    LEFT JOIN flight f ON f.flightid=fc.flightid LEFT JOIN aircraft ac ON ac.aircraftid=f.aircraftid
                    ORDER BY c.crewid`))));

app.put("/admin/crew/:id/assign", wrap(async (req, res) => {
  const { flightid, status } = req.body;
  const c = (await q("SELECT * FROM crew WHERE crewid=$1", [req.params.id]))[0];
  if (!c) throw bad(404, "Crew member not found");
  const cl = await pool.connect();
  try {
    await cl.query("BEGIN");
    if (status) await cl.query("UPDATE crew SET status=$1 WHERE crewid=$2", [status, c.crewid]);
    await cl.query("DELETE FROM flight_crew WHERE crewid=$1", [c.crewid]);
    if (flightid) await cl.query("INSERT INTO flight_crew (flightid,crewid,assignedrole) VALUES ($1,$2,$3)", [flightid, c.crewid, c.role]);
    await cl.query("COMMIT");
  } catch (e) {
    await cl.query("ROLLBACK");
    throw e;
  } finally {
    cl.release();
  }
  res.json((await q("SELECT * FROM crew WHERE crewid=$1", [c.crewid]))[0]);
}));

app.get("/admin/dashboard", wrap(async (req, res) => {
  const day = (await q("SELECT to_char(COALESCE(max(flightdate),CURRENT_DATE),'YYYY-MM-DD') AS d FROM daily_schedule"))[0].d;
  const k = (await q(`SELECT
      (SELECT count(DISTINCT flightid) FROM daily_schedule WHERE flightdate=$1::date) AS flightsperday,
      (SELECT COALESCE(sum(totalamount),0) FROM booking WHERE status='Paid') AS revenue,
      (SELECT count(*) FROM booking) AS bookings,
      (SELECT count(*) FROM booking WHERE status IN ('Refunded','Cancelled')) AS cancellations,
      (SELECT COALESCE(sum(seatsleft),0) FROM daily_schedule WHERE flightdate=$1::date) AS seatsleft,
      (SELECT COALESCE(sum(ac.capacity),0) FROM daily_schedule s JOIN flight f ON f.flightid=s.flightid JOIN aircraft ac ON ac.aircraftid=f.aircraftid WHERE s.flightdate=$1::date) AS cap`, [day]))[0];
  const routes = await q(`WITH rc AS (SELECT f.fromairportcode||'-'||f.toairportcode AS route, sum(ac.capacity) AS cap FROM flight f JOIN aircraft ac ON ac.aircraftid=f.aircraftid GROUP BY 1),
      rb AS (SELECT f.fromairportcode||'-'||f.toairportcode AS route,
                    COALESCE(sum(b.totalamount) FILTER (WHERE b.status='Paid'),0) AS revenue,
                    COALESCE(sum(b.seats) FILTER (WHERE b.status IN ('Paid','Confirmed','Pending')),0) AS seats
             FROM booking b JOIN flight f ON f.flightid=b.flightid GROUP BY 1)
      SELECT rb.route, rb.revenue, round(100.0*rb.seats/rc.cap,1) AS occupancy FROM rb JOIN rc USING (route)
      WHERE rb.revenue>0 OR rb.seats>0 ORDER BY rb.revenue DESC`);
  res.json({ day, flightsperday: k.flightsperday, revenue: k.revenue, bookings: k.bookings, cancellations: k.cancellations,
             seatsleft: k.seatsleft, occupancy: k.cap ? Math.round(((k.cap - k.seatsleft) / k.cap) * 100) : 0, routes });
}));

app.listen(process.env.PORT || 5000, () => console.log("PIA API running on port " + (process.env.PORT || 5000)));
# PIA Flight & Reservation Management System

A PIA-inspired airline reservation website built as a university Database Management Systems (DBMS) project. A vanilla HTML/CSS/JavaScript frontend talks to a Node.js (Express) API, which stores everything in a PostgreSQL database.

## Team
- Ayesha Saleem – frontend, API integration, admin panel
- Saba Khursheed – Backend Development using Node.js and Express, including API development and server-side logic.
- Ayesha Kaleem -Complete Database Design and Development, including ERD design, PostgreSQL implementation, and SQL programming.
- Farwa Batool
## Architecture

```
Browser (index.html, login.html, register.html, script.js)
        |  fetch()  via api.js
        v
Express API  (backend/server.js, port 5000)
        |  pg (node-postgres)  via backend/db.js
        v
PostgreSQL database "pia"  (pia_flight_database.sql)
```

## Features

**Passenger:** search flights (Karachi, Lahore, Islamabad, Dubai, Jeddah, London), seat selection, promo codes, booking with e-ticket and PNR, My Booking lookup, cancel with refund, web check-in, flight status, complaints, register and login.

**Admin:** sign-in, dashboard KPIs, add / edit / cancel flights, crew roster with licence and flight hours, crew assignment, complaint management.

## Database (PostgreSQL)

15 ERD tables plus one supporting audit table:

`passenger`, `admin`, `deal`, `airport`, `aircraft`, `crew`, `flight`, `booking`, `daily_schedule`, `ticket`, `payment`, `refund`, `complaint`, `pilot`, `flight_crew`, and `booking_status_audit` (extra table that records booking status changes).

Also included: the view `v_flight_details`, triggers (booking status audit, schedule capacity check, ticket passenger name), primary/foreign keys, CHECK constraints, UNIQUE constraints and role-based access roles (`pia_*_role`).

## How to run (step by step)

**Requirements:** Node.js, PostgreSQL with pgAdmin 4, VS Code with the Live Server extension.

### 1. Create the database
1. Open pgAdmin, right-click **Databases > Create > Database**, name it `pia`.
2. Open **Query Tool on `pia`**, load `pia_flight_database.sql` and run it.
3. Then run `fixes.sql` (extra promo codes and UNIQUE constraints), if it is included in your copy.

### 2. Start the backend
```
cd backend
npm install
```
Create a file named exactly `.env` inside `backend/` (see `.env.example`):
```
DB_USER=postgres
DB_HOST=localhost
DB_NAME=pia
DB_PASSWORD=your_postgres_password
DB_PORT=5432
PORT=5000
```
Then:
```
node server.js
```
Keep this terminal open. Check `http://localhost:5000/flights` shows JSON.

> The `.env` file holds your password. It is never uploaded to GitHub.

### 3. Open the website
Open `index.html` with **Live Server**. If the page says "Cannot reach the server", the backend is not running.

## Demo logins

| Role | Login | Password |
|------|-------|----------|
| Passenger | ayesha.khan@example.com (or AP10003) | Pass@123 |
| Admin | admin@pia.com | Admin@123 |

New passengers can register on the Register page. Passwords of new accounts are stored hashed (scrypt).

## API endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | /airports | List airports |
| GET | /flights?from=&to= | Search flights |
| GET | /flights/:id | One flight |
| GET | /flights/:id/taken-seats | Taken seats |
| GET | /flight-status/:flightno | Flight status |
| GET | /deals, /deals/check/:code | Deals and promo check |
| POST | /bookings | Create booking, ticket and payment |
| GET | /bookings, /bookings/:pnr | My bookings, find by PNR |
| POST | /bookings/:pnr/cancel | Cancel booking (refund) |
| POST | /login, /register | Passenger account |
| POST | /complaints, GET /complaints/:id | Complaints |
| POST | /admin/login | Admin sign-in |
| GET | /admin/dashboard | KPIs |
| POST/PUT | /admin/flights, /admin/flights/:id | Add / edit flight |
| POST | /admin/flights/:id/cancel | Cancel flight |
| GET/PUT | /admin/crew, /admin/crew/:id/assign | Crew roster, assignment |
| GET/PUT | /admin/complaints, /admin/complaints/:id | Manage complaints |

## Project files

| File | Purpose |
|------|---------|
| `index.html`, `login.html`, `register.html` | Pages |
| `style.css`, `script.js` | Styling and page logic |
| `api.js` | Frontend API layer (`fetch` calls to the backend) |
| `backend/server.js`, `backend/db.js` | Express API and PostgreSQL connection |
| `pia_flight_database.sql` | Database schema and seed data |
| `fixes.sql` | Extra promo codes and UNIQUE constraints |

## Known limitations
- Seed data contains flights for one date only; the website ignores the travel date when searching.
- "Round-trip saver" and "Bonus miles" offers are website-only (the `deal` table stores percentage discounts only).
- Crew and pilots have no login.

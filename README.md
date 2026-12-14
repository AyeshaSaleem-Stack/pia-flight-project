# PIA Flight & Reservation Management System

A PIA-inspired airline reservation website developed as a university Database Management Systems (DBMS) project. The project combines an HTML, CSS and JavaScript frontend with a PostgreSQL relational database script for managing airline-related information.

## Project Overview

The system provides passenger-facing reservation features and an administrative interface. Its database design covers passengers, flights, bookings, schedules, tickets, payments, refunds, crew and complaints.

## Frontend Features

### Passenger Features
- Search flights and choose seats.
- Make bookings and view booking information.
- Access e-ticket information.
- Cancel bookings and view refund-related information.
- Login and registration interface.
- Web check-in and Award Plus interface.

### Admin Features
- Dashboard interface.
- Flight and booking management interface.
- Crew management interface.
- Complaint management interface.

### Other Website Sections
- Deals and promotional offers.
- Where We Fly.
- Experience, About and Contact pages.
- Corporate travel information.
- Complaints page.

## Technology Stack

### Frontend
- HTML5
- CSS3
- Vanilla JavaScript
- Hash-based page navigation

### Database
- PostgreSQL
- SQL
- pgAdmin 4

## Database Design – PostgreSQL

The PostgreSQL script is designed around 15 main ERD tables:

1. `passenger` – passenger profile and contact information.
2. `admin` – administrator information.
3. `deal` – promotional deals and discount details.
4. `airport` – airport codes and location information.
5. `aircraft` – aircraft model, capacity and registration.
6. `crew` – crew member details and roles.
7. `flight` – flight number, timings, fare, airports and aircraft.
8. `booking` – passenger flight reservations and booking status.
9. `daily_schedule` – flight dates, schedule status and seats left.
10. `ticket` – ticket number, seat and booking reference.
11. `payment` – payment amount, method and status.
12. `refund` – refund amount, reason and status.
13. `complaint` – passenger complaints and assigned administrator.
14. `pilot` – pilot licence, aircraft rating and flight hours; linked to `crew`.
15. `flight_crew` – junction table connecting flights and crew members.

### Additional Supporting Table

The script also creates `booking_status_audit`, an additional supporting table (not one of the 15 original ERD tables). It stores booking status changes, including the previous status, new status, timestamp and database session user.

### Keys, Relationships and Constraints

- Primary Keys identify records in each table.
- Foreign Keys connect related tables and enforce referential integrity.
- `flight_crew` implements the many-to-many relationship between flights and crew.
- `pilot` uses `crewid` as both its Primary Key and Foreign Key to `crew`.
- Check constraints validate values such as fares, discounts, aircraft capacity, seat counts and date ranges.
- The flight table references `airport` twice: once for departure and once for arrival.

### Views and Materialized View

- `daily_flight_summary` – displays daily schedule information with a calculated flights-per-day value.
- `v_flight_details` – combines flight, departure airport, arrival airport and aircraft details.
- `mv_flight_booking_summary` – stores a summary of bookings, booked seats and revenue for each flight. It can be refreshed with `REFRESH MATERIALIZED VIEW`.

### Function and Stored Procedure

- `get_passenger_bookings(passenger_id)` – returns bookings associated with the supplied passenger ID.
- `update_booking_status(pnr, new_status)` – updates the status of a booking identified by its PNR and raises an exception if the PNR is not found.

### Triggers

The SQL script defines three triggers:

1. `trg_booking_status_audit` – records a booking's old and new status in `booking_status_audit` when its status changes.
2. `trg_check_schedule_capacity` – prevents a schedule's available seats from exceeding the capacity of its assigned aircraft.
3. `trg_set_ticket_passenger_name` – obtains the passenger name through the ticket's booking reference when a ticket is inserted or its PNR is changed.

### Indexes

The script creates indexes on foreign-key columns and additional search/filter columns to support common queries. The additional indexes cover flight number, booking status and booking date, schedule date, payment status, refund status, complaint status and date, deal code, and crew role and status.

### Database Roles and Permissions

The script defines seven PostgreSQL `NOLOGIN` group roles:

| Role | Intended access |
|---|---|
| `pia_admin_role` | Broad management access to tables, views, sequences and specified routines; it is not a PostgreSQL superuser. |
| `pia_passenger_role` | Read access to public flight details, schedules and deals. |
| `pia_pilot_role` | Read access to flight details, schedules and crew assignments. |
| `pia_crew_role` | Read access to flight details, schedules and crew assignments. |
| `pia_operations_role` | Manage flights, schedules, crew, pilots and flight-crew assignments; read airport and aircraft information. |
| `pia_finance_role` | Read booking/payment/refund information, create payment and refund records, and update their statuses. |
| `pia_support_role` | Access permitted passenger contact details, bookings, tickets and complaints; update permitted statuses and view audit records. |

**Role implementation note:** These are `NOLOGIN` group roles, not individual login accounts. Actual database login users must be created and assigned to the appropriate roles separately. The passenger role is limited to public flight, schedule and deal information; passenger-specific booking access requires additional application-level identity controls or row-level security.

### Sample Data

The SQL script includes sample/demo records for the main tables to support database practice and testing. These are illustrative records and are not live PIA operational data. Demo password-hash placeholders are not production authentication credentials.

## Database SQL File

The PostgreSQL script is available in this repository:

`pia_flight_database.sql`

It contains table definitions, relationships, constraints, sample data, indexes, views, a materialized view, a function, a stored procedure, triggers, and role/permission statements.

## How to Run the Frontend

1. Download or clone this repository.
2. Open the project folder.
3. Open `index.html` in a web browser.

The current frontend prototype can be opened directly in a browser.

## Database Setup

1. Open PostgreSQL using pgAdmin 4.
2. Create or select a project database.
3. Open the Query Tool for that database.
4. Open or paste the contents of `pia_flight_database.sql`.
5. Execute the script and review the Messages and object lists for errors.

Run the script in a suitable test database first. Review role-creation and permission statements with the database administrator before using them in a shared or production environment.

## Current Integration Status

The repository contains the frontend prototype and the PostgreSQL database script. The frontend is not yet connected to PostgreSQL through a backend API. A backend service and secure authentication/authorization are required for live database-driven operations.

## Team Project

This project is developed collaboratively. Frontend and database contributions are documented through the files and commit history in this repository. Individual contributions should be identified by the GitHub account used to create each commit.

## Academic Project Note

This is an academic project inspired by airline reservation systems. It is not affiliated with or officially associated with Pakistan International Airlines (PIA).

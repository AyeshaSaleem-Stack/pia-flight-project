const express = require("express");
const cors = require("cors");
const pool = require("./db");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

// Test API
app.get("/", (req, res) => {
    res.send("PIA API is running!");
});

// Get all flights
app.get("/flights", async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM v_flight_details"
        );
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Get bookings with passenger and flight details
app.get("/bookings", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                booking.pnr,
                passenger.fullname,
                flight.flightno,
                departure.city AS departure_city,
                arrival.city AS arrival_city,
                booking.status,
                booking.totalamount,
                booking.seats,
                booking.bookedat
            FROM booking
            JOIN passenger
                ON booking.passengerid = passenger.passengerid
            JOIN flight
                ON booking.flightid = flight.flightid
            JOIN airport AS departure
                ON flight.fromairportcode = departure.airportcode
            JOIN airport AS arrival
                ON flight.toairportcode = arrival.airportcode;
        `);

        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});
app.post("/bookings", async (req, res) => {
    try {
        const { fullname, email, phone, passport, flightno, totalamount, seats } = req.body;

        const passengerResult = await pool.query(
            `INSERT INTO passenger (fullname, email, phone, passport)
             VALUES ($1, $2, $3, $4)
             RETURNING passengerid`,
            [fullname, email, phone, passport]
        );

        const passengerid = passengerResult.rows[0].passengerid;

        const flightResult = await pool.query(
            "SELECT flightid FROM flight WHERE flightno = $1",
            [flightno]
        );

        if (flightResult.rows.length === 0) {
            return res.status(404).json({ error: "Flight not found" });
        }

        const pnr = "PK" + Math.random().toString(36).slice(2, 7).toUpperCase();

        await pool.query(
            `INSERT INTO booking (pnr, passengerid, flightid, status, totalamount, seats, bookedat)
             VALUES ($1, $2, $3, $4, $5, $6, NOW())`,
            [pnr, passengerid, flightResult.rows[0].flightid, "Confirmed", totalamount, seats]
        );

        res.status(201).json({ message: "Booking saved successfully", pnr });

    } catch (error) {
        console.error("Booking save error:", error);
        res.status(500).json({ error: error.message });
    }
});
app.listen(process.env.PORT || 5000, () => {
    console.log("PIA API running on port 5000");
});
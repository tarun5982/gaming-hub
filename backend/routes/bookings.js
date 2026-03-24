const express = require('express');
const db = require('../database/init');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// POST /api/bookings — book a slot (user)
router.post('/', authenticate, authorizeRoles('user'), (req, res) => {
    try {
        const { slot_id, cafe_id, amount, payment_ref } = req.body;

        if (!slot_id || !cafe_id) {
            return res.status(400).json({ error: 'slot_id and cafe_id are required.' });
        }

        const slot = db.prepare('SELECT * FROM slots WHERE id = ? AND cafe_id = ?').get(slot_id, cafe_id);
        if (!slot) {
            return res.status(404).json({ error: 'Slot not found.' });
        }

        if (slot.is_booked) {
            return res.status(409).json({ error: 'Slot is already booked.' });
        }

        // Book the slot in a transaction
        const bookTransaction = db.transaction(() => {
            db.prepare('UPDATE slots SET is_booked = 1 WHERE id = ?').run(slot_id);
            const result = db.prepare('INSERT INTO bookings (user_id, slot_id, cafe_id, amount, payment_ref) VALUES (?, ?, ?, ?, ?)').run(req.user.id, slot_id, cafe_id, amount, payment_ref);
            return result.lastInsertRowid;
        });

        const bookingId = bookTransaction();
        const booking = db.prepare(`
      SELECT b.*, s.date, s.start_time, s.end_time, sys.name as system_name, sys.type as system_type, c.name as cafe_name
      FROM bookings b
      JOIN slots s ON b.slot_id = s.id
      JOIN systems sys ON s.system_id = sys.id
      JOIN cafes c ON b.cafe_id = c.id
      WHERE b.id = ?
    `).get(bookingId);

        res.status(201).json({ message: 'Slot booked successfully!', booking });
    } catch (err) {
        res.status(500).json({ error: 'Failed to book slot.', details: err.message });
    }
});

// GET /api/bookings/my — user's bookings
router.get('/my', authenticate, (req, res) => {
    try {
        const bookings = db.prepare(`
      SELECT b.*, s.date, s.start_time, s.end_time, sys.name as system_name, sys.type as system_type, c.name as cafe_name, c.location as cafe_location
      FROM bookings b
      JOIN slots s ON b.slot_id = s.id
      JOIN systems sys ON s.system_id = sys.id
      JOIN cafes c ON b.cafe_id = c.id
      WHERE b.user_id = ?
      ORDER BY b.created_at DESC
    `).all(req.user.id);
        res.json({ bookings });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch bookings.', details: err.message });
    }
});

// PUT /api/bookings/:id/cancel — cancel booking (user)
router.put('/:id/cancel', authenticate, (req, res) => {
    try {
        const booking = db.prepare('SELECT * FROM bookings WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
        if (!booking) {
            return res.status(404).json({ error: 'Booking not found.' });
        }

        if (booking.status === 'cancelled') {
            return res.status(400).json({ error: 'Booking is already cancelled.' });
        }

        const cancelTransaction = db.transaction(() => {
            db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(booking.id);
            db.prepare('UPDATE slots SET is_booked = 0 WHERE id = ?').run(booking.slot_id);
        });

        cancelTransaction();
        res.json({ message: 'Booking cancelled.' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to cancel booking.', details: err.message });
    }
});

// GET /api/bookings/cafe/:cafeId — owner sees bookings for their café
router.get('/cafe/:cafeId', authenticate, authorizeRoles('owner'), (req, res) => {
    try {
        const cafe = db.prepare('SELECT * FROM cafes WHERE id = ? AND owner_id = ?').get(req.params.cafeId, req.user.id);
        if (!cafe) {
            return res.status(404).json({ error: 'Café not found or not owned by you.' });
        }

        const bookings = db.prepare(`
      SELECT b.*, u.name as user_name, u.email as user_email,
        s.date, s.start_time, s.end_time, sys.name as system_name
      FROM bookings b
      JOIN users u ON b.user_id = u.id
      JOIN slots s ON b.slot_id = s.id
      JOIN systems sys ON s.system_id = sys.id
      WHERE b.cafe_id = ?
      ORDER BY b.created_at DESC
    `).all(req.params.cafeId);

        res.json({ bookings });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch bookings.', details: err.message });
    }
});

module.exports = router;

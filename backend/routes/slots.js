const express = require('express');
const db = require('../database/init');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// GET /api/slots/cafe/:cafeId?date=YYYY-MM-DD
router.get('/cafe/:cafeId', (req, res) => {
    try {
        const { date } = req.query;
        let query = 'SELECT s.*, sys.name as system_name, sys.type as system_type FROM slots s JOIN systems sys ON s.system_id = sys.id WHERE s.cafe_id = ?';
        const params = [req.params.cafeId];

        if (date) {
            query += ' AND s.date = ?';
            params.push(date);
        } else {
            query += " AND s.date >= date('now')";
        }

        query += ' ORDER BY s.date, s.start_time, sys.name';
        const slots = db.prepare(query).all(...params);
        res.json({ slots });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch slots.', details: err.message });
    }
});

// POST /api/slots — create slot (owner)
router.post('/', authenticate, authorizeRoles('owner'), (req, res) => {
    try {
        const { system_id, cafe_id, date, start_time, end_time } = req.body;

        if (!system_id || !cafe_id || !date || !start_time || !end_time) {
            return res.status(400).json({ error: 'system_id, cafe_id, date, start_time, and end_time are required.' });
        }

        const cafe = db.prepare('SELECT * FROM cafes WHERE id = ? AND owner_id = ?').get(cafe_id, req.user.id);
        if (!cafe) {
            return res.status(404).json({ error: 'Café not found or not owned by you.' });
        }

        const system = db.prepare('SELECT * FROM systems WHERE id = ? AND cafe_id = ?').get(system_id, cafe_id);
        if (!system) {
            return res.status(404).json({ error: 'System not found in this café.' });
        }

        const result = db.prepare('INSERT INTO slots (system_id, cafe_id, date, start_time, end_time) VALUES (?, ?, ?, ?, ?)').run(system_id, cafe_id, date, start_time, end_time);
        const slot = db.prepare('SELECT * FROM slots WHERE id = ?').get(result.lastInsertRowid);
        res.status(201).json({ message: 'Slot created.', slot });
    } catch (err) {
        res.status(500).json({ error: 'Failed to create slot.', details: err.message });
    }
});

// POST /api/slots/bulk — create multiple slots (owner)
router.post('/bulk', authenticate, authorizeRoles('owner'), (req, res) => {
    try {
        const { system_id, cafe_id, date, slots: slotTimes } = req.body;

        if (!system_id || !cafe_id || !date || !slotTimes || !slotTimes.length) {
            return res.status(400).json({ error: 'system_id, cafe_id, date, and slots array are required.' });
        }

        const cafe = db.prepare('SELECT * FROM cafes WHERE id = ? AND owner_id = ?').get(cafe_id, req.user.id);
        if (!cafe) {
            return res.status(404).json({ error: 'Café not found or not owned by you.' });
        }

        const insert = db.prepare('INSERT INTO slots (system_id, cafe_id, date, start_time, end_time) VALUES (?, ?, ?, ?, ?)');
        const insertMany = db.transaction((entries) => {
            for (const s of entries) {
                insert.run(system_id, cafe_id, date, s.start_time, s.end_time);
            }
        });

        insertMany(slotTimes);
        res.status(201).json({ message: `${slotTimes.length} slots created.` });
    } catch (err) {
        res.status(500).json({ error: 'Failed to create slots.', details: err.message });
    }
});

// DELETE /api/slots/:id (owner)
router.delete('/:id', authenticate, authorizeRoles('owner'), (req, res) => {
    try {
        const slot = db.prepare(`
      SELECT sl.* FROM slots sl
      JOIN cafes c ON sl.cafe_id = c.id
      WHERE sl.id = ? AND c.owner_id = ?
    `).get(req.params.id, req.user.id);

        if (!slot) {
            return res.status(404).json({ error: 'Slot not found or not owned by you.' });
        }

        db.prepare('DELETE FROM slots WHERE id = ?').run(req.params.id);
        res.json({ message: 'Slot deleted.' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete slot.', details: err.message });
    }
});

module.exports = router;

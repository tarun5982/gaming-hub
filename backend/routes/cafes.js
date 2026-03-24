const express = require('express');
const db = require('../database/init');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// GET /api/cafes — list all cafés (public)
router.get('/', (req, res) => {
    try {
        const cafes = db.prepare(`
      SELECT c.*, u.name as owner_name,
        (SELECT COUNT(*) FROM systems WHERE cafe_id = c.id) as system_count,
        (SELECT COUNT(*) FROM slots WHERE cafe_id = c.id AND is_booked = 0 AND date >= date('now', 'localtime')) as available_slots
      FROM cafes c
      JOIN users u ON c.owner_id = u.id
      ORDER BY c.created_at DESC
    `).all();
        res.json({ cafes });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch cafés.', details: err.message });
    }
});

// GET /api/cafes/:id — café detail
router.get('/:id', (req, res) => {
    try {
        const cafe = db.prepare(`
      SELECT c.*, u.name as owner_name
      FROM cafes c
      JOIN users u ON c.owner_id = u.id
      WHERE c.id = ?
    `).get(req.params.id);

        if (!cafe) {
            return res.status(404).json({ error: 'Café not found.' });
        }

        const systems = db.prepare('SELECT * FROM systems WHERE cafe_id = ?').all(cafe.id);
        const slots = db.prepare('SELECT s.*, sys.name as system_name, sys.type as system_type FROM slots s JOIN systems sys ON s.system_id = sys.id WHERE s.cafe_id = ? AND s.date >= date(\'now\') ORDER BY s.date, s.start_time').all(cafe.id);
        const tournaments = db.prepare('SELECT * FROM tournaments WHERE cafe_id = ? ORDER BY date, time').all(cafe.id);

        res.json({ cafe, systems, slots, tournaments });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch café details.', details: err.message });
    }
});

// POST /api/cafes — create café (owner)
router.post('/', authenticate, authorizeRoles('owner'), (req, res) => {
    try {
        const { name, description, location, price_per_hour } = req.body;

        if (!name || !location || !price_per_hour) {
            return res.status(400).json({ error: 'Name, location, and price_per_hour are required.' });
        }

        const result = db.prepare('INSERT INTO cafes (owner_id, name, description, location, price_per_hour) VALUES (?, ?, ?, ?, ?)').run(req.user.id, name, description || '', location, price_per_hour);

        const cafe = db.prepare('SELECT * FROM cafes WHERE id = ?').get(result.lastInsertRowid);
        res.status(201).json({ message: 'Café created.', cafe });
    } catch (err) {
        res.status(500).json({ error: 'Failed to create café.', details: err.message });
    }
});

// PUT /api/cafes/:id — update café (owner)
router.put('/:id', authenticate, authorizeRoles('owner'), (req, res) => {
    try {
        const cafe = db.prepare('SELECT * FROM cafes WHERE id = ? AND owner_id = ?').get(req.params.id, req.user.id);
        if (!cafe) {
            return res.status(404).json({ error: 'Café not found or not owned by you.' });
        }

        const { name, description, location, price_per_hour } = req.body;
        db.prepare('UPDATE cafes SET name = ?, description = ?, location = ?, price_per_hour = ? WHERE id = ?').run(
            name || cafe.name, description ?? cafe.description, location || cafe.location, price_per_hour || cafe.price_per_hour, cafe.id
        );

        const updated = db.prepare('SELECT * FROM cafes WHERE id = ?').get(cafe.id);
        res.json({ message: 'Café updated.', cafe: updated });
    } catch (err) {
        res.status(500).json({ error: 'Failed to update café.', details: err.message });
    }
});

// DELETE /api/cafes/:id — delete café (owner or admin)
router.delete('/:id', authenticate, authorizeRoles('owner', 'admin'), (req, res) => {
    try {
        const cafe = db.prepare('SELECT * FROM cafes WHERE id = ?').get(req.params.id);
        if (!cafe) {
            return res.status(404).json({ error: 'Café not found.' });
        }

        if (req.user.role === 'owner' && cafe.owner_id !== req.user.id) {
            return res.status(403).json({ error: 'Not your café.' });
        }

        db.prepare('DELETE FROM cafes WHERE id = ?').run(req.params.id);
        res.json({ message: 'Café deleted.' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete café.', details: err.message });
    }
});

module.exports = router;

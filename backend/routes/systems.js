const express = require('express');
const db = require('../database/init');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// GET /api/systems/cafe/:cafeId
router.get('/cafe/:cafeId', (req, res) => {
    try {
        const systems = db.prepare('SELECT * FROM systems WHERE cafe_id = ?').all(req.params.cafeId);
        res.json({ systems });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch systems.', details: err.message });
    }
});

// POST /api/systems — add system (owner)
router.post('/', authenticate, authorizeRoles('owner'), (req, res) => {
    try {
        const { cafe_id, name, type } = req.body;

        if (!cafe_id || !name || !type) {
            return res.status(400).json({ error: 'cafe_id, name, and type are required.' });
        }

        const cafe = db.prepare('SELECT * FROM cafes WHERE id = ? AND owner_id = ?').get(cafe_id, req.user.id);
        if (!cafe) {
            return res.status(404).json({ error: 'Café not found or not owned by you.' });
        }

        if (!['PC', 'Console'].includes(type)) {
            return res.status(400).json({ error: 'Type must be PC or Console.' });
        }

        const result = db.prepare('INSERT INTO systems (cafe_id, name, type) VALUES (?, ?, ?)').run(cafe_id, name, type);
        const system = db.prepare('SELECT * FROM systems WHERE id = ?').get(result.lastInsertRowid);
        res.status(201).json({ message: 'System added.', system });
    } catch (err) {
        res.status(500).json({ error: 'Failed to add system.', details: err.message });
    }
});

// DELETE /api/systems/:id (owner)
router.delete('/:id', authenticate, authorizeRoles('owner'), (req, res) => {
    try {
        const system = db.prepare(`
      SELECT s.* FROM systems s
      JOIN cafes c ON s.cafe_id = c.id
      WHERE s.id = ? AND c.owner_id = ?
    `).get(req.params.id, req.user.id);

        if (!system) {
            return res.status(404).json({ error: 'System not found or not owned by you.' });
        }

        db.prepare('DELETE FROM systems WHERE id = ?').run(req.params.id);
        res.json({ message: 'System deleted.' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete system.', details: err.message });
    }
});

module.exports = router;

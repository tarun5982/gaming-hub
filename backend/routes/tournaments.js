const express = require('express');
const db = require('../database/init');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// GET /api/tournaments — list all
router.get('/', (req, res) => {
    try {
        const tournaments = db.prepare(`
      SELECT t.*, c.name as cafe_name, c.location as cafe_location
      FROM tournaments t
      JOIN cafes c ON t.cafe_id = c.id
      ORDER BY t.date, t.time
    `).all();
        res.json({ tournaments });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch tournaments.', details: err.message });
    }
});

// POST /api/tournaments — create (owner)
router.post('/', authenticate, authorizeRoles('owner'), (req, res) => {
    try {
        const { cafe_id, game_name, date, time, max_players } = req.body;

        if (!cafe_id || !game_name || !date || !time || !max_players) {
            return res.status(400).json({ error: 'All fields are required.' });
        }

        const cafe = db.prepare('SELECT * FROM cafes WHERE id = ? AND owner_id = ?').get(cafe_id, req.user.id);
        if (!cafe) {
            return res.status(404).json({ error: 'Café not found or not owned by you.' });
        }

        const result = db.prepare('INSERT INTO tournaments (cafe_id, game_name, date, time, max_players) VALUES (?, ?, ?, ?, ?)').run(cafe_id, game_name, date, time, max_players);
        const tournament = db.prepare('SELECT * FROM tournaments WHERE id = ?').get(result.lastInsertRowid);
        res.status(201).json({ message: 'Tournament created.', tournament });
    } catch (err) {
        res.status(500).json({ error: 'Failed to create tournament.', details: err.message });
    }
});

// POST /api/tournaments/:id/join — user joins
router.post('/:id/join', authenticate, authorizeRoles('user'), (req, res) => {
    try {
        const tournament = db.prepare('SELECT * FROM tournaments WHERE id = ?').get(req.params.id);
        if (!tournament) {
            return res.status(404).json({ error: 'Tournament not found.' });
        }

        if (tournament.current_players >= tournament.max_players) {
            return res.status(409).json({ error: 'Tournament is full.' });
        }

        const existing = db.prepare('SELECT * FROM tournament_registrations WHERE tournament_id = ? AND user_id = ?').get(tournament.id, req.user.id);
        if (existing) {
            return res.status(409).json({ error: 'Already registered for this tournament.' });
        }

        const joinTransaction = db.transaction(() => {
            db.prepare('INSERT INTO tournament_registrations (tournament_id, user_id) VALUES (?, ?)').run(tournament.id, req.user.id);
            db.prepare('UPDATE tournaments SET current_players = current_players + 1 WHERE id = ?').run(tournament.id);
        });

        joinTransaction();
        res.status(201).json({ message: 'Successfully joined the tournament!' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to join tournament.', details: err.message });
    }
});

// GET /api/tournaments/:id/participants
router.get('/:id/participants', (req, res) => {
    try {
        const participants = db.prepare(`
      SELECT u.id, u.name, u.email, tr.created_at as registered_at
      FROM tournament_registrations tr
      JOIN users u ON tr.user_id = u.id
      WHERE tr.tournament_id = ?
      ORDER BY tr.created_at
    `).all(req.params.id);
        res.json({ participants });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch participants.', details: err.message });
    }
});

// GET /api/tournaments/my — user's tournaments
router.get('/my/registered', authenticate, (req, res) => {
    try {
        const tournaments = db.prepare(`
      SELECT t.*, c.name as cafe_name, c.location as cafe_location, tr.created_at as registered_at
      FROM tournament_registrations tr
      JOIN tournaments t ON tr.tournament_id = t.id
      JOIN cafes c ON t.cafe_id = c.id
      WHERE tr.user_id = ?
      ORDER BY t.date, t.time
    `).all(req.user.id);
        res.json({ tournaments });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch your tournaments.', details: err.message });
    }
});

// DELETE /api/tournaments/:id (owner)
router.delete('/:id', authenticate, authorizeRoles('owner'), (req, res) => {
    try {
        const tournament = db.prepare(`
      SELECT t.* FROM tournaments t
      JOIN cafes c ON t.cafe_id = c.id
      WHERE t.id = ? AND c.owner_id = ?
    `).get(req.params.id, req.user.id);

        if (!tournament) {
            return res.status(404).json({ error: 'Tournament not found or not owned by you.' });
        }

        db.prepare('DELETE FROM tournaments WHERE id = ?').run(req.params.id);
        res.json({ message: 'Tournament deleted.' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete tournament.', details: err.message });
    }
});

module.exports = router;

const express = require('express');
const db = require('../database/init');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// All admin routes require admin role
router.use(authenticate, authorizeRoles('admin'));

// GET /api/admin/users
router.get('/users', (req, res) => {
    try {
        const users = db.prepare('SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC').all();
        res.json({ users });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch users.', details: err.message });
    }
});

// GET /api/admin/cafes
router.get('/cafes', (req, res) => {
    try {
        const cafes = db.prepare(`
      SELECT c.*, u.name as owner_name,
        (SELECT COUNT(*) FROM systems WHERE cafe_id = c.id) as system_count,
        (SELECT COUNT(*) FROM bookings WHERE cafe_id = c.id AND status = 'confirmed') as booking_count
      FROM cafes c
      JOIN users u ON c.owner_id = u.id
      ORDER BY c.created_at DESC
    `).all();
        res.json({ cafes });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch cafés.', details: err.message });
    }
});

// GET /api/admin/bookings
router.get('/bookings', (req, res) => {
    try {
        const bookings = db.prepare(`
      SELECT b.*, u.name as user_name, u.email as user_email,
        c.name as cafe_name, s.date, s.start_time, s.end_time,
        sys.name as system_name
      FROM bookings b
      JOIN users u ON b.user_id = u.id
      JOIN cafes c ON b.cafe_id = c.id
      JOIN slots s ON b.slot_id = s.id
      JOIN systems sys ON s.system_id = sys.id
      ORDER BY b.created_at DESC
    `).all();
        res.json({ bookings });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch bookings.', details: err.message });
    }
});

// DELETE /api/admin/users/:id
router.delete('/users/:id', (req, res) => {
    try {
        const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
        if (!user) {
            return res.status(404).json({ error: 'User not found.' });
        }
        if (user.role === 'admin') {
            return res.status(403).json({ error: 'Cannot delete admin.' });
        }
        db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
        res.json({ message: 'User deleted.' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete user.', details: err.message });
    }
});

// DELETE /api/admin/cafes/:id
router.delete('/cafes/:id', (req, res) => {
    try {
        const cafe = db.prepare('SELECT * FROM cafes WHERE id = ?').get(req.params.id);
        if (!cafe) {
            return res.status(404).json({ error: 'Café not found.' });
        }
        db.prepare('DELETE FROM cafes WHERE id = ?').run(req.params.id);
        res.json({ message: 'Café deleted.' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete café.', details: err.message });
    }
});

// GET /api/admin/stats — dashboard stats
router.get('/stats', (req, res) => {
    try {
        const totalUsers = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
        const totalCafes = db.prepare('SELECT COUNT(*) as count FROM cafes').get().count;
        const totalBookings = db.prepare("SELECT COUNT(*) as count FROM bookings WHERE status = 'confirmed'").get().count;
        const totalTournaments = db.prepare('SELECT COUNT(*) as count FROM tournaments').get().count;
        res.json({ stats: { totalUsers, totalCafes, totalBookings, totalTournaments } });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch stats.', details: err.message });
    }
});

module.exports = router;

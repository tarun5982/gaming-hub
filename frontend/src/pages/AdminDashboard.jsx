import { useState, useEffect } from 'react';
import api from '../services/api';

export default function AdminDashboard() {
    const [stats, setStats] = useState({ totalUsers: 0, totalCafes: 0, totalBookings: 0, totalTournaments: 0 });
    const [users, setUsers] = useState([]);
    const [cafes, setCafes] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [activeTab, setActiveTab] = useState('overview');
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState({ type: '', text: '' });

    useEffect(() => { fetchAll(); }, []);

    const fetchAll = async () => {
        try {
            const [statsRes, usersRes, cafesRes, bookingsRes] = await Promise.all([
                api.get('/admin/stats'),
                api.get('/admin/users'),
                api.get('/admin/cafes'),
                api.get('/admin/bookings'),
            ]);
            setStats(statsRes.data.stats);
            setUsers(usersRes.data.users);
            setCafes(cafesRes.data.cafes);
            setBookings(bookingsRes.data.bookings);
        } catch { } finally { setLoading(false); }
    };

    const flash = (type, text) => {
        setMessage({ type, text });
        setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    };

    const handleDeleteUser = async (id) => {
        try {
            await api.delete(`/admin/users/${id}`);
            flash('success', 'User deleted.');
            fetchAll();
        } catch (err) { flash('error', err.response?.data?.error || 'Failed.'); }
    };

    const handleDeleteCafe = async (id) => {
        try {
            await api.delete(`/admin/cafes/${id}`);
            flash('success', 'Café deleted.');
            fetchAll();
        } catch (err) { flash('error', err.response?.data?.error || 'Failed.'); }
    };

    if (loading) return <div className="loading-center"><div className="spinner"></div></div>;

    return (
        <div className="page-container">
            <h1 className="page-title">Admin Dashboard</h1>
            <p className="page-subtitle">Manage the entire platform</p>

            {message.text && <div className={`alert ${message.type === 'success' ? 'alert-success' : 'alert-error'}`}>{message.text}</div>}

            <div className="tabs">
                <button className={`tab ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')}>📊 Overview</button>
                <button className={`tab ${activeTab === 'users' ? 'active' : ''}`} onClick={() => setActiveTab('users')}>👥 Users ({users.length})</button>
                <button className={`tab ${activeTab === 'cafes' ? 'active' : ''}`} onClick={() => setActiveTab('cafes')}>🏪 Cafés ({cafes.length})</button>
                <button className={`tab ${activeTab === 'bookings' ? 'active' : ''}`} onClick={() => setActiveTab('bookings')}>📋 Bookings ({bookings.length})</button>
            </div>

            {/* Overview */}
            {activeTab === 'overview' && (
                <div className="animate-fade-in-up" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
                    <div className="stat-card">
                        <div className="stat-value">{stats.totalUsers}</div>
                        <div className="stat-label">Total Users</div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-value">{stats.totalCafes}</div>
                        <div className="stat-label">Total Cafés</div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-value">{stats.totalBookings}</div>
                        <div className="stat-label">Active Bookings</div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-value">{stats.totalTournaments}</div>
                        <div className="stat-label">Tournaments</div>
                    </div>
                </div>
            )}

            {/* Users */}
            {activeTab === 'users' && (
                <div className="animate-fade-in-up table-container">
                    <table>
                        <thead>
                            <tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th>Action</th></tr>
                        </thead>
                        <tbody>
                            {users.map(u => (
                                <tr key={u.id}>
                                    <td><strong>{u.name}</strong></td>
                                    <td>{u.email}</td>
                                    <td><span className={`badge ${u.role === 'admin' ? 'badge-warning' : u.role === 'owner' ? 'badge-accent' : 'badge-primary'}`}>{u.role}</span></td>
                                    <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{new Date(u.created_at).toLocaleDateString()}</td>
                                    <td>
                                        {u.role !== 'admin' && (
                                            <button onClick={() => handleDeleteUser(u.id)} className="btn btn-danger btn-sm">Delete</button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Cafes */}
            {activeTab === 'cafes' && (
                <div className="animate-fade-in-up table-container">
                    <table>
                        <thead>
                            <tr><th>Café</th><th>Owner</th><th>Location</th><th>Price/hr</th><th>Systems</th><th>Bookings</th><th>Action</th></tr>
                        </thead>
                        <tbody>
                            {cafes.map(c => (
                                <tr key={c.id}>
                                    <td><strong>{c.name}</strong></td>
                                    <td>{c.owner_name}</td>
                                    <td>{c.location}</td>
                                    <td>Rs.{c.price_per_hour}</td>
                                    <td>{c.system_count}</td>
                                    <td>{c.booking_count}</td>
                                    <td><button onClick={() => handleDeleteCafe(c.id)} className="btn btn-danger btn-sm">Delete</button></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Bookings */}
            {activeTab === 'bookings' && (
                <div className="animate-fade-in-up table-container">
                    <table>
                        <thead>
                            <tr><th>User</th><th>Café</th><th>System</th><th>Date</th><th>Time</th><th>Status</th></tr>
                        </thead>
                        <tbody>
                            {bookings.map(b => (
                                <tr key={b.id}>
                                    <td>{b.user_name}<br /><span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{b.user_email}</span></td>
                                    <td>{b.cafe_name}</td>
                                    <td>{b.system_name}</td>
                                    <td>{b.date}</td>
                                    <td>{b.start_time} - {b.end_time}</td>
                                    <td><span className={`badge ${b.status === 'confirmed' ? 'badge-success' : 'badge-danger'}`}>{b.status}</span></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

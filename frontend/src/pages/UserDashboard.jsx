import { useState, useEffect } from 'react';
import api from '../services/api';

export default function UserDashboard() {
    const [bookings, setBookings] = useState([]);
    const [tournaments, setTournaments] = useState([]);
    const [activeTab, setActiveTab] = useState('bookings');
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState({ type: '', text: '' });

    useEffect(() => {
        Promise.all([
            api.get('/bookings/my'),
            api.get('/tournaments/my/registered'),
        ]).then(([bRes, tRes]) => {
            setBookings(bRes.data.bookings);
            setTournaments(tRes.data.tournaments);
        }).catch(() => { }).finally(() => setLoading(false));
    }, []);

    const handleCancel = async (bookingId) => {
        try {
            await api.put(`/bookings/${bookingId}/cancel`);
            setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, status: 'cancelled' } : b));
            setMessage({ type: 'success', text: 'Booking cancelled.' });
        } catch (err) {
            setMessage({ type: 'error', text: err.response?.data?.error || 'Cancel failed.' });
        }
        setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    };

    if (loading) return <div className="loading-center"><div className="spinner"></div></div>;

    return (
        <div className="page-container">
            <h1 className="page-title">My Dashboard</h1>
            <p className="page-subtitle">Manage your bookings and tournaments</p>

            {message.text && <div className={`alert ${message.type === 'success' ? 'alert-success' : 'alert-error'}`}>{message.text}</div>}

            <div className="tabs">
                <button className={`tab ${activeTab === 'bookings' ? 'active' : ''}`} onClick={() => setActiveTab('bookings')}>
                    📋 My Bookings ({bookings.length})
                </button>
                <button className={`tab ${activeTab === 'tournaments' ? 'active' : ''}`} onClick={() => setActiveTab('tournaments')}>
                    🏆 My Tournaments ({tournaments.length})
                </button>
            </div>

            {activeTab === 'bookings' && (
                <div className="animate-fade-in-up">
                    {bookings.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                            <span style={{ fontSize: '2.5rem', display: 'block', marginBottom: '0.5rem' }}>📋</span>
                            No bookings yet. Browse cafés to book a slot!
                        </div>
                    ) : (
                        <div style={{ display: 'grid', gap: '0.75rem' }}>
                            {bookings.map(b => (
                                <div key={b.id} className="card" style={{
                                    padding: '1.25rem',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    flexWrap: 'wrap',
                                    gap: '1rem',
                                }}>
                                    <div>
                                        <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.25rem' }}>{b.cafe_name}</h3>
                                        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                                            {b.system_type === 'PC' ? '🖥️' : '🎮'} {b.system_name} • {b.start_time} - {b.end_time}
                                        </p>
                                        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                                            📅 {new Date(b.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                                            {b.cafe_location && ` • 📍 ${b.cafe_location}`}
                                        </p>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                        <span className={`badge ${b.status === 'confirmed' ? 'badge-success' : 'badge-danger'}`}>
                                            {b.status === 'confirmed' ? '✓ Confirmed' : '✗ Cancelled'}
                                        </span>
                                        {b.status === 'confirmed' && (
                                            <button onClick={() => handleCancel(b.id)} className="btn btn-danger btn-sm">
                                                Cancel
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {activeTab === 'tournaments' && (
                <div className="animate-fade-in-up">
                    {tournaments.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                            <span style={{ fontSize: '2.5rem', display: 'block', marginBottom: '0.5rem' }}>🏆</span>
                            No tournaments joined yet. Check out café tournaments!
                        </div>
                    ) : (
                        <div style={{ display: 'grid', gap: '0.75rem' }}>
                            {tournaments.map(t => (
                                <div key={t.id} className="card" style={{ padding: '1.25rem' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                                        <div>
                                            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.25rem' }}>🎮 {t.game_name}</h3>
                                            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                                                📍 {t.cafe_name} • 📅 {new Date(t.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} at {t.time}
                                            </p>
                                        </div>
                                        <span className="badge badge-primary">👥 {t.current_players}/{t.max_players}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function OwnerDashboard() {
    const { user } = useAuth();
    const [cafes, setCafes] = useState([]);
    const [selectedCafe, setSelectedCafe] = useState(null);
    const [systems, setSystems] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [tournaments, setTournaments] = useState([]);
    const [activeTab, setActiveTab] = useState('cafe');
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState({ type: '', text: '' });

    // Forms
    const [cafeForm, setCafeForm] = useState({ name: '', description: '', location: '', price_per_hour: '' });
    const [systemForm, setSystemForm] = useState({ name: '', type: 'PC' });
    const [slotForm, setSlotForm] = useState({ system_id: '', date: '', start_time: '', end_time: '' });
    const [tournamentForm, setTournamentForm] = useState({ game_name: '', date: '', time: '', max_players: '' });
    const [showCafeForm, setShowCafeForm] = useState(false);

    useEffect(() => { fetchCafes(); }, []);

    const fetchCafes = async () => {
        try {
            const res = await api.get('/cafes');
            const myCafes = res.data.cafes.filter(c => c.owner_id === user.id);
            setCafes(myCafes);
            if (myCafes.length > 0 && !selectedCafe) {
                selectCafe(myCafes[0]);
            }
        } catch { } finally { setLoading(false); }
    };

    const selectCafe = async (cafe) => {
        setSelectedCafe(cafe);
        try {
            const [sysRes, bookRes, tRes] = await Promise.all([
                api.get(`/systems/cafe/${cafe.id}`),
                api.get(`/bookings/cafe/${cafe.id}`),
                api.get('/tournaments'),
            ]);
            setSystems(sysRes.data.systems);
            setBookings(bookRes.data.bookings);
            setTournaments(tRes.data.tournaments.filter(t => t.cafe_id === cafe.id));
        } catch { }
    };

    const flash = (type, text) => {
        setMessage({ type, text });
        setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    };

    const handleCreateCafe = async (e) => {
        e.preventDefault();
        try {
            await api.post('/cafes', { ...cafeForm, price_per_hour: Number(cafeForm.price_per_hour) });
            flash('success', 'Café created!');
            setCafeForm({ name: '', description: '', location: '', price_per_hour: '' });
            setShowCafeForm(false);
            fetchCafes();
        } catch (err) { flash('error', err.response?.data?.error || 'Failed.'); }
    };

    const handleAddSystem = async (e) => {
        e.preventDefault();
        try {
            await api.post('/systems', { cafe_id: selectedCafe.id, ...systemForm });
            flash('success', 'System added!');
            setSystemForm({ name: '', type: 'PC' });
            selectCafe(selectedCafe);
        } catch (err) { flash('error', err.response?.data?.error || 'Failed.'); }
    };

    const handleDeleteSystem = async (id) => {
        try {
            await api.delete(`/systems/${id}`);
            flash('success', 'System deleted.');
            selectCafe(selectedCafe);
        } catch (err) { flash('error', err.response?.data?.error || 'Failed.'); }
    };

    const handleCreateSlot = async (e) => {
        e.preventDefault();
        try {
            await api.post('/slots', { cafe_id: selectedCafe.id, ...slotForm, system_id: Number(slotForm.system_id) });
            flash('success', 'Slot created!');
            setSlotForm({ system_id: '', date: '', start_time: '', end_time: '' });
            selectCafe(selectedCafe);
        } catch (err) { flash('error', err.response?.data?.error || 'Failed.'); }
    };

    const handleCreateTournament = async (e) => {
        e.preventDefault();
        try {
            await api.post('/tournaments', { cafe_id: selectedCafe.id, ...tournamentForm, max_players: Number(tournamentForm.max_players) });
            flash('success', 'Tournament created!');
            setTournamentForm({ game_name: '', date: '', time: '', max_players: '' });
            selectCafe(selectedCafe);
        } catch (err) { flash('error', err.response?.data?.error || 'Failed.'); }
    };

    const handleDeleteTournament = async (id) => {
        try {
            await api.delete(`/tournaments/${id}`);
            flash('success', 'Tournament deleted.');
            selectCafe(selectedCafe);
        } catch (err) { flash('error', err.response?.data?.error || 'Failed.'); }
    };

    if (loading) return <div className="loading-center"><div className="spinner"></div></div>;

    return (
        <div className="page-container">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                    <h1 className="page-title">Owner Dashboard</h1>
                    <p className="page-subtitle" style={{ marginBottom: 0 }}>Manage your gaming café</p>
                </div>
                <button onClick={() => setShowCafeForm(!showCafeForm)} className="btn btn-primary">
                    + New Café
                </button>
            </div>

            {message.text && <div className={`alert ${message.type === 'success' ? 'alert-success' : 'alert-error'}`}>{message.text}</div>}

            {/* Create Café Form */}
            {showCafeForm && (
                <div className="card animate-fade-in-up" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
                    <h3 style={{ fontWeight: 700, marginBottom: '1rem' }}>Create New Café</h3>
                    <form onSubmit={handleCreateCafe} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div>
                            <label className="label">Café Name</label>
                            <input className="input-field" value={cafeForm.name} onChange={e => setCafeForm({ ...cafeForm, name: e.target.value })} required />
                        </div>
                        <div>
                            <label className="label">Location</label>
                            <input className="input-field" value={cafeForm.location} onChange={e => setCafeForm({ ...cafeForm, location: e.target.value })} required />
                        </div>
                        <div>
                            <label className="label">Price per Hour (Rs.)</label>
                            <input type="number" className="input-field" value={cafeForm.price_per_hour} onChange={e => setCafeForm({ ...cafeForm, price_per_hour: e.target.value })} required />
                        </div>
                        <div>
                            <label className="label">Description</label>
                            <input className="input-field" value={cafeForm.description} onChange={e => setCafeForm({ ...cafeForm, description: e.target.value })} />
                        </div>
                        <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '0.5rem' }}>
                            <button type="submit" className="btn btn-primary">Create Café</button>
                            <button type="button" onClick={() => setShowCafeForm(false)} className="btn btn-outline">Cancel</button>
                        </div>
                    </form>
                </div>
            )}

            {/* Café Selector */}
            {cafes.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                    <span style={{ fontSize: '2.5rem', display: 'block', marginBottom: '0.5rem' }}>🏪</span>
                    No cafés yet. Create one to get started!
                </div>
            ) : (
                <>
                    {cafes.length > 1 && (
                        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
                            {cafes.map(c => (
                                <button key={c.id} onClick={() => selectCafe(c)} className={selectedCafe?.id === c.id ? 'btn btn-primary btn-sm' : 'btn btn-outline btn-sm'}>
                                    {c.name}
                                </button>
                            ))}
                        </div>
                    )}

                    {selectedCafe && (
                        <>
                            {/* Cafe Info Header */}
                            <div className="card" style={{ padding: '1.25rem', marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                                <div>
                                    <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>{selectedCafe.name}</h2>
                                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>📍 {selectedCafe.location} • Rs.{selectedCafe.price_per_hour}/hr</p>
                                </div>
                                <div style={{ display: 'flex', gap: '1rem' }}>
                                    <div className="stat-card" style={{ padding: '0.75rem 1rem', minWidth: 'auto' }}>
                                        <div className="stat-value" style={{ fontSize: '1.25rem' }}>{systems.length}</div>
                                        <div className="stat-label" style={{ fontSize: '0.7rem' }}>Systems</div>
                                    </div>
                                    <div className="stat-card" style={{ padding: '0.75rem 1rem', minWidth: 'auto' }}>
                                        <div className="stat-value" style={{ fontSize: '1.25rem' }}>{bookings.filter(b => b.status === 'confirmed').length}</div>
                                        <div className="stat-label" style={{ fontSize: '0.7rem' }}>Bookings</div>
                                    </div>
                                    <div className="stat-card" style={{ padding: '0.75rem 1rem', minWidth: 'auto' }}>
                                        <div className="stat-value" style={{ fontSize: '1.25rem' }}>{tournaments.length}</div>
                                        <div className="stat-label" style={{ fontSize: '0.7rem' }}>Tournaments</div>
                                    </div>
                                </div>
                            </div>

                            {/* Tabs */}
                            <div className="tabs">
                                <button className={`tab ${activeTab === 'systems' ? 'active' : ''}`} onClick={() => setActiveTab('systems')}>🖥️ Systems</button>
                                <button className={`tab ${activeTab === 'slots' ? 'active' : ''}`} onClick={() => setActiveTab('slots')}>⏰ Slots</button>
                                <button className={`tab ${activeTab === 'bookings' ? 'active' : ''}`} onClick={() => setActiveTab('bookings')}>📋 Bookings</button>
                                <button className={`tab ${activeTab === 'tournaments' ? 'active' : ''}`} onClick={() => setActiveTab('tournaments')}>🏆 Tournaments</button>
                            </div>

                            {/* Systems Tab */}
                            {activeTab === 'systems' && (
                                <div className="animate-fade-in-up">
                                    <form onSubmit={handleAddSystem} style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
                                        <input className="input-field" style={{ flex: '1 1 200px' }} placeholder="System name (e.g. RTX 4090 #3)" value={systemForm.name} onChange={e => setSystemForm({ ...systemForm, name: e.target.value })} required />
                                        <select className="input-field" style={{ flex: '0 1 150px' }} value={systemForm.type} onChange={e => setSystemForm({ ...systemForm, type: e.target.value })}>
                                            <option value="PC">🖥️ PC</option>
                                            <option value="Console">🎮 Console</option>
                                        </select>
                                        <button type="submit" className="btn btn-primary">+ Add</button>
                                    </form>
                                    {systems.length === 0 ? (
                                        <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>No systems added yet.</p>
                                    ) : (
                                        <div style={{ display: 'grid', gap: '0.5rem' }}>
                                            {systems.map(sys => (
                                                <div key={sys.id} className="card" style={{ padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                    <span>{sys.type === 'PC' ? '🖥️' : '🎮'} <strong>{sys.name}</strong> <span className={`badge ${sys.type === 'PC' ? 'badge-primary' : 'badge-accent'}`} style={{ marginLeft: '0.5rem' }}>{sys.type}</span></span>
                                                    <button onClick={() => handleDeleteSystem(sys.id)} className="btn btn-danger btn-sm">Delete</button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Slots Tab */}
                            {activeTab === 'slots' && (
                                <div className="animate-fade-in-up">
                                    <form onSubmit={handleCreateSlot} style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
                                        <select className="input-field" style={{ flex: '1 1 180px' }} value={slotForm.system_id} onChange={e => setSlotForm({ ...slotForm, system_id: e.target.value })} required>
                                            <option value="">Select System</option>
                                            {systems.map(s => <option key={s.id} value={s.id}>{s.name} ({s.type})</option>)}
                                        </select>
                                        <input type="date" className="input-field" style={{ flex: '0 1 160px' }} value={slotForm.date} onChange={e => setSlotForm({ ...slotForm, date: e.target.value })} required />
                                        <input type="time" className="input-field" style={{ flex: '0 1 130px' }} value={slotForm.start_time} onChange={e => setSlotForm({ ...slotForm, start_time: e.target.value })} required />
                                        <input type="time" className="input-field" style={{ flex: '0 1 130px' }} value={slotForm.end_time} onChange={e => setSlotForm({ ...slotForm, end_time: e.target.value })} required />
                                        <button type="submit" className="btn btn-primary">+ Add Slot</button>
                                    </form>
                                    <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '1rem' }}>💡 Slots are auto-generated by the seed script. Use this form to add more.</p>
                                </div>
                            )}

                            {/* Bookings Tab */}
                            {activeTab === 'bookings' && (
                                <div className="animate-fade-in-up">
                                    {bookings.length === 0 ? (
                                        <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>No bookings yet.</p>
                                    ) : (
                                        <div className="table-container">
                                            <table>
                                                <thead>
                                                    <tr>
                                                        <th>User</th>
                                                        <th>System</th>
                                                        <th>Date</th>
                                                        <th>Time</th>
                                                        <th>Status</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {bookings.map(b => (
                                                        <tr key={b.id}>
                                                            <td>{b.user_name}<br /><span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{b.user_email}</span></td>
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
                            )}

                            {/* Tournaments Tab */}
                            {activeTab === 'tournaments' && (
                                <div className="animate-fade-in-up">
                                    <form onSubmit={handleCreateTournament} style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
                                        <input className="input-field" style={{ flex: '1 1 180px' }} placeholder="Game name" value={tournamentForm.game_name} onChange={e => setTournamentForm({ ...tournamentForm, game_name: e.target.value })} required />
                                        <input type="date" className="input-field" style={{ flex: '0 1 160px' }} value={tournamentForm.date} onChange={e => setTournamentForm({ ...tournamentForm, date: e.target.value })} required />
                                        <input type="time" className="input-field" style={{ flex: '0 1 130px' }} value={tournamentForm.time} onChange={e => setTournamentForm({ ...tournamentForm, time: e.target.value })} required />
                                        <input type="number" className="input-field" style={{ flex: '0 1 120px' }} placeholder="Max players" value={tournamentForm.max_players} onChange={e => setTournamentForm({ ...tournamentForm, max_players: e.target.value })} required />
                                        <button type="submit" className="btn btn-primary">+ Create</button>
                                    </form>
                                    {tournaments.length === 0 ? (
                                        <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>No tournaments yet.</p>
                                    ) : (
                                        <div style={{ display: 'grid', gap: '0.5rem' }}>
                                            {tournaments.map(t => (
                                                <div key={t.id} className="card" style={{ padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                                                    <div>
                                                        <strong>🎮 {t.game_name}</strong>
                                                        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>📅 {t.date} at {t.time} • 👥 {t.current_players}/{t.max_players}</p>
                                                    </div>
                                                    <button onClick={() => handleDeleteTournament(t.id)} className="btn btn-danger btn-sm">Delete</button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </>
                    )}
                </>
            )}
        </div>
    );
}

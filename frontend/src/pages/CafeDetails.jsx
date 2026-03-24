import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import PaymentModal from '../components/PaymentModal';
import BookingReceipt from '../components/BookingReceipt';

export default function CafeDetails() {
    const { id } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [cafe, setCafe] = useState(null);
    const [systems, setSystems] = useState([]);
    const [slots, setSlots] = useState([]);
    const [tournaments, setTournaments] = useState([]);
    const [selectedDate, setSelectedDate] = useState('');
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState({ type: '', text: '' });
    const [activeTab, setActiveTab] = useState('slots');
    const [selectedSlot, setSelectedSlot] = useState(null);
    const [showPayment, setShowPayment] = useState(false);
    const [receiptData, setReceiptData] = useState(null);
    const [showReceipt, setShowReceipt] = useState(false);
    const [selectedDuration, setSelectedDuration] = useState(1);
    const [selectedSlots, setSelectedSlots] = useState([]);
    const [bookingInProgress, setBookingInProgress] = useState(false);

    useEffect(() => {
        fetchData();
    }, [id]);

    const fetchData = async () => {
        try {
            const res = await api.get(`/cafes/${id}`);
            setCafe(res.data.cafe);
            setSystems(res.data.systems);
            setSlots(res.data.slots);
            setTournaments(res.data.tournaments);
            const dates = [...new Set(res.data.slots.map(s => s.date))];
            if (dates.length > 0) setSelectedDate(dates[0]);
        } catch {
            navigate('/');
        } finally {
            setLoading(false);
        }
    };

    // Select a slot and auto-select consecutive slots based on duration
    const handleSlotClick = (slot, systemSlots) => {
        if (slot.is_booked) return;

        // Find slot index in the system's sorted slots
        const slotIndex = systemSlots.findIndex(s => s.id === slot.id);
        if (slotIndex === -1) return;

        // Check if consecutive slots are available for the selected duration
        const consecutiveSlots = [];
        for (let i = 0; i < selectedDuration; i++) {
            const nextSlot = systemSlots[slotIndex + i];
            if (!nextSlot || nextSlot.is_booked) break;
            consecutiveSlots.push(nextSlot);
        }

        if (consecutiveSlots.length < selectedDuration) {
            setMessage({ type: 'error', text: `Not enough consecutive available slots for ${selectedDuration}hr session. Only ${consecutiveSlots.length} consecutive slot(s) available from this time.` });
            setTimeout(() => setMessage({ type: '', text: '' }), 4000);
            return;
        }

        // If clicking the same first slot, deselect
        if (selectedSlots.length > 0 && selectedSlots[0].id === slot.id) {
            setSelectedSlots([]);
            return;
        }

        setSelectedSlots(consecutiveSlots);
    };

    const isSlotSelected = (slotId) => selectedSlots.some(s => s.id === slotId);

    const handleBookSelected = () => {
        if (!user) return navigate('/login');
        if (user.role !== 'user') {
            return setMessage({ type: 'error', text: 'Only users can book slots.' });
        }
        if (selectedSlots.length === 0) return;

        // Use the first slot for payment modal, but book all
        setSelectedSlot(selectedSlots[0]);
        setShowPayment(true);
    };

    const handlePaymentConfirm = async (paymentData) => {
        setBookingInProgress(true);
        try {
            let lastBooking = null;
            const totalAmount = cafe.price_per_hour * selectedSlots.length;
            // Book all selected slots
            for (const slot of selectedSlots) {
                const res = await api.post('/bookings', {
                    slot_id: slot.id,
                    cafe_id: cafe.id,
                    amount: cafe.price_per_hour,
                    payment_ref: paymentData.payment_ref
                });
                lastBooking = res.data.booking;
            }
            const firstSlot = selectedSlots[0];
            const lastSlot = selectedSlots[selectedSlots.length - 1];
            setMessage({ type: 'success', text: `Booked ${firstSlot.system_name} (${firstSlot.start_time} - ${lastSlot.end_time}) for ${selectedSlots.length}hr!` });
            fetchData();
            // Show receipt with booking data
            if (lastBooking) {
                setReceiptData({
                    ...lastBooking,
                    method: paymentData.method,
                    start_time: firstSlot.start_time,
                    end_time: lastSlot.end_time,
                    amount: totalAmount,
                });
                setShowReceipt(true);
            }
        } catch (err) {
            setMessage({ type: 'error', text: err.response?.data?.error || 'Booking failed.' });
        }
        setShowPayment(false);
        setSelectedSlot(null);
        setSelectedSlots([]);
        setBookingInProgress(false);
        setTimeout(() => setMessage({ type: '', text: '' }), 4000);
    };

    const handlePaymentCancel = () => {
        setShowPayment(false);
        setSelectedSlot(null);
    };

    const handleJoin = async (tournamentId) => {
        if (!user) return navigate('/login');
        if (user.role !== 'user') {
            return setMessage({ type: 'error', text: 'Only users can join tournaments.' });
        }
        try {
            await api.post(`/tournaments/${tournamentId}/join`);
            setMessage({ type: 'success', text: 'Joined tournament successfully!' });
            fetchData();
        } catch (err) {
            setMessage({ type: 'error', text: err.response?.data?.error || 'Failed to join.' });
        }
        setTimeout(() => setMessage({ type: '', text: '' }), 4000);
    };

    // Clear selected slots when date or duration changes
    useEffect(() => {
        setSelectedSlots([]);
    }, [selectedDate, selectedDuration]);

    if (loading) return <div className="loading-center"><div className="spinner"></div></div>;
    if (!cafe) return null;

    const dates = [...new Set(slots.map(s => s.date))];
    const filteredSlots = slots.filter(s => s.date === selectedDate);
    const groupedSlots = {};
    filteredSlots.forEach(s => {
        if (!groupedSlots[s.system_name]) groupedSlots[s.system_name] = { type: s.system_type, slots: [] };
        groupedSlots[s.system_name].slots.push(s);
    });

    const totalPrice = selectedSlots.length * (cafe?.price_per_hour || 0);

    return (
        <div className="page-container">
            {message.text && (
                <div className={`alert ${message.type === 'success' ? 'alert-success' : 'alert-error'}`} style={{ position: 'fixed', top: '80px', right: '1.5rem', zIndex: 60, maxWidth: '400px', animation: 'fadeInUp 0.3s ease-out' }}>
                    {message.text}
                </div>
            )}

            {/* Café Header */}
            <div className="animate-fade-in-up" style={{
                background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.1), rgba(6, 182, 212, 0.08))',
                border: '1px solid var(--border)',
                borderRadius: '1.25rem',
                padding: '2rem',
                marginBottom: '2rem',
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
                    <div>
                        <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.5rem' }}>{cafe.name}</h1>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>📍 {cafe.location}</p>
                        {cafe.description && <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: '600px' }}>{cafe.description}</p>}
                    </div>
                    <div style={{
                        display: 'flex',
                        gap: '1.5rem',
                        alignItems: 'flex-start',
                    }}>
                        <div className="stat-card" style={{ minWidth: '100px' }}>
                            <div className="stat-value" style={{ fontSize: '1.5rem' }}>Rs.{cafe.price_per_hour}</div>
                            <div className="stat-label">per hour</div>
                        </div>
                        <div className="stat-card" style={{ minWidth: '100px' }}>
                            <div className="stat-value" style={{ fontSize: '1.5rem' }}>{systems.length}</div>
                            <div className="stat-label">systems</div>
                        </div>
                    </div>
                </div>

                {/* System badges */}
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '1rem' }}>
                    {systems.map(sys => (
                        <span key={sys.id} className={`badge ${sys.type === 'PC' ? 'badge-primary' : 'badge-accent'}`}>
                            {sys.type === 'PC' ? '🖥️' : '🎮'} {sys.name}
                        </span>
                    ))}
                </div>
            </div>

            {/* Tabs */}
            <div className="tabs">
                <button className={`tab ${activeTab === 'slots' ? 'active' : ''}`} onClick={() => setActiveTab('slots')}>
                    ⏰ Time Slots
                </button>
                <button className={`tab ${activeTab === 'tournaments' ? 'active' : ''}`} onClick={() => setActiveTab('tournaments')}>
                    🏆 Tournaments ({tournaments.length})
                </button>
            </div>

            {/* Slots Tab */}
            {activeTab === 'slots' && (
                <div className="animate-fade-in-up">

                    {/* Slot Legend + Duration Selector Row */}
                    <div className="ts-controls-row">
                        {/* Legend */}
                        <div className="slot-legend">
                            <div className="slot-legend-item">
                                <span className="slot-legend-dot available"></span>
                                <span>Available</span>
                            </div>
                            <div className="slot-legend-item">
                                <span className="slot-legend-dot booked"></span>
                                <span>Booked</span>
                            </div>
                            <div className="slot-legend-item">
                                <span className="slot-legend-dot selected"></span>
                                <span>Selected</span>
                            </div>
                        </div>

                        {/* Duration Selector */}
                        <div className="duration-selector">
                            <span className="duration-label">⏱ Duration:</span>
                            {[1, 2, 3].map(hr => (
                                <button
                                    key={hr}
                                    className={`duration-btn ${selectedDuration === hr ? 'active' : ''}`}
                                    onClick={() => setSelectedDuration(hr)}
                                >
                                    {hr}hr
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Date picker */}
                    {dates.length > 0 && (
                        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
                            {dates.map(d => (
                                <button
                                    key={d}
                                    onClick={() => setSelectedDate(d)}
                                    className={selectedDate === d ? 'btn btn-primary btn-sm' : 'btn btn-outline btn-sm'}
                                >
                                    📅 {new Date(d + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Time Slot Grid */}
                    {Object.keys(groupedSlots).length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                            <span style={{ fontSize: '2.5rem', display: 'block', marginBottom: '0.5rem' }}>📭</span>
                            No slots available for this date.
                        </div>
                    ) : (
                        <div className="timeslot-grid">
                            {Object.entries(groupedSlots).map(([sysName, data]) => (
                                <div key={sysName} className="timeslot-system-row">
                                    <div className="timeslot-system-header">
                                        <div className="timeslot-system-info">
                                            <span className="timeslot-system-icon">{data.type === 'PC' ? '🖥️' : '🎮'}</span>
                                            <span className="timeslot-system-name">{sysName}</span>
                                            <span className={`badge ${data.type === 'PC' ? 'badge-primary' : 'badge-accent'}`} style={{ fontSize: '0.6rem' }}>{data.type}</span>
                                        </div>
                                        <span className="timeslot-avail-count">
                                            {data.slots.filter(s => !s.is_booked).length} / {data.slots.length} available
                                        </span>
                                    </div>
                                    <div className="timeslot-cards-row">
                                        {data.slots.map(slot => {
                                            const selected = isSlotSelected(slot.id);
                                            const booked = !!slot.is_booked;
                                            return (
                                                <button
                                                    key={slot.id}
                                                    className={`timeslot-card ${booked ? 'booked' : ''} ${selected ? 'selected' : ''} ${!booked && !selected ? 'available' : ''}`}
                                                    onClick={() => handleSlotClick(slot, data.slots)}
                                                    disabled={booked}
                                                    title={booked ? 'This slot is already booked' : selected ? 'Click to deselect' : `Book ${slot.start_time} - ${slot.end_time}`}
                                                >
                                                    <span className="timeslot-time">{slot.start_time}</span>
                                                    <span className="timeslot-divider">—</span>
                                                    <span className="timeslot-time">{slot.end_time}</span>
                                                    <span className="timeslot-status">
                                                        {booked ? '🔒 Booked' : selected ? '✓ Selected' : '○ Open'}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Booking Summary Strip */}
                    {selectedSlots.length > 0 && (
                        <div className="booking-summary-strip animate-fade-in-up">
                            <div className="booking-summary-info">
                                <div className="booking-summary-detail">
                                    <span className="booking-summary-label">System</span>
                                    <span className="booking-summary-value">
                                        {selectedSlots[0].system_type === 'PC' ? '🖥️' : '🎮'} {selectedSlots[0].system_name}
                                    </span>
                                </div>
                                <div className="booking-summary-divider"></div>
                                <div className="booking-summary-detail">
                                    <span className="booking-summary-label">Time</span>
                                    <span className="booking-summary-value">
                                        🕐 {selectedSlots[0].start_time} — {selectedSlots[selectedSlots.length - 1].end_time}
                                    </span>
                                </div>
                                <div className="booking-summary-divider"></div>
                                <div className="booking-summary-detail">
                                    <span className="booking-summary-label">Duration</span>
                                    <span className="booking-summary-value">⏱ {selectedSlots.length}hr</span>
                                </div>
                                <div className="booking-summary-divider"></div>
                                <div className="booking-summary-detail">
                                    <span className="booking-summary-label">Total</span>
                                    <span className="booking-summary-value booking-summary-price">₹{totalPrice}</span>
                                </div>
                            </div>
                            <button
                                className="btn btn-primary booking-summary-btn"
                                onClick={handleBookSelected}
                                disabled={bookingInProgress}
                            >
                                🎮 Book Now — ₹{totalPrice}
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* Tournaments Tab */}
            {activeTab === 'tournaments' && (
                <div className="animate-fade-in-up">
                    {tournaments.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                            No tournaments scheduled yet.
                        </div>
                    ) : (
                        <div style={{ display: 'grid', gap: '1rem' }}>
                            {tournaments.map((t) => (
                                <div key={t.id} className="card" style={{ padding: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                                    <div>
                                        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.25rem' }}>🎮 {t.game_name}</h3>
                                        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                                            📅 {new Date(t.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} at {t.time}
                                        </p>
                                        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                                            <span className="badge badge-primary">👥 {t.current_players}/{t.max_players} players</span>
                                            {t.current_players >= t.max_players && <span className="badge badge-danger">Full</span>}
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => handleJoin(t.id)}
                                        disabled={t.current_players >= t.max_players}
                                        className="btn btn-accent btn-sm"
                                    >
                                        Join Tournament
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Payment Modal */}
            {showPayment && selectedSlot && (
                <PaymentModal
                    slot={{
                        ...selectedSlot,
                        end_time: selectedSlots[selectedSlots.length - 1]?.end_time || selectedSlot.end_time,
                    }}
                    cafe={{ ...cafe, price_per_hour: totalPrice }}
                    onConfirm={handlePaymentConfirm}
                    onCancel={handlePaymentCancel}
                />
            )}

            {/* Booking Receipt Modal */}
            {showReceipt && receiptData && (
                <BookingReceipt
                    booking={receiptData}
                    user={user}
                    onClose={() => { setShowReceipt(false); setReceiptData(null); }}
                />
            )}
        </div>
    );
}

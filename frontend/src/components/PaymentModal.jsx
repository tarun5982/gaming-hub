import { useState, useEffect } from 'react';

export default function PaymentModal({ slot, cafe, onConfirm, onCancel }) {
    const [method, setMethod] = useState('upi'); // upi | card
    const [status, setStatus] = useState('pending'); // pending | processing | success
    const [countdown, setCountdown] = useState(null);
    const [cardData, setCardData] = useState({ number: '', expiry: '', cvc: '' });

    const amount = cafe.price_per_hour;
    const upiString = `upi://pay?pa=gamecafe@ybl&pn=${encodeURIComponent(cafe.name)}&am=${amount}&cu=INR&tn=${encodeURIComponent(`Booking ${slot.system_name} ${slot.start_time}-${slot.end_time}`)}`;

    const handlePayClick = (e) => {
        e.preventDefault();
        setStatus('processing');
        setCountdown(3);
    };

    useEffect(() => {
        if (status !== 'processing' || countdown === null) return;

        if (countdown <= 0) {
            setStatus('success');
            const paymentRef = `TXN_${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
            setTimeout(() => onConfirm({ amount, payment_ref: paymentRef, method }), 1200);
            return;
        }

        const timer = setTimeout(() => setCountdown(prev => prev - 1), 1000);
        return () => clearTimeout(timer);
    }, [status, countdown, onConfirm, amount, method]);

    const handleCardChange = (e) => {
        const { name, value } = e.target;
        setCardData(prev => ({ ...prev, [name]: value }));
    };

    return (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && status === 'pending' && onCancel()}>
            <div className="modal payment-modal animate-scale-in">
                {/* Header */}
                <div className="payment-modal-header">
                    <div className="payment-icon">
                        {status === 'success' ? '✅' : '💳'}
                    </div>
                    <h2 style={{ margin: 0 }}>
                        {status === 'success' ? 'Payment Successful!' : status === 'processing' ? 'Verifying Payment...' : 'Complete Payment'}
                    </h2>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: 0 }}>
                        {status === 'success'
                            ? 'Your slot has been booked!'
                            : status === 'processing'
                                ? 'Please wait while we confirm...'
                                : 'Choose a payment method and complete the transaction'}
                    </p>
                </div>

                {/* Booking Details */}
                <div className="payment-details-card">
                    <div className="payment-detail-row">
                        <span className="payment-detail-label">Café</span>
                        <span className="payment-detail-value">{cafe.name}</span>
                    </div>
                    <div className="payment-detail-row">
                        <span className="payment-detail-label">System</span>
                        <span className="payment-detail-value">
                            {slot.system_type === 'PC' ? '🖥️' : '🎮'} {slot.system_name}
                        </span>
                    </div>
                    <div className="payment-detail-row">
                        <span className="payment-detail-label">Time</span>
                        <span className="payment-detail-value">{slot.start_time} — {slot.end_time}</span>
                    </div>
                    <div className="payment-detail-row payment-total">
                        <span className="payment-detail-label">Total Amount</span>
                        <span className="payment-detail-value payment-amount">₹{amount}</span>
                    </div>
                </div>

                {/* Method Selection */}
                {status === 'pending' && (
                    <div className="payment-methods">
                        <button
                            className={`method-btn ${method === 'upi' ? 'active' : ''}`}
                            onClick={() => setMethod('upi')}
                        >
                            <span className="method-icon">📱</span>
                            UPI QR
                        </button>
                        <button
                            className={`method-btn ${method === 'card' ? 'active' : ''}`}
                            onClick={() => setMethod('card')}
                        >
                            <span className="method-icon">💳</span>
                            Card
                        </button>
                    </div>
                )}

                {/* Payment Content */}
                {status !== 'success' && (
                    <div className="payment-content">
                        {method === 'upi' ? (
                            <div className={`qr-container ${status === 'processing' ? 'qr-scanning' : ''}`}>
                                <div className="qr-glow-ring">
                                    <div className="qr-code-wrapper">
                                        <img
                                            src="/payment_qr.png"
                                            alt="Google Pay QR Code"
                                            style={{ width: 160, height: 160, borderRadius: '8px' }}
                                        />
                                    </div>
                                </div>
                                <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '0.75rem', textAlign: 'center' }}>
                                    Scan with any UPI app to pay
                                </p>
                            </div>
                        ) : (
                            <form className="card-form" onSubmit={handlePayClick}>
                                <div className="form-group">
                                    <label>Card Number</label>
                                    <input
                                        type="text"
                                        name="number"
                                        placeholder="0000 0000 0000 0000"
                                        value={cardData.number}
                                        onChange={handleCardChange}
                                        required
                                        disabled={status !== 'pending'}
                                    />
                                </div>
                                <div style={{ display: 'flex', gap: '1rem' }}>
                                    <div className="form-group" style={{ flex: 1 }}>
                                        <label>Expiry</label>
                                        <input
                                            type="text"
                                            name="expiry"
                                            placeholder="MM/YY"
                                            value={cardData.expiry}
                                            onChange={handleCardChange}
                                            required
                                            disabled={status !== 'pending'}
                                        />
                                    </div>
                                    <div className="form-group" style={{ flex: 1 }}>
                                        <label>CVC</label>
                                        <input
                                            type="password"
                                            name="cvc"
                                            placeholder="***"
                                            value={cardData.cvc}
                                            onChange={handleCardChange}
                                            required
                                            disabled={status !== 'pending'}
                                        />
                                    </div>
                                </div>
                            </form>
                        )}

                        {status === 'processing' && (
                            <div className="payment-processing-indicator">
                                <div className="spinner" style={{ width: '20px', height: '20px', borderWidth: '2px' }}></div>
                                <span>Verifying in {countdown}s...</span>
                            </div>
                        )}
                    </div>
                )}

                {/* Success Animation */}
                {status === 'success' && (
                    <div className="payment-success-anim">
                        <div className="success-checkmark">
                            <svg viewBox="0 0 52 52" width="72" height="72">
                                <circle className="success-circle" cx="26" cy="26" r="24" fill="none" stroke="#22c55e" strokeWidth="3" />
                                <path className="success-check" fill="none" stroke="#22c55e" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" d="M14 27l8 8 16-16" />
                            </svg>
                        </div>
                        <p style={{ color: '#4ade80', fontWeight: 600, fontSize: '1rem', marginTop: '1rem' }}>
                            ₹{amount} paid successfully
                        </p>
                    </div>
                )}

                {/* Actions */}
                {status === 'pending' && (
                    <div className="payment-actions">
                        <button className="btn btn-outline" onClick={onCancel} style={{ flex: 1 }}>
                            Cancel
                        </button>
                        <button
                            className="btn btn-primary payment-pay-btn"
                            onClick={method === 'upi' ? handlePayClick : undefined}
                            form={method === 'card' ? 'card-form' : undefined}
                            type={method === 'card' ? 'submit' : 'button'}
                            style={{ flex: 2 }}
                        >
                            {method === 'upi' ? `💳 Pay ₹${amount} & Book` : `🔒 Secure Pay ₹${amount}`}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}

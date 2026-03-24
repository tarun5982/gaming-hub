import { useRef } from 'react';

export default function BookingReceipt({ booking, user, onClose }) {
    const receiptRef = useRef(null);

    const handlePrint = () => {
        const content = receiptRef.current;
        const printWindow = window.open('', '_blank', 'width=420,height=700');
        printWindow.document.write(`
            <html>
            <head>
                <title>Booking Receipt - #${booking.id}</title>
                <style>
                    * { margin: 0; padding: 0; box-sizing: border-box; }
                    body {
                        font-family: 'Courier New', monospace;
                        background: #fff;
                        color: #1a1a2e;
                        padding: 24px;
                        max-width: 380px;
                        margin: 0 auto;
                    }
                    .receipt-brand { text-align: center; margin-bottom: 16px; }
                    .receipt-brand h2 { font-size: 18px; font-weight: 800; letter-spacing: 1px; }
                    .receipt-brand p { font-size: 11px; color: #666; margin-top: 4px; }
                    .divider { border: none; border-top: 1.5px dashed #ccc; margin: 14px 0; }
                    .row { display: flex; justify-content: space-between; padding: 5px 0; font-size: 13px; }
                    .row .label { color: #666; }
                    .row .value { font-weight: 600; text-align: right; max-width: 55%; }
                    .total-row { font-size: 16px; font-weight: 800; border-top: 2px solid #1a1a2e; border-bottom: 2px solid #1a1a2e; padding: 10px 0; margin: 8px 0; }
                    .status { text-align: center; margin: 14px 0; }
                    .status span { background: #d4edda; color: #155724; padding: 4px 16px; border-radius: 12px; font-size: 12px; font-weight: 700; }
                    .footer { text-align: center; font-size: 10px; color: #999; margin-top: 20px; line-height: 1.6; }
                    @media print { body { padding: 12px; } }
                </style>
            </head>
            <body>${content.innerHTML}</body>
            </html>
        `);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => { printWindow.print(); }, 300);
    };

    const formattedDate = booking.date
        ? new Date(booking.date + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
        : 'N/A';

    const bookingTime = booking.created_at
        ? new Date(booking.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
        : new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

    return (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className="modal receipt-modal animate-scale-in">
                {/* Printable Content */}
                <div ref={receiptRef} className="receipt-printable">
                    {/* Brand Header */}
                    <div className="receipt-brand">
                        <div className="receipt-logo">🎮</div>
                        <h2>NT GAMING HUB</h2>
                        <p className="receipt-subtitle">Booking Confirmation Receipt</p>
                    </div>

                    <div className="receipt-divider"></div>

                    {/* Booking Status */}
                    <div className="receipt-status">
                        <span className="receipt-status-badge">✅ CONFIRMED</span>
                    </div>

                    <div className="receipt-divider"></div>

                    {/* Booking Info */}
                    <div className="receipt-section">
                        <div className="receipt-section-title">Booking Details</div>
                        <div className="receipt-row">
                            <span className="receipt-label">Booking ID</span>
                            <span className="receipt-value">#{booking.id}</span>
                        </div>
                        <div className="receipt-row">
                            <span className="receipt-label">Café</span>
                            <span className="receipt-value">{booking.cafe_name}</span>
                        </div>
                        <div className="receipt-row">
                            <span className="receipt-label">System</span>
                            <span className="receipt-value">
                                {booking.system_type === 'PC' ? '🖥️' : '🎮'} {booking.system_name}
                            </span>
                        </div>
                        <div className="receipt-row">
                            <span className="receipt-label">Date</span>
                            <span className="receipt-value">{formattedDate}</span>
                        </div>
                        <div className="receipt-row">
                            <span className="receipt-label">Time Slot</span>
                            <span className="receipt-value">{booking.start_time} — {booking.end_time}</span>
                        </div>
                    </div>

                    <div className="receipt-divider"></div>

                    {/* Customer Info */}
                    <div className="receipt-section">
                        <div className="receipt-section-title">Customer</div>
                        <div className="receipt-row">
                            <span className="receipt-label">Name</span>
                            <span className="receipt-value">{user?.name || 'Guest'}</span>
                        </div>
                        <div className="receipt-row">
                            <span className="receipt-label">Email</span>
                            <span className="receipt-value">{user?.email || 'N/A'}</span>
                        </div>
                    </div>

                    <div className="receipt-divider"></div>

                    {/* Payment Info */}
                    <div className="receipt-section">
                        <div className="receipt-section-title">Payment Summary</div>
                        <div className="receipt-row">
                            <span className="receipt-label">Method</span>
                            <span className="receipt-value" style={{ textTransform: 'uppercase' }}>
                                {booking.method || 'UPI'}
                            </span>
                        </div>
                        <div className="receipt-row">
                            <span className="receipt-label">Txn Ref</span>
                            <span className="receipt-value receipt-mono">{booking.payment_ref || 'N/A'}</span>
                        </div>
                        <div className="receipt-row">
                            <span className="receipt-label">Paid At</span>
                            <span className="receipt-value">{bookingTime}</span>
                        </div>

                        <div className="receipt-total-row">
                            <span>TOTAL PAID</span>
                            <span>₹{booking.amount || 0}</span>
                        </div>
                    </div>

                    <div className="receipt-divider"></div>

                    {/* Footer */}
                    <div className="receipt-footer">
                        <p>Thank you for choosing NT Gaming Hub!</p>
                        <p>Please arrive 5 mins before your slot time.</p>
                        <p style={{ marginTop: '8px', opacity: 0.6 }}>This is a computer-generated receipt.</p>
                    </div>
                </div>

                {/* Action Buttons (not printed) */}
                <div className="receipt-actions">
                    <button className="btn btn-outline" onClick={onClose} style={{ flex: 1 }}>
                        Close
                    </button>
                    <button className="btn btn-primary" onClick={handlePrint} style={{ flex: 2 }}>
                        🖨️ Download / Print Receipt
                    </button>
                </div>
            </div>
        </div>
    );
}

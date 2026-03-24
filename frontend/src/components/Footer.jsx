export default function Footer() {
    return (
        <footer className="glass" style={{
            padding: '1.5rem',
            textAlign: 'center',
            borderTop: '1px solid rgba(139, 92, 246, 0.15)',
        }}>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '1.5rem', marginBottom: '0.75rem' }}>
                {['🎮', '🖥️', '🏆', '🕹️', '⚔️'].map((icon, i) => (
                    <span key={i} style={{
                        fontSize: '1.2rem',
                        opacity: 0.4,
                        transition: 'all 0.3s',
                        cursor: 'default',
                    }}
                        onMouseEnter={(e) => { e.target.style.opacity = '1'; e.target.style.transform = 'scale(1.3)'; }}
                        onMouseLeave={(e) => { e.target.style.opacity = '0.4'; e.target.style.transform = 'scale(1)'; }}
                    >{icon}</span>
                ))}
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                © 2026 <span className="gaming-font" style={{
                    background: 'linear-gradient(135deg, var(--primary-light), var(--accent))',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    fontWeight: 700,
                    fontSize: '0.8rem',
                }}>NT GAMING HUB</span> — Discover. Play. Compete.
            </p>
        </footer>
    );
}

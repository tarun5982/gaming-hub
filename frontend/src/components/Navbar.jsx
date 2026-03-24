import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <nav className="glass" style={{
            borderBottom: '1px solid rgba(139, 92, 246, 0.15)',
            position: 'sticky',
            top: 0,
            zIndex: 50,
        }}>
            <div style={{
                maxWidth: '1280px',
                margin: '0 auto',
                padding: '0 1.5rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                height: '68px',
            }}>
                {/* Logo */}
                <Link to="/home" style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.6rem',
                    textDecoration: 'none',
                }}>
                    <span style={{
                        fontSize: '1.6rem',
                        filter: 'drop-shadow(0 0 8px rgba(139,92,246,0.5))',
                        animation: 'float 3s ease-in-out infinite',
                    }}>🎮</span>
                    <span className="gaming-font" style={{
                        fontSize: '1.1rem',
                        fontWeight: 800,
                        background: 'linear-gradient(135deg, var(--primary-light), var(--accent))',
                        backgroundSize: '200% 200%',
                        animation: 'gradientShift 3s ease-in-out infinite',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        letterSpacing: '0.02em',
                    }}>NT GAMING HUB</span>
                </Link>

                {/* Nav Links */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <Link to="/home" className="hover-glow" style={{
                        fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500,
                        padding: '0.4rem 0.75rem', borderRadius: '0.5rem',
                        transition: 'all 0.3s',
                    }}>
                        🏠 Home
                    </Link>

                    {user && (
                        <>
                            {user.role === 'user' && (
                                <Link to="/dashboard" className="hover-glow" style={{
                                    fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500,
                                    padding: '0.4rem 0.75rem', borderRadius: '0.5rem',
                                }}>
                                    📊 Dashboard
                                </Link>
                            )}
                            {user.role === 'owner' && (
                                <Link to="/owner" className="hover-glow" style={{
                                    fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500,
                                    padding: '0.4rem 0.75rem', borderRadius: '0.5rem',
                                }}>
                                    🏪 Owner Panel
                                </Link>
                            )}
                            {user.role === 'admin' && (
                                <Link to="/admin" className="hover-glow" style={{
                                    fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500,
                                    padding: '0.4rem 0.75rem', borderRadius: '0.5rem',
                                }}>
                                    ⚙️ Admin Panel
                                </Link>
                            )}
                            <div style={{
                                display: 'flex', alignItems: 'center', gap: '0.75rem',
                                paddingLeft: '0.75rem',
                                borderLeft: '1px solid var(--border)',
                                marginLeft: '0.25rem',
                            }}>
                                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <span style={{
                                        width: '28px', height: '28px', borderRadius: '50%',
                                        background: 'linear-gradient(135deg, var(--primary), var(--accent))',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        fontSize: '0.7rem', fontWeight: 700, color: 'white',
                                    }}>
                                        {user.name?.charAt(0)?.toUpperCase()}
                                    </span>
                                    {user.name}
                                    <span className="badge badge-primary" style={{ fontSize: '0.6rem' }}>
                                        {user.role}
                                    </span>
                                </span>
                                <button onClick={handleLogout} className="btn btn-outline btn-sm" style={{ fontSize: '0.75rem' }}>
                                    🚪 Logout
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </nav>
    );
}

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

const GAMING_IMAGES = [
    'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1593305841991-05c297ba4575?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1612287230202-1ff1d85d1bdf?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1598550476439-6847785fcea6?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1625805866449-3589fe3f71a3?w=600&h=400&fit=crop',
];

const PC_IMAGES = [
    'https://images.unsplash.com/photo-1593305841991-05c297ba4575?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1612287230202-1ff1d85d1bdf?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?w=600&h=400&fit=crop',
];

const CONSOLE_IMAGES = [
    'https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1598550476439-6847785fcea6?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1625805866449-3589fe3f71a3?w=600&h=400&fit=crop',
];

function getCafeImage(cafeId) {
    return GAMING_IMAGES[cafeId % GAMING_IMAGES.length];
}

export default function Home() {
    const [cafes, setCafes] = useState([]);
    const [filtered, setFiltered] = useState([]);
    const [search, setSearch] = useState('');
    const [locationFilter, setLocationFilter] = useState('');
    const [loading, setLoading] = useState(true);
    const [hoveredCard, setHoveredCard] = useState(null);

    useEffect(() => {
        api.get('/cafes').then((res) => {
            setCafes(res.data.cafes);
            setFiltered(res.data.cafes);
        }).catch(() => { }).finally(() => setLoading(false));
    }, []);

    useEffect(() => {
        let result = cafes;
        if (search) {
            result = result.filter(c => c.name.toLowerCase().includes(search.toLowerCase()));
        }
        if (locationFilter) {
            result = result.filter(c => c.location.toLowerCase().includes(locationFilter.toLowerCase()));
        }
        setFiltered(result);
    }, [search, locationFilter, cafes]);

    // Extract unique areas from locations
    const areas = [...new Set(cafes.map(c => {
        const parts = c.location.split(',').map(s => s.trim());
        return parts.length > 1 ? parts[parts.length - 1] : parts[0];
    }))].sort();

    if (loading) {
        return <div className="loading-center"><div className="spinner"></div></div>;
    }

    return (
        <div>
            {/* Hero Section with animated background */}
            <div style={{
                position: 'relative',
                overflow: 'hidden',
                padding: '5rem 1.5rem 4rem',
                textAlign: 'center',
            }}>
                {/* Animated gradient orbs */}
                <div style={{
                    position: 'absolute', top: '-50%', left: '-20%',
                    width: '600px', height: '600px',
                    borderRadius: '50%',
                    background: 'radial-gradient(circle, rgba(139,92,246,0.15) 0%, transparent 60%)',
                    animation: 'float 8s ease-in-out infinite',
                    pointerEvents: 'none',
                }} />
                <div style={{
                    position: 'absolute', bottom: '-30%', right: '-10%',
                    width: '500px', height: '500px',
                    borderRadius: '50%',
                    background: 'radial-gradient(circle, rgba(6,182,212,0.12) 0%, transparent 60%)',
                    animation: 'float 6s ease-in-out infinite reverse',
                    pointerEvents: 'none',
                }} />

                {/* Hero gaming icons floating */}
                <div className="animate-float" style={{
                    fontSize: '4rem', marginBottom: '1.5rem',
                    filter: 'drop-shadow(0 0 20px rgba(139,92,246,0.4))',
                }}>
                    🎮
                </div>

                <h1 className="gaming-font" style={{
                    fontSize: 'clamp(2rem, 5vw, 3.5rem)',
                    fontWeight: 900,
                    lineHeight: 1.1,
                    marginBottom: '1rem',
                    background: 'linear-gradient(135deg, #fff 20%, var(--primary-light) 50%, var(--accent) 80%)',
                    backgroundSize: '200% 200%',
                    animation: 'gradientShift 4s ease-in-out infinite',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    position: 'relative',
                }}>
                    DISCOVER GAMING CAFÉS
                </h1>

                <p style={{
                    color: 'var(--text-secondary)',
                    fontSize: '1.15rem',
                    maxWidth: '600px',
                    margin: '0 auto 1rem',
                    lineHeight: 1.6,
                }}>
                    Book premium gaming sessions, compete in tournaments, and level up your experience across Mumbai.
                </p>

                {/* Scrolling game icons */}
                <div style={{
                    display: 'flex', justifyContent: 'center', gap: '2rem',
                    marginBottom: '2.5rem', fontSize: '1.5rem', opacity: 0.5,
                }}>
                    {['🖥️', '🎯', '🏆', '🕹️', '⚔️', '🎮', '🔥'].map((icon, i) => (
                        <span key={i} className="animate-float" style={{
                            animationDelay: `${i * 0.3}s`,
                            animationDuration: `${2 + i * 0.5}s`,
                        }}>{icon}</span>
                    ))}
                </div>

                {/* Search & Filter bar */}
                <div className="glass" style={{
                    display: 'flex',
                    gap: '0.75rem',
                    maxWidth: '700px',
                    margin: '0 auto',
                    padding: '0.75rem',
                    borderRadius: '1rem',
                    flexWrap: 'wrap',
                    justifyContent: 'center',
                }}>
                    <input
                        type="text"
                        className="input-field"
                        placeholder="🔍 Search gaming cafés..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        style={{ flex: '1 1 300px', background: 'rgba(26,26,53,0.6)' }}
                    />
                    <select
                        className="input-field"
                        value={locationFilter}
                        onChange={(e) => setLocationFilter(e.target.value)}
                        style={{ flex: '0 1 220px', background: 'rgba(26,26,53,0.6)' }}
                    >
                        <option value="">📍 All Areas</option>
                        {areas.map(area => (
                            <option key={area} value={area}>{area}</option>
                        ))}
                    </select>
                </div>

                {/* Stats row */}
                <div style={{
                    display: 'flex', justifyContent: 'center', gap: '3rem',
                    marginTop: '2.5rem', flexWrap: 'wrap',
                }}>
                    {[
                        { value: cafes.length, label: 'Gaming Cafés', icon: '🏪' },
                        { value: cafes.reduce((sum, c) => sum + (c.system_count || 0), 0), label: 'Gaming Systems', icon: '🖥️' },
                        { value: cafes.reduce((sum, c) => sum + (c.available_slots || 0), 0), label: 'Available Slots', icon: '⏰' },
                    ].map((stat, i) => (
                        <div key={i} className="animate-fade-in-up" style={{
                            animationDelay: `${0.3 + i * 0.15}s`,
                            textAlign: 'center',
                        }}>
                            <div style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>{stat.icon}</div>
                            <div className="gaming-font" style={{
                                fontSize: '1.75rem', fontWeight: 800,
                                background: 'linear-gradient(135deg, var(--primary-light), var(--accent))',
                                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                            }}>{stat.value}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>
                                {stat.label}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Café Grid */}
            <div className="page-container">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <h2 style={{ fontSize: '1.3rem', fontWeight: 700 }}>
                        {locationFilter ? `📍 ${locationFilter}` : '🔥 All Cafés'}
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontWeight: 400, marginLeft: '0.5rem' }}>
                            ({filtered.length} found)
                        </span>
                    </h2>
                </div>

                {filtered.length === 0 ? (
                    <div className="glass animate-fade-in-up" style={{ textAlign: 'center', padding: '4rem', borderRadius: '1.25rem' }}>
                        <span style={{ fontSize: '4rem', display: 'block', marginBottom: '1rem' }}>🕹️</span>
                        <p style={{ fontSize: '1.1rem', color: 'var(--text-muted)' }}>No cafés found. Try adjusting your search.</p>
                    </div>
                ) : (
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
                        gap: '1.5rem',
                    }}>
                        {filtered.map((cafe, i) => (
                            <div
                                key={cafe.id}
                                className="card card-3d animate-fade-in-up"
                                style={{
                                    animationDelay: `${i * 0.08}s`,
                                    cursor: 'pointer',
                                }}
                                onMouseEnter={() => setHoveredCard(cafe.id)}
                                onMouseLeave={() => setHoveredCard(null)}
                            >
                                {/* Card Image */}
                                <div className="card-image-wrapper">
                                    <img
                                        src={getCafeImage(cafe.id)}
                                        alt={cafe.name}
                                        loading="lazy"
                                    />
                                    <div className="card-image-overlay" />
                                    <div className="card-image-badge">
                                        <span className="badge badge-success" style={{
                                            backdropFilter: 'blur(8px)',
                                            background: 'rgba(34, 197, 94, 0.2)',
                                        }}>
                                            ● Open
                                        </span>
                                    </div>
                                    <div className="card-image-type">
                                        <span className="badge badge-primary" style={{ fontSize: '0.65rem', backdropFilter: 'blur(8px)' }}>
                                            🖥️ PC
                                        </span>
                                        <span className="badge badge-accent" style={{ fontSize: '0.65rem', backdropFilter: 'blur(8px)' }}>
                                            🎮 Console
                                        </span>
                                    </div>
                                </div>

                                {/* Card Body */}
                                <div style={{ padding: '1.25rem' }}>
                                    <h3 style={{
                                        fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.4rem',
                                        transition: 'color 0.3s',
                                        color: hoveredCard === cafe.id ? 'var(--primary-light)' : 'var(--text-primary)',
                                    }}>
                                        {cafe.name}
                                    </h3>
                                    <p style={{
                                        color: 'var(--text-muted)', fontSize: '0.82rem',
                                        marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.35rem',
                                    }}>
                                        📍 {cafe.location}
                                    </p>

                                    {/* Stats bar */}
                                    <div style={{
                                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                        marginBottom: '1rem', padding: '0.75rem',
                                        background: 'rgba(26,26,53,0.6)',
                                        borderRadius: '0.75rem',
                                        border: '1px solid rgba(139,92,246,0.08)',
                                    }}>
                                        <div style={{ textAlign: 'center' }}>
                                            <div className="gaming-font" style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--primary-light)' }}>
                                                ₹{cafe.price_per_hour}
                                            </div>
                                            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>per hour</div>
                                        </div>
                                        <div style={{ width: '1px', height: '28px', background: 'var(--border)' }} />
                                        <div style={{ textAlign: 'center' }}>
                                            <div className="gaming-font" style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--accent-light)' }}>
                                                {cafe.system_count}
                                            </div>
                                            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>systems</div>
                                        </div>
                                        <div style={{ width: '1px', height: '28px', background: 'var(--border)' }} />
                                        <div style={{ textAlign: 'center' }}>
                                            <div className="gaming-font" style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--neon-green)' }}>
                                                {cafe.available_slots}
                                            </div>
                                            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>slots</div>
                                        </div>
                                    </div>

                                    <Link
                                        to={`/cafe/${cafe.id}`}
                                        className="btn btn-primary"
                                        style={{ width: '100%', textDecoration: 'none' }}
                                    >
                                        ⚡ View Details
                                    </Link>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

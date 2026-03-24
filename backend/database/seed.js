const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

// Delete existing database file to ensure fresh IDs
const dbPath = path.join(__dirname, 'game_cafe.db');

// Try to delete existing DB; if locked, drop tables instead
let db;
try {
    if (fs.existsSync(dbPath)) {
        fs.unlinkSync(dbPath);
        console.log('🗑️  Old database removed.');
    }
} catch {
    console.log('⚠️  Database file in use, will drop and recreate tables...');
}

// Open/create the database
db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = OFF');

// Drop all tables
db.exec(`
    DROP TABLE IF EXISTS tournament_registrations;
    DROP TABLE IF EXISTS tournaments;
    DROP TABLE IF EXISTS bookings;
    DROP TABLE IF EXISTS slots;
    DROP TABLE IF EXISTS systems;
    DROP TABLE IF EXISTS cafes;
    DROP TABLE IF EXISTS users;
`);

// Recreate all tables
db.exec(`
    CREATE TABLE users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('user', 'owner', 'admin')),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE cafes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        owner_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        location TEXT NOT NULL,
        price_per_hour REAL NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE systems (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        cafe_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        type TEXT NOT NULL CHECK(type IN ('PC', 'Console')),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (cafe_id) REFERENCES cafes(id) ON DELETE CASCADE
    );

    CREATE TABLE slots (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        system_id INTEGER NOT NULL,
        cafe_id INTEGER NOT NULL,
        date TEXT NOT NULL,
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL,
        is_booked INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (system_id) REFERENCES systems(id) ON DELETE CASCADE,
        FOREIGN KEY (cafe_id) REFERENCES cafes(id) ON DELETE CASCADE
    );

    CREATE TABLE bookings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        slot_id INTEGER NOT NULL,
        cafe_id INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'confirmed' CHECK(status IN ('confirmed', 'cancelled')),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (slot_id) REFERENCES slots(id) ON DELETE CASCADE,
        FOREIGN KEY (cafe_id) REFERENCES cafes(id) ON DELETE CASCADE
    );

    CREATE TABLE tournaments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        cafe_id INTEGER NOT NULL,
        game_name TEXT NOT NULL,
        date TEXT NOT NULL,
        time TEXT NOT NULL,
        max_players INTEGER NOT NULL,
        current_players INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (cafe_id) REFERENCES cafes(id) ON DELETE CASCADE
    );

    CREATE TABLE tournament_registrations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        tournament_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        UNIQUE(tournament_id, user_id)
    );
`);

db.pragma('foreign_keys = ON');

// --- Seed Data ---
console.log('🌱 Seeding database...');

const hash = (pw) => bcrypt.hashSync(pw, 10);

// Users (IDs: 1=admin, 2=Nisha owner, 3=Priya owner, 4=Amit user, 5=Neha user, 6=Vikram owner, 7=Rohan owner)
const insertUser = db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)');
insertUser.run('Tarun', 'tarun@gmail.com', hash('admin'), 'admin');
insertUser.run('Nisha', 'nisha@gmail.com', hash('owner@123'), 'owner');
insertUser.run('Priya Sharma', 'priya@ntgaminghub.com', hash('owner123'), 'owner');
insertUser.run('Amit Singh', 'amit@user.com', hash('user123'), 'user');
insertUser.run('Neha Patel', 'neha@user.com', hash('user123'), 'user');
insertUser.run('Vikram Mehta', 'vikram@ntgaminghub.com', hash('owner123'), 'owner');
insertUser.run('Rohan Desai', 'rohan@ntgaminghub.com', hash('owner123'), 'owner');

// --- All Mumbai Cafes (24 cafes across 10 areas) ---
const cafesData = [
    // ====== Kandivali East ======
    {
        owner: 2, name: 'NT Gaming Hub - Thakur Village', desc: 'High-end gaming arena in the heart of Kandivali East with RTX rigs and PS5 setups. AC lounge with snack bar.', location: 'Mumbai, Thakur Village, Kandivali East', price: 10, systems: [
            { name: 'RTX 4080 Super #1', type: 'PC' }, { name: 'RTX 4080 Super #2', type: 'PC' }, { name: 'RTX 4080 Super #3', type: 'PC' },
            { name: 'PS5 Station #1', type: 'Console' }, { name: 'PS5 Station #2', type: 'Console' },
        ]
    },
    // ====== Andheri West ======
    {
        owner: 2, name: 'Next Level Gaming Cafe', desc: 'Premium competitive gaming cafe in Andheri West with 240Hz monitors, streaming pods, and tournament-ready setups.', location: 'Mumbai, Andheri West', price: 10, systems: [
            { name: 'RTX 4090 240Hz #1', type: 'PC' }, { name: 'RTX 4090 240Hz #2', type: 'PC' }, { name: 'RTX 4090 240Hz #3', type: 'PC' },
            { name: 'Streaming Pod #1', type: 'PC' }, { name: 'PS5 Pro #1', type: 'Console' },
        ]
    },
    // ====== Bandra ======
    {
        owner: 3, name: 'Vengeance Gaming Lounge', desc: 'Elite gaming lounge in Bandra with RGB-lit battle stations, VR experiences, and a dedicated console zone.', location: 'Mumbai, Bandra West', price: 10, systems: [
            { name: 'RTX 4090 Ti #1', type: 'PC' }, { name: 'RTX 4090 Ti #2', type: 'PC' }, { name: 'RTX 4090 Ti #3', type: 'PC' },
            { name: 'VR Station #1', type: 'PC' }, { name: 'PS5 Pro #1', type: 'Console' }, { name: 'PS5 Pro #2', type: 'Console' },
        ]
    },

    // ====== Churchgate (3 cafes) ======
    {
        owner: 6, name: 'Phantom Esports Arena', desc: 'South Mumbai\'s premier esports venue with broadcast-grade setups, soundproof booths, and competitive-tier rigs.', location: 'Mumbai, Churchgate', price: 10, systems: [
            { name: 'RTX 4090 Pro #1', type: 'PC' }, { name: 'RTX 4090 Pro #2', type: 'PC' }, { name: 'RTX 4090 Pro #3', type: 'PC' },
            { name: 'PS5 Pro #1', type: 'Console' }, { name: 'PS5 Pro #2', type: 'Console' },
        ]
    },
    {
        owner: 6, name: 'Riot Station', desc: 'Neon-soaked gaming den near Churchgate station. Fast PCs, faster internet, and an epic vibe.', location: 'Mumbai, Churchgate', price: 10, systems: [
            { name: 'RTX 4080 #1', type: 'PC' }, { name: 'RTX 4080 #2', type: 'PC' },
            { name: 'Xbox Series X #1', type: 'Console' }, { name: 'PS5 #1', type: 'Console' },
        ]
    },
    {
        owner: 6, name: 'Nexus Gaming Lounge', desc: 'Cozy yet powerful — a boutique gaming lounge with curated experiences and late-night sessions.', location: 'Mumbai, Churchgate', price: 10, systems: [
            { name: 'RTX 4070 Ti #1', type: 'PC' }, { name: 'RTX 4070 Ti #2', type: 'PC' }, { name: 'RTX 4070 Ti #3', type: 'PC' },
            { name: 'PS5 #1', type: 'Console' },
        ]
    },

    // ====== Lower Parel (3 cafes) ======
    {
        owner: 7, name: 'Havoc Gaming Hub', desc: 'Industrial-chic gaming hub in the heart of Lower Parel with tournament-grade PCs and a rooftop lounge.', location: 'Mumbai, Lower Parel', price: 10, systems: [
            { name: 'RTX 4090 #1', type: 'PC' }, { name: 'RTX 4090 #2', type: 'PC' }, { name: 'RTX 4090 #3', type: 'PC' },
            { name: 'PS5 Pro #1', type: 'Console' }, { name: 'Xbox Series X #1', type: 'Console' },
        ]
    },
    {
        owner: 7, name: 'Blitz Esports Cafe', desc: 'Fast-paced gaming cafe designed for competitive players. 240Hz screens, low-latency setups, and energy drinks on tap.', location: 'Mumbai, Lower Parel', price: 10, systems: [
            { name: 'RTX 4080 Super #1', type: 'PC' }, { name: 'RTX 4080 Super #2', type: 'PC' },
            { name: 'Streaming Rig #1', type: 'PC' }, { name: 'PS5 #1', type: 'Console' },
        ]
    },
    {
        owner: 7, name: 'Overdrive Arena', desc: 'Adrenaline-pumping gaming arena with VR zones, racing simulators, and a cafe bar.', location: 'Mumbai, Lower Parel', price: 10, systems: [
            { name: 'RTX 4090 Ti #1', type: 'PC' }, { name: 'RTX 4090 Ti #2', type: 'PC' },
            { name: 'VR Pod #1', type: 'PC' }, { name: 'Racing Sim #1', type: 'PC' }, { name: 'PS5 Pro #1', type: 'Console' },
        ]
    },

    // ====== Dadar (3 cafes) ======
    {
        owner: 3, name: 'Vortex Gaming Zone', desc: 'The ultimate gaming vortex in Dadar — immersive setups, RGB everything, and a community of hardcore gamers.', location: 'Mumbai, Dadar West', price: 10, systems: [
            { name: 'RTX 4080 #1', type: 'PC' }, { name: 'RTX 4080 #2', type: 'PC' }, { name: 'RTX 4080 #3', type: 'PC' },
            { name: 'PS5 #1', type: 'Console' }, { name: 'PS5 #2', type: 'Console' },
        ]
    },
    {
        owner: 3, name: 'Savage Den', desc: 'Raw, unfiltered gaming energy. Savage Den is where Dadar\'s best players come to dominate.', location: 'Mumbai, Dadar West', price: 10, systems: [
            { name: 'RTX 4070 Ti #1', type: 'PC' }, { name: 'RTX 4070 Ti #2', type: 'PC' },
            { name: 'Xbox Series X #1', type: 'Console' }, { name: 'PS5 #1', type: 'Console' },
        ]
    },
    {
        owner: 3, name: 'Warpath Gaming Lounge', desc: 'Strategic gaming lounge for tactical shooters and battle royale enthusiasts. Squad rooms available.', location: 'Mumbai, Dadar East', price: 10, systems: [
            { name: 'RTX 4080 Super #1', type: 'PC' }, { name: 'RTX 4080 Super #2', type: 'PC' }, { name: 'RTX 4080 Super #3', type: 'PC' },
            { name: 'PS5 Pro #1', type: 'Console' },
        ]
    },

    // ====== Vile Parle (3 cafes) ======
    {
        owner: 6, name: 'Eclipse Gaming Cafe', desc: 'Where day meets night — Eclipse offers 24/7 gaming with blackout rooms, ambient lighting, and killer rigs.', location: 'Mumbai, Vile Parle West', price: 10, systems: [
            { name: 'RTX 4080 #1', type: 'PC' }, { name: 'RTX 4080 #2', type: 'PC' }, { name: 'RTX 4080 #3', type: 'PC' },
            { name: 'PS5 #1', type: 'Console' }, { name: 'PS5 #2', type: 'Console' },
        ]
    },
    {
        owner: 6, name: 'Rampage Esports Hub', desc: 'Built for competitive gaming — Rampage hosts weekly tournaments, coaching sessions, and LAN parties.', location: 'Mumbai, Vile Parle East', price: 10, systems: [
            { name: 'RTX 4070 #1', type: 'PC' }, { name: 'RTX 4070 #2', type: 'PC' }, { name: 'RTX 4070 #3', type: 'PC' },
            { name: 'Xbox Series X #1', type: 'Console' },
        ]
    },
    {
        owner: 6, name: 'Cyber Throne Arena', desc: 'Sit on the throne of gaming glory. Premium chairs, premium rigs, premium vibes near the airport.', location: 'Mumbai, Vile Parle West', price: 10, systems: [
            { name: 'RTX 4090 #1', type: 'PC' }, { name: 'RTX 4090 #2', type: 'PC' },
            { name: 'Streaming Pod #1', type: 'PC' }, { name: 'PS5 Pro #1', type: 'Console' }, { name: 'PS5 Pro #2', type: 'Console' },
        ]
    },

    // ====== Goregaon (3 cafes) ======
    {
        owner: 2, name: 'Mayhem Gaming Hub', desc: 'Total mayhem, total fun. Goregaon\'s biggest gaming hub with 20+ systems and a dedicated streaming zone.', location: 'Mumbai, Goregaon West', price: 10, systems: [
            { name: 'RTX 4080 #1', type: 'PC' }, { name: 'RTX 4080 #2', type: 'PC' }, { name: 'RTX 4080 #3', type: 'PC' },
            { name: 'RTX 4080 #4', type: 'PC' }, { name: 'PS5 #1', type: 'Console' }, { name: 'PS5 #2', type: 'Console' },
        ]
    },
    {
        owner: 2, name: 'Inferno Esports Arena', desc: 'Walk through fire and emerge victorious. Inferno is Goregaon\'s competitive gaming hotspot.', location: 'Mumbai, Goregaon East', price: 10, systems: [
            { name: 'RTX 4090 #1', type: 'PC' }, { name: 'RTX 4090 #2', type: 'PC' }, { name: 'RTX 4090 #3', type: 'PC' },
            { name: 'PS5 Pro #1', type: 'Console' },
        ]
    },
    {
        owner: 2, name: 'Shadow Realm Cafe', desc: 'Enter the Shadow Realm — dark-themed gaming cafe with ambient music, mood lighting, and powerful rigs.', location: 'Mumbai, Goregaon West', price: 10, systems: [
            { name: 'RTX 4070 Ti #1', type: 'PC' }, { name: 'RTX 4070 Ti #2', type: 'PC' },
            { name: 'Xbox Series X #1', type: 'Console' }, { name: 'PS5 #1', type: 'Console' },
        ]
    },

    // ====== Malad (3 cafes) ======
    {
        owner: 7, name: 'Apex Gaming Lounge', desc: 'Reach the apex of your gaming potential. High-end rigs, pro peripherals, and coaching available.', location: 'Mumbai, Malad West', price: 10, systems: [
            { name: 'RTX 4090 #1', type: 'PC' }, { name: 'RTX 4090 #2', type: 'PC' }, { name: 'RTX 4090 #3', type: 'PC' },
            { name: 'PS5 Pro #1', type: 'Console' }, { name: 'PS5 Pro #2', type: 'Console' },
        ]
    },
    {
        owner: 7, name: 'Titan Esports Hub', desc: 'Titan-sized fun in Malad. Spacious arena with party rooms, group bookings, and midnight gaming sessions.', location: 'Mumbai, Malad East', price: 10, systems: [
            { name: 'RTX 4080 #1', type: 'PC' }, { name: 'RTX 4080 #2', type: 'PC' },
            { name: 'RTX 4070 #1', type: 'PC' }, { name: 'PS5 #1', type: 'Console' }, { name: 'Xbox Series X #1', type: 'Console' },
        ]
    },
    {
        owner: 7, name: 'Wrath Gaming Zone', desc: 'Unleash your wrath on the battlefield. Intense gaming cafe with soundproof booths and zero-lag setups.', location: 'Mumbai, Malad West', price: 10, systems: [
            { name: 'RTX 4080 Super #1', type: 'PC' }, { name: 'RTX 4080 Super #2', type: 'PC' }, { name: 'RTX 4080 Super #3', type: 'PC' },
            { name: 'PS5 #1', type: 'Console' },
        ]
    },

    // ====== Borivali (3 cafes) ======
    {
        owner: 3, name: 'Oblivion Gaming Arena', desc: 'Forget the world, enter Oblivion. Borivali\'s most immersive gaming arena with VR, PCs, and consoles.', location: 'Mumbai, Borivali West', price: 10, systems: [
            { name: 'RTX 4090 #1', type: 'PC' }, { name: 'RTX 4090 #2', type: 'PC' },
            { name: 'VR Pod #1', type: 'PC' }, { name: 'PS5 Pro #1', type: 'Console' }, { name: 'PS5 Pro #2', type: 'Console' },
        ]
    },
    {
        owner: 3, name: 'Fury Esports Cafe', desc: 'Fast, furious, and fun. Fury brings competitive esports culture to Borivali with weekly scrims and prize pools.', location: 'Mumbai, Borivali East', price: 10, systems: [
            { name: 'RTX 4080 #1', type: 'PC' }, { name: 'RTX 4080 #2', type: 'PC' }, { name: 'RTX 4080 #3', type: 'PC' },
            { name: 'PS5 #1', type: 'Console' },
        ]
    },
    {
        owner: 3, name: 'Zenith Gaming Hub', desc: 'The pinnacle of gaming in Borivali. Premium setups, chill vibes, and a community that plays together.', location: 'Mumbai, Borivali West', price: 10, systems: [
            { name: 'RTX 4080 Super #1', type: 'PC' }, { name: 'RTX 4080 Super #2', type: 'PC' },
            { name: 'Streaming Rig #1', type: 'PC' }, { name: 'Xbox Series X #1', type: 'Console' }, { name: 'PS5 #1', type: 'Console' },
        ]
    },
];

// --- Insert Cafes, Systems, and Slots dynamically ---
const insertCafe = db.prepare('INSERT INTO cafes (owner_id, name, description, location, price_per_hour) VALUES (?, ?, ?, ?, ?)');
const insertSystem = db.prepare('INSERT INTO systems (cafe_id, name, type) VALUES (?, ?, ?)');
const insertSlot = db.prepare('INSERT INTO slots (system_id, cafe_id, date, start_time, end_time, is_booked) VALUES (?, ?, ?, ?, ?, ?)');

const today = new Date().toISOString().split('T')[0];
const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
const dayAfter = new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0];

const timeSlots = [
    ['09:00', '10:00'], ['10:00', '11:00'], ['11:00', '12:00'],
    ['12:00', '13:00'], ['13:00', '14:00'], ['14:00', '15:00'],
    ['15:00', '16:00'], ['16:00', '17:00'], ['17:00', '18:00'],
    ['18:00', '19:00'], ['19:00', '20:00'], ['20:00', '21:00'],
];

for (const cafe of cafesData) {
    const cafeResult = insertCafe.run(cafe.owner, cafe.name, cafe.desc, cafe.location, cafe.price);
    const cafeId = Number(cafeResult.lastInsertRowid);

    for (const sys of cafe.systems) {
        const sysResult = insertSystem.run(cafeId, sys.name, sys.type);
        const sysId = Number(sysResult.lastInsertRowid);

        for (const [start, end] of timeSlots) {
            insertSlot.run(sysId, cafeId, today, start, end, 0);
            insertSlot.run(sysId, cafeId, tomorrow, start, end, 0);
            insertSlot.run(sysId, cafeId, dayAfter, start, end, 0);
        }
    }
}

// --- Tournaments (spread across all areas) ---
const insertTournament = db.prepare('INSERT INTO tournaments (cafe_id, game_name, date, time, max_players, current_players) VALUES (?, ?, ?, ?, ?, ?)');
const tournamentData = [
    // Kandivali East
    { cafe: 1, game: 'BGMI Squad Showdown', time: '14:00', max: 16 },
    { cafe: 1, game: 'FIFA 25 Mumbai Cup', time: '18:00', max: 8 },
    // Andheri West
    { cafe: 2, game: 'Valorant Ranked Rush', time: '15:00', max: 10 },
    { cafe: 2, game: 'Apex Legends Arena', time: '19:00', max: 12 },
    // Bandra
    { cafe: 3, game: 'CS2 Vengeance Open', time: '14:00', max: 16 },
    { cafe: 3, game: 'Tekken 8 Bandra Brawl', time: '17:00', max: 8 },
    // Churchgate
    { cafe: 4, game: 'Valorant Phantom Series', time: '15:00', max: 16 },
    { cafe: 5, game: 'Fortnite Riot Cup', time: '18:00', max: 20 },
    { cafe: 6, game: 'League of Legends Nexus Open', time: '14:00', max: 10 },
    // Lower Parel
    { cafe: 7, game: 'CS2 Havoc Championship', time: '14:00', max: 10 },
    { cafe: 8, game: 'Valorant Blitz Invitational', time: '16:00', max: 16 },
    { cafe: 9, game: 'Rocket League Overdrive', time: '19:00', max: 8 },
    // Dadar
    { cafe: 10, game: 'BGMI Vortex Showdown', time: '15:00', max: 16 },
    { cafe: 11, game: 'Mortal Kombat Savage Cup', time: '19:00', max: 8 },
    { cafe: 12, game: 'Fortnite Warpath Royale', time: '17:00', max: 20 },
    // Vile Parle
    { cafe: 13, game: 'Valorant Eclipse Open', time: '14:00', max: 16 },
    { cafe: 14, game: 'CS2 Rampage Series', time: '16:00', max: 10 },
    { cafe: 15, game: 'FIFA 25 Cyber Throne', time: '18:00', max: 8 },
    // Goregaon
    { cafe: 16, game: 'Fortnite Mayhem Royale', time: '15:00', max: 20 },
    { cafe: 17, game: 'CS2 Inferno Clash', time: '17:00', max: 10 },
    { cafe: 18, game: 'Tekken 8 Shadow Fights', time: '20:00', max: 8 },
    // Malad
    { cafe: 19, game: 'BGMI Apex Assault', time: '14:00', max: 16 },
    { cafe: 20, game: 'Tekken 8 Titan Brawl', time: '19:00', max: 8 },
    { cafe: 21, game: 'Valorant Wrath Invitational', time: '16:00', max: 16 },
    // Borivali
    { cafe: 22, game: 'Valorant Oblivion Series', time: '15:00', max: 16 },
    { cafe: 23, game: 'Fortnite Fury Friday', time: '18:00', max: 20 },
    { cafe: 24, game: 'CS2 Zenith Open', time: '14:00', max: 10 },
];

for (const t of tournamentData) {
    insertTournament.run(t.cafe, t.game, tomorrow, t.time, t.max, 0);
}

// --- Summary ---
console.log('✅ Seed complete!');
console.log('');
console.log(`📍 ${cafesData.length} Mumbai cafes seeded across 10 areas`);
console.log('');
console.log('Areas:');
console.log('  Kandivali East | Andheri West | Bandra');
console.log('  Churchgate | Lower Parel | Dadar');
console.log('  Vile Parle | Goregaon | Malad | Borivali');
console.log('');
console.log('Demo Accounts:');
console.log('  Admin:  tarun@gmail.com / admin');
console.log('  Owner:  nisha@gmail.com / owner@123');
console.log('  Owner:  priya@ntgaminghub.com / owner123');
console.log('  Owner:  vikram@ntgaminghub.com / owner123');
console.log('  Owner:  rohan@ntgaminghub.com / owner123');
console.log('  User:   amit@user.com / user123');
console.log('  User:   neha@user.com / user123');

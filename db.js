const { Pool } = require('pg');

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
        rejectUnauthorized: false
    }
});

pool.on('error', (err) => {
    console.error('❌ Database pool error:', err);
});

async function initDatabase() {
    const client = await pool.connect();
    try {
        await client.query(`
            CREATE TABLE IF NOT EXISTS players (
                user_id VARCHAR(50) PRIMARY KEY,
                username VARCHAR(100) NOT NULL,
                total_turns INTEGER DEFAULT 0,
                max_streak INTEGER DEFAULT 0,
                games_played INTEGER DEFAULT 0,
                total_wins INTEGER DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS game_history (
                id SERIAL PRIMARY KEY,
                guild_id VARCHAR(50) NOT NULL,
                total_turns INTEGER NOT NULL,
                unique_phrases INTEGER NOT NULL,
                duration_seconds INTEGER NOT NULL,
                winner_id VARCHAR(50),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );

            CREATE INDEX IF NOT EXISTS idx_players_total_turns ON players(total_turns DESC);
            CREATE INDEX IF NOT EXISTS idx_game_history_guild ON game_history(guild_id);
        `);
        console.log('✅ Database initialized successfully');
    } catch (error) {
        console.error('❌ Error initializing database:', error);
        throw error;
    } finally {
        client.release();
    }
}

async function savePlayerStats(userId, username, turns, maxStreak, isWinner = false) {
    const client = await pool.connect();
    try {
        await client.query(`
            INSERT INTO players (user_id, username, total_turns, max_streak, games_played, total_wins)
            VALUES ($1, $2, $3, $4, 1, $5)
            ON CONFLICT (user_id) 
            DO UPDATE SET
                username = $2,
                total_turns = players.total_turns + $3,
                max_streak = GREATEST(players.max_streak, $4),
                games_played = players.games_played + 1,
                total_wins = players.total_wins + $5,
                updated_at = CURRENT_TIMESTAMP
        `, [userId, username, turns, maxStreak, isWinner ? 1 : 0]);
    } catch (error) {
        console.error('❌ Error saving player stats:', error);
    } finally {
        client.release();
    }
}

async function saveGameHistory(guildId, totalTurns, uniquePhrases, durationSeconds, winnerId) {
    const client = await pool.connect();
    try {
        await client.query(`
            INSERT INTO game_history (guild_id, total_turns, unique_phrases, duration_seconds, winner_id)
            VALUES ($1, $2, $3, $4, $5)
        `, [guildId, totalTurns, uniquePhrases, durationSeconds, winnerId || null]);
    } catch (error) {
        console.error('❌ Error saving game history:', error);
    } finally {
        client.release();
    }
}

async function getTopPlayers(limit = 10) {
    const client = await pool.connect();
    try {
        const result = await client.query(`
            SELECT user_id, username, total_turns, max_streak, games_played, total_wins
            FROM players
            ORDER BY total_turns DESC
            LIMIT $1
        `, [limit]);
        return result.rows;
    } catch (error) {
        console.error('❌ Error getting top players:', error);
        return [];
    } finally {
        client.release();
    }
}

async function getPlayerStats(userId) {
    const client = await pool.connect();
    try {
        const result = await client.query(`
            SELECT * FROM players WHERE user_id = $1
        `, [userId]);
        return result.rows[0] || null;
    } catch (error) {
        console.error('❌ Error getting player stats:', error);
        return null;
    } finally {
        client.release();
    }
}

module.exports = {
    pool,
    initDatabase,
    savePlayerStats,
    saveGameHistory,
    getTopPlayers,
    getPlayerStats
};

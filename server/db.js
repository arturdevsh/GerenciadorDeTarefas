import pg from 'pg'
import { config } from './config.js'

const { Pool } = pg

const pool = new Pool({
    connectionString: config.databaseUrl,
    // Bancos gerenciados (Neon, Supabase, RDS) exigem conexão criptografada
    ssl: config.databaseSsl ? { rejectUnauthorized: true } : undefined,
})

export async function query(text, params) {
    return pool.query(text, params)
}

export default pool

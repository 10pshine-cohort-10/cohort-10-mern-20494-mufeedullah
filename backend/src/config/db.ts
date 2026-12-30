import mysql from 'mysql2/promise';

const host = process.env.DB_HOST ?? 'localhost';
const isLocalHost = ['localhost', '127.0.0.1', '::1'].includes(host);

// DB_SSL=true forces TLS and DB_SSL=false turns it off.
// If DB_SSL is empty, TLS is used for every non-local host.
const useSsl = process.env.DB_SSL ? process.env.DB_SSL === 'true' : !isLocalHost;

export const pool = mysql.createPool({
  host,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER ?? 'root',
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME ?? 'notes_app',
  allowPublicKeyRetrieval: process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === 'true',
  ssl: useSsl ? { rejectUnauthorized: true } : undefined,
  waitForConnections: true,
  connectionLimit: 10,
});

export async function checkDbConnection(): Promise<void> {
  const connection = await pool.getConnection();
  connection.release();
} 
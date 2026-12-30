import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/db';

export interface NoteRow extends RowDataPacket {
  id: number;
  user_id: number;
  title: string;
  content: string | null;
  created_at: Date;
  updated_at: Date;
}

const COLUMNS = 'id, user_id, title, content, created_at, updated_at';

export async function findAllByUser(userId: number): Promise<NoteRow[]> {
  const [rows] = await pool.execute<NoteRow[]>(
    `SELECT ${COLUMNS} FROM notes WHERE user_id = ? ORDER BY updated_at DESC`,
    [userId],
  );
  return rows;
}

export async function findByIdAndUser(id: number, userId: number): Promise<NoteRow | null> {
  const [rows] = await pool.execute<NoteRow[]>(
    `SELECT ${COLUMNS} FROM notes WHERE id = ? AND user_id = ?`,
    [id, userId],
  );
  return rows[0] ?? null;
}

export async function createNote(userId: number, title: string, content: string): Promise<number> {
  const [result] = await pool.execute<ResultSetHeader>(
    'INSERT INTO notes (user_id, title, content) VALUES (?, ?, ?)',
    [userId, title, content],
  );
  return result.insertId;
}

export async function updateNote(
  id: number,
  userId: number,
  title: string,
  content: string,
): Promise<void> {
  await pool.execute(
    'UPDATE notes SET title = ?, content = ? WHERE id = ? AND user_id = ?',
    [title, content, id, userId],
  );
}

export async function deleteNote(id: number, userId: number): Promise<void> {
  await pool.execute('DELETE FROM notes WHERE id = ? AND user_id = ?', [id, userId]);
} 
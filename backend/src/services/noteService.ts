import * as noteRepository from '../repositories/noteRepository';
import { NoteRow } from '../repositories/noteRepository';
import { AppError } from '../utils/AppError';

async function getOwnedNote(id: number, userId: number): Promise<NoteRow> {
  const note = await noteRepository.findByIdAndUser(id, userId);
  if (!note) {
    throw new AppError('Note not found', 404);
  }
  return note;
}

export async function createNote(userId: number, title: string, content: string): Promise<NoteRow> {
  const id = await noteRepository.createNote(userId, title, content);
  return getOwnedNote(id, userId);
}

export async function listNotes(userId: number): Promise<NoteRow[]> {
  return noteRepository.findAllByUser(userId);
}

export async function getNote(id: number, userId: number): Promise<NoteRow> {
  return getOwnedNote(id, userId);
}

export async function updateNote(
  id: number,
  userId: number,
  title: string,
  content: string,
): Promise<NoteRow> {
  await getOwnedNote(id, userId);
  await noteRepository.updateNote(id, userId, title, content);
  return getOwnedNote(id, userId);
}

export async function deleteNote(id: number, userId: number): Promise<void> {
  await getOwnedNote(id, userId);
  await noteRepository.deleteNote(id, userId);
} 
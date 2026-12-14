import { NextFunction, Request, Response } from 'express';
import * as noteService from '../services/noteService';
import { AppError } from '../utils/AppError';
import { logger } from '../config/logger';

const MAX_TITLE_LENGTH = 255;

function readTitle(value: unknown): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new AppError('Title is required', 400);
  }
  const title = value.trim();
  if (title.length > MAX_TITLE_LENGTH) {
    throw new AppError(`Title must be at most ${MAX_TITLE_LENGTH} characters`, 400);
  }
  return title;
}

function readContent(value: unknown): string {
  if (value === undefined || value === null) {
    return '';
  }
  if (typeof value !== 'string') {
    throw new AppError('Content must be a string', 400);
  }
  return value;
}

function readId(value: unknown): number {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError('Invalid note id', 400);
  }
  return id;
}

export async function createNote(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = res.locals.userId as number;
    const { title, content } = req.body ?? {};
    const note = await noteService.createNote(userId, readTitle(title), readContent(content));
    logger.info({ action: 'note.create', userId, noteId: note.id }, 'Note created');
    res.status(201).json({ note });
  } catch (error) {
    next(error);
  }
}

export async function listNotes(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const notes = await noteService.listNotes(res.locals.userId as number);
    res.status(200).json({ notes });
  } catch (error) {
    next(error);
  }
}

export async function getNote(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const note = await noteService.getNote(readId(req.params.id), res.locals.userId as number);
    res.status(200).json({ note });
  } catch (error) {
    next(error);
  }
}

export async function updateNote(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = res.locals.userId as number;
    const { title, content } = req.body ?? {};
    const note = await noteService.updateNote(
      readId(req.params.id),
      userId,
      readTitle(title),
      readContent(content),
    );
    logger.info({ action: 'note.update', userId, noteId: note.id }, 'Note updated');
    res.status(200).json({ note });
  } catch (error) {
    next(error);
  }
}

export async function deleteNote(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = res.locals.userId as number;
    const id = readId(req.params.id);
    await noteService.deleteNote(id, userId);
    logger.info({ action: 'note.delete', userId, noteId: id }, 'Note deleted');
    res.status(200).json({ message: 'Note deleted' });
  } catch (error) {
    next(error);
  } 
} 
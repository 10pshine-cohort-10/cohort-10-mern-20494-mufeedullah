import { NextFunction, Request, Response } from 'express';
import * as authService from '../services/authService';
import { AppError } from '../utils/AppError';
import { logger } from '../config/logger';

const EMAIL_REGEX = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;
const MAX_NAME_LENGTH = 100;
const MAX_EMAIL_LENGTH = 255;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_BYTES = 72; // bcrypt sirf pehle 72 bytes use karta hai

function readName(value: unknown): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new AppError('Name is required', 400);
  }
  const name = value.trim();
  if (name.length > MAX_NAME_LENGTH) {
    throw new AppError(`Name must be at most ${MAX_NAME_LENGTH} characters`, 400);
  }
  return name;
}

function readEmail(value: unknown): string {
  const email = typeof value === 'string' ? value.trim() : '';
  if (email.length > MAX_EMAIL_LENGTH || !EMAIL_REGEX.test(email)) {
    throw new AppError('A valid email is required', 400);
  }
  return email.toLowerCase();
}

function readPassword(value: unknown): string {
  if (
    typeof value !== 'string' ||
    value.length < MIN_PASSWORD_LENGTH ||
    Buffer.byteLength(value, 'utf8') > MAX_PASSWORD_BYTES
  ) {
    throw new AppError('Password must be between 8 and 72 characters', 400);
  }
  return value;
}

export async function signup(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { name, email, password } = req.body ?? {};
    const user = await authService.signup(
      readName(name),
      readEmail(email),
      readPassword(password),
    );
    logger.info({ userId: user.id }, 'User signed up');
    res.status(201).json({ user });
  } catch (error) {
    next(error);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, password } = req.body ?? {};
    const result = await authService.login(readEmail(email), readPassword(password));
    logger.info({ userId: result.user.id }, 'User logged in');
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
} 
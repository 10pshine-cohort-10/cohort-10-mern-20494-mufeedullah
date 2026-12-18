import { NextFunction, Request, Response } from 'express';
import * as authService from '../services/authService';
import { AppError } from '../utils/AppError';
import { logger } from '../config/logger';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 72; // bcrypt ki hadd

function readEmail(value: unknown): string {
  if (typeof value !== 'string' || !EMAIL_REGEX.test(value.trim())) {
    throw new AppError('A valid email is required', 400);
  }
  return value.trim().toLowerCase();
}

function readPassword(value: unknown): string {
  if (
    typeof value !== 'string' ||
    value.length < MIN_PASSWORD_LENGTH ||
    value.length > MAX_PASSWORD_LENGTH
  ) {
    throw new AppError(
      `Password must be between ${MIN_PASSWORD_LENGTH} and ${MAX_PASSWORD_LENGTH} characters`,
      400,
    );
  }
  return value;
}

export async function signup(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { name, email, password } = req.body ?? {};
    if (typeof name !== 'string' || name.trim() === '') {
      throw new AppError('Name is required', 400);
    }

    const user = await authService.signup(
      name.trim(),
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
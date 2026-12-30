import bcrypt from 'bcrypt';
import jwt, { SignOptions } from 'jsonwebtoken';
import * as userRepository from '../repositories/userRepository';
import { AppError } from '../utils/AppError';

const SALT_ROUNDS = 10;

export interface PublicUser {
  id: number;
  name: string;
  email: string;
}

function signToken(userId: number): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new AppError('Server configuration error', 500);
  }
  const expiresIn = (process.env.JWT_EXPIRES_IN ?? '1d') as SignOptions['expiresIn'];
  return jwt.sign({ userId }, secret, { expiresIn });
}

export async function signup(
  name: string,
  email: string,
  password: string,
): Promise<PublicUser> {
  const existing = await userRepository.findByEmail(email);
  if (existing) {
    throw new AppError('Email is already registered', 409);
  }
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const id = await userRepository.createUser(name, email, passwordHash);
  return { id, name, email };
}

export async function login(
  email: string,
  password: string,
): Promise<{ token: string; user: PublicUser }> {
  const user = await userRepository.findByEmail(email);
  const passwordMatches = user
    ? await bcrypt.compare(password, user.password_hash)
    : false;

  if (!user || !passwordMatches) {
    throw new AppError('Invalid email or password', 401);
  }

  return {
    token: signToken(user.id),
    user: { id: user.id, name: user.name, email: user.email },
  };
} 
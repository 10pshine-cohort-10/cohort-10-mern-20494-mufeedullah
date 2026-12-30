import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/AppError';
import { logger } from '../config/logger';

interface ErrorLike {
  type?: unknown;
  code?: unknown;
}

interface ErrorResponse {
  status: number;
  message: string;
}

function asErrorLike(err: unknown): ErrorLike {
  return typeof err === 'object' && err !== null ? (err as ErrorLike) : {};
}

function toErrorResponse(err: unknown): ErrorResponse {
  if (err instanceof AppError) {
    return { status: err.statusCode, message: err.message };
  }

  const { type, code } = asErrorLike(err);

  if (type === 'entity.parse.failed') {
    return { status: 400, message: 'Invalid JSON in request body' };
  }
  if (type === 'entity.too.large') {
    return { status: 413, message: 'Request body is too large' };
  }
  if (type === 'charset.unsupported' || type === 'encoding.unsupported') {
    return { status: 415, message: 'Unsupported content type or encoding' };
  }
  if (code === 'ER_DUP_ENTRY') {
    return { status: 409, message: 'Resource already exists' };
  }

  return { status: 500, message: 'Internal server error' };
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const { status, message } = toErrorResponse(err);

  const context = {
    method: req.method,
    url: req.originalUrl,
    userId: res.locals.userId as number | undefined,
    statusCode: status,
  };

  if (status >= 500) {
    logger.error({ ...context, err }, 'Server error');
  } else {
    logger.warn({ ...context, reason: message }, 'Client error');
  }

  if (res.headersSent) {
    next(err);
    return;
  }

  res.status(status).json({ message });
} 
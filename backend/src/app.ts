import express, { Request, Response } from 'express';
import pinoHttp from 'pino-http';
import { logger } from './config/logger';

const app = express();

app.use(express.json());
app.use(pinoHttp({ logger }));

app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({ status: 'ok' });
});

export default app;
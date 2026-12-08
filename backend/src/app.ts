import express, { Request, Response } from 'express';
import pinoHttp from 'pino-http';
import { logger } from './config/logger';
import authRoutes from './routes/authRoutes';
import noteRoutes from './routes/noteRoutes';
import { errorHandler } from './middleware/errorHandler';

const app = express();

app.use(express.json());
app.use(pinoHttp({ logger }));

app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/auth', authRoutes);
app.use('/notes', noteRoutes);

app.use(errorHandler);

export default app; 
import express, { Request, Response } from 'express';
import pinoHttp from 'pino-http';
import { logger } from './config/logger';
import authRoutes from './routes/authRoutes';
import noteRoutes from './routes/noteRoutes';
import { notFoundHandler } from './middleware/notFound';
import { errorHandler } from './middleware/errorHandler';

const app = express();

app.disable('x-powered-by');

app.use(express.json());
app.use(pinoHttp({ logger }));

app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/auth', authRoutes);
app.use('/notes', noteRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app; 
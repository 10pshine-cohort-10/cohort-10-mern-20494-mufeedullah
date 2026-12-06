import 'dotenv/config';
import app from './app';
import { logger } from './config/logger';
import { checkDbConnection } from './config/db';

const PORT = Number(process.env.PORT) || 5000;

async function start(): Promise<void> {
  try {
    await checkDbConnection();
    logger.info('Database connected');

    app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
    });
  } catch (error) {
    logger.error({ err: error }, 'Failed to start server');
    process.exit(1);
  }
}

void start(); 
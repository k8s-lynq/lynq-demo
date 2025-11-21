import express from 'express';
import cors from 'cors';
import { config } from './config';
import envsRouter from './routes/envs';
import { startTTLCleanupJob } from './services/ttl-cleanup';
import { getPool } from './db/connection';

const app = express();

// Middleware
app.use(cors({
  origin: config.corsOrigin,
  credentials: true,
}));
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/envs', envsRouter);

// Start server
async function start() {
  try {
    // Test database connection
    const pool = getPool();
    await pool.execute('SELECT 1');
    console.log('Database connected successfully');

    // Start TTL cleanup job
    startTTLCleanupJob();

    // Start server
    app.listen(config.port, () => {
      console.log(`Server running on port ${config.port}`);
      console.log(`Environment: ${config.nodeEnv}`);
      console.log(`CORS Origin: ${config.corsOrigin}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

start();

import { envService } from './env-service';

const CLEANUP_INTERVAL_MS = 60 * 1000; // 1 minute

export function startTTLCleanupJob(): void {
  console.log('Starting TTL cleanup job...');

  setInterval(async () => {
    try {
      await envService.cleanupExpiredEnvironments();
      console.log('TTL cleanup job executed successfully');
    } catch (error) {
      console.error('TTL cleanup job failed:', error);
    }
  }, CLEANUP_INTERVAL_MS);
}

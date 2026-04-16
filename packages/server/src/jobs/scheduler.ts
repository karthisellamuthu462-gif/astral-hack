import cron from 'node-cron';
import { jiraService } from '../services/JiraService';

export function startScheduler() {
  // Fallback poll every 5 min (webhook handles real-time)
  cron.schedule('*/5 * * * *', async () => {
    try {
      await jiraService.syncAllActive();
    } catch (err: any) {
      console.error('[Cron] Jira sync error:', err.message);
    }
  });

  console.log('✓ Scheduler started (webhook + 5min fallback poll)');
}

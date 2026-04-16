import express from 'express';
import cors from 'cors';
import { env } from './config/env';
import { slackApp } from './config/slack';
import { db } from './config/database';
import { registerMessageHandler } from './slack/events/messageHandler';
import { registerIntakeActions } from './slack/actions/intakeActions';
import { registerStatusActions } from './slack/actions/statusActions';
import { registerJiraActions } from './slack/actions/jiraActions';
import { startScheduler } from './jobs/scheduler';
import { router } from './api/router';

const expressApp = express();
expressApp.use(cors());
expressApp.use(express.json());

// Health check
expressApp.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API routes
expressApp.use('/api', router);

async function start() {
  // Test DB connection
  try {
    const result = db.prepare("SELECT datetime('now') as now").get() as any;
    console.log('✓ Database connected (SQLite):', result.now);

    // Run migrations inline
    const fs = await import('fs');
    const path = await import('path');
    const migrationsDir = path.join(__dirname, 'database/migrations');
    if (fs.existsSync(migrationsDir)) {
      const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();
      for (const file of files) {
        const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');
        const statements = sql.split(';').map(s => s.trim()).filter(s => s.length > 0);
        for (const stmt of statements) {
          try { db.exec(stmt); } catch (e: any) {
            if (!e.message.includes('already exists')) {
              console.warn(`  Migration warning (${file}):`, e.message);
            }
          }
        }
        console.log(`  ✓ Migration: ${file}`);
      }
    }
  } catch (err) {
    console.error('✗ Database error:', err);
    process.exit(1);
  }

  // Register Slack handlers
  registerMessageHandler();
  registerIntakeActions();
  registerStatusActions();
  registerJiraActions();

  // Start scheduled jobs
  startScheduler();

  // Start Slack app (Socket Mode)
  await slackApp.start();
  console.log('✓ Slack bot connected (Socket Mode)');

  // Start Express server
  expressApp.listen(env.PORT, () => {
    console.log(`✓ Express API running on port ${env.PORT}`);
    console.log(`\n🚀 Query Bot is ready!`);
    console.log(`  Monitoring channel: ${env.QUERY_CHANNEL_ID}`);
  });
}

start().catch((err) => {
  console.error('Failed to start:', err);
  process.exit(1);
});

export { expressApp };

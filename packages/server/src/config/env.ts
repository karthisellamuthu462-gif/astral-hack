import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });

export const env = {
  // Slack
  SLACK_BOT_TOKEN: process.env.SLACK_BOT_TOKEN!,
  SLACK_SIGNING_SECRET: process.env.SLACK_SIGNING_SECRET!,
  SLACK_APP_TOKEN: process.env.SLACK_APP_TOKEN!,
  QUERY_CHANNEL_ID: process.env.QUERY_CHANNEL_ID!,

  // Database
  DATABASE_PATH: process.env.DATABASE_PATH || './data/query_bot.db',

  // Jira
  JIRA_HOST: process.env.JIRA_HOST!,
  JIRA_EMAIL: process.env.JIRA_EMAIL!,
  JIRA_API_TOKEN: process.env.JIRA_API_TOKEN!,
  JIRA_PROJECT_KEY: process.env.JIRA_PROJECT_KEY || 'AC',

  // App
  PORT: parseInt(process.env.PORT || '3000', 10),
  NODE_ENV: process.env.NODE_ENV || 'development',
};

// Validate required env vars
const required = ['SLACK_BOT_TOKEN', 'SLACK_SIGNING_SECRET', 'SLACK_APP_TOKEN', 'QUERY_CHANNEL_ID'];
for (const key of required) {
  if (!process.env[key]) {
    console.error(`Missing required env var: ${key}`);
    process.exit(1);
  }
}

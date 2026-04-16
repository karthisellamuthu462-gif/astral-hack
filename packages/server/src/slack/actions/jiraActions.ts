import { slackApp } from '../../config/slack';
import { queryRepository } from '../../database/repositories/QueryRepository';
import { jiraRepository } from '../../database/repositories/JiraRepository';
import { jiraService } from '../../services/JiraService';
import { notificationService } from '../../services/NotificationService';

export function registerJiraActions() {
  // Create Jira ticket
  slackApp.action('create_jira_ticket', async ({ action, body, ack }) => {
    await ack();
    const queryId = parseInt((action as any).value, 10);

    try {
      const q = await queryRepository.findById(queryId);
      if (!q) return;

      // Prevent duplicate creation
      const existing = jiraRepository.findByQueryId(queryId);
      if (existing) {
        await notificationService.postInThread(
          q.slack_channel_id,
          q.slack_thread_ts,
          `Jira ticket already exists: <${existing.jira_url}|${existing.jira_key}>`
        );
        return;
      }

      const summary = `[${q.query_uid}] ${q.description?.substring(0, 200) || 'Query from Slack'}`;
      const description = `Query raised by <@${q.requester_id}> in Slack.\n\n${q.description || 'No description'}`;

      const jiraTicket = await jiraService.createTicket(queryId, summary, description);

      await notificationService.postInThread(
        q.slack_channel_id,
        q.slack_thread_ts,
        `*Jira ticket created:*  <${jiraTicket.jira_url}|${jiraTicket.jira_key}>  ·  Status: ${jiraTicket.jira_status}  ·  Project: ${jiraTicket.jira_project}`
      );

      console.log(`Query ${q.query_uid}: Jira ticket ${jiraTicket.jira_key} created`);
    } catch (err: any) {
      console.error('Jira creation error:', err.message);

      const q = await queryRepository.findById(queryId);
      if (q) {
        await notificationService.postInThread(
          q.slack_channel_id,
          q.slack_thread_ts,
          `Failed to create Jira ticket — ${err.message}`
        );
      }
    }
  });

  // Skip Jira
  slackApp.action('skip_jira', async ({ action, body, ack }) => {
    await ack();
    const queryId = parseInt((action as any).value, 10);
    const q = await queryRepository.findById(queryId);
    if (q) {
      await notificationService.postInThread(
        q.slack_channel_id,
        q.slack_thread_ts,
        `Jira skipped for ${q.query_uid}. You can create one later.`
      );
    }
  });
}

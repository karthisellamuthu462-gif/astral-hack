import { Version3Client } from 'jira.js';
import { env } from '../config/env';
import { jiraRepository, JiraTicketRecord } from '../database/repositories/JiraRepository';
import { queryRepository } from '../database/repositories/QueryRepository';
import { notificationService } from './NotificationService';
import { historyRepository } from '../database/repositories/HistoryRepository';

let jiraClient: Version3Client;

function getClient() {
  if (!jiraClient) {
    jiraClient = new Version3Client({
      host: env.JIRA_HOST,
      authentication: {
        basic: {
          email: env.JIRA_EMAIL,
          apiToken: env.JIRA_API_TOKEN,
        },
      },
    });
  }
  return jiraClient;
}

// Map Jira statuses to our internal statuses
const JIRA_STATUS_MAP: Record<string, string> = {
  'to do': 'new',
  'backlog': 'new',
  'in progress': 'in_progress',
  'in review': 'in_progress',
  'code review': 'in_progress',
  'blocked': 'blocked',
  'done': 'resolved',
  'closed': 'closed',
};

export class JiraService {
  async createTicket(queryId: number, summary: string, description: string): Promise<JiraTicketRecord> {
    const client = getClient();

    const issue = await client.issues.createIssue({
      fields: {
        project: { key: env.JIRA_PROJECT_KEY },
        summary,
        description: {
          type: 'doc',
          version: 1,
          content: [{
            type: 'paragraph',
            content: [{ type: 'text', text: description }],
          }],
        },
        issuetype: { name: 'Task' },
      },
    });

    const jiraKey = issue.key;
    const jiraUrl = `${env.JIRA_HOST}/browse/${jiraKey}`;

    // Store in DB
    const record = jiraRepository.create({
      query_id: queryId,
      jira_key: jiraKey,
      jira_url: jiraUrl,
      jira_project: env.JIRA_PROJECT_KEY,
      jira_status: 'To Do',
    });

    // Link to query
    await queryRepository.setJiraTicketId(queryId, record.id);

    await historyRepository.create({
      query_id: queryId,
      event_type: 'jira_linked',
      new_value: jiraKey,
      note: `Jira ticket created: ${jiraKey}`,
    });

    return record;
  }

  async syncTicketStatus(jiraTicket: JiraTicketRecord): Promise<{ changed: boolean; oldStatus?: string; newStatus?: string; oldColumn?: string; newColumn?: string }> {
    const client = getClient();

    try {
      const issue = await client.issues.getIssue({
        issueIdOrKey: jiraTicket.jira_key,
        fields: ['status'],
      });

      const jiraStatus = issue.fields.status?.name || 'Unknown';
      const statusChanged = jiraStatus !== jiraTicket.jira_status;

      if (statusChanged) {
        const oldColumn = jiraTicket.jira_board_column;
        const newColumn = jiraStatus; // Use status as column for simplicity

        jiraRepository.updateStatus(jiraTicket.id, jiraStatus, newColumn);

        // Record column change
        if (oldColumn !== newColumn) {
          jiraRepository.recordColumnChange(jiraTicket.id, oldColumn, newColumn);
        }

        // Map to internal status and update query
        const mappedStatus = JIRA_STATUS_MAP[jiraStatus.toLowerCase()];
        if (mappedStatus) {
          const q = await queryRepository.findById(jiraTicket.query_id);
          if (q && q.status !== mappedStatus && q.status !== 'closed') {
            try {
              await queryRepository.updateStatus(q.id, mappedStatus);
              await historyRepository.create({
                query_id: q.id,
                event_type: 'status_change',
                old_value: q.status,
                new_value: mappedStatus,
                note: `Synced from Jira (${jiraTicket.jira_key}: ${jiraStatus})`,
              });
            } catch (e) {
              // Status transition not allowed, skip
            }
          }
        }

        return { changed: true, oldStatus: jiraTicket.jira_status || undefined, newStatus: jiraStatus, oldColumn: oldColumn || undefined, newColumn };
      }

      // Check sub-tickets
      try {
        const subtasks = await client.issues.getIssue({
          issueIdOrKey: jiraTicket.jira_key,
          fields: ['subtasks'],
        });
        const subs = subtasks.fields.subtasks || [];
        const total = subs.length;
        const done = subs.filter((s: any) => s.fields?.status?.statusCategory?.key === 'done').length;
        if (total !== jiraTicket.sub_ticket_count || done !== jiraTicket.sub_tickets_done) {
          jiraRepository.updateSubTickets(jiraTicket.id, total, done);
        }
      } catch (e) {
        // Subtasks field might not exist
      }

      return { changed: false };
    } catch (err: any) {
      // Only log if not a 404 (seed data tickets don't exist in real Jira)
      if (!err.message?.includes('404')) {
        console.error(`Jira sync error for ${jiraTicket.jira_key}:`, err.message);
      }
      return { changed: false };
    }
  }

  async syncAllActive(): Promise<void> {
    const tickets = jiraRepository.findActive();

    for (const ticket of tickets) {
      const result = await this.syncTicketStatus(ticket);

      if (result.changed) {
        const q = await queryRepository.findById(ticket.query_id);
        if (q) {
          const text = `:ticket: *Jira ${ticket.jira_key}* status changed: *${result.oldStatus}* → *${result.newStatus}*`;
          await notificationService.postInThread(q.slack_channel_id, q.slack_thread_ts, text);
        }
      }
    }
  }

  async handleWebhook(payload: any): Promise<void> {
    const event = payload.webhookEvent;
    const issue = payload.issue;
    if (!issue?.key) return;

    const jiraKey = issue.key;
    const ticket = jiraRepository.findByJiraKey(jiraKey);
    if (!ticket) return; // Not a ticket we track

    if (event === 'jira:issue_updated' || event === 'jira:issue_deleted') {
      const newJiraStatus = issue.fields?.status?.name;
      if (!newJiraStatus || newJiraStatus === ticket.jira_status) return;

      const oldStatus = ticket.jira_status;
      const oldColumn = ticket.jira_board_column;

      // Update our DB
      jiraRepository.updateStatus(ticket.id, newJiraStatus, newJiraStatus);
      if (oldColumn !== newJiraStatus) {
        jiraRepository.recordColumnChange(ticket.id, oldColumn, newJiraStatus);
      }

      // Map to internal status and update query
      const mappedStatus = JIRA_STATUS_MAP[newJiraStatus.toLowerCase()];
      const q = await queryRepository.findById(ticket.query_id);
      if (q) {
        if (mappedStatus && q.status !== mappedStatus && q.status !== 'closed') {
          try {
            await queryRepository.updateStatus(q.id, mappedStatus);
            await historyRepository.create({
              query_id: q.id,
              event_type: 'status_change',
              old_value: q.status,
              new_value: mappedStatus,
              note: `Jira webhook (${jiraKey}: ${oldStatus} → ${newJiraStatus})`,
            });
          } catch (e) {
            // Status transition not allowed
          }
        }

        // Notify in Slack thread
        await notificationService.postInThread(
          q.slack_channel_id,
          q.slack_thread_ts,
          `:ticket: *Jira ${jiraKey}* status changed: *${oldStatus}* → *${newJiraStatus}*`
        );
      }

      console.log(`[Webhook] ${jiraKey}: ${oldStatus} → ${newJiraStatus}`);
    }
  }
}

export const jiraService = new JiraService();

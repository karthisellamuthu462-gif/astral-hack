import { slackApp } from '../config/slack';
import { QueryRecord } from '../database/repositories/QueryRepository';
import { STATUS_LABELS, PRIORITY_LABELS } from '../utils/constants';

export class NotificationService {
  async postInThread(channel: string, threadTs: string, text: string, blocks?: any[]) {
    await slackApp.client.chat.postMessage({
      channel,
      thread_ts: threadTs,
      text,
      blocks,
    });
  }

  async dmUser(userId: string, text: string, blocks?: any[]) {
    try {
      const result = await slackApp.client.conversations.open({ users: userId });
      if (result.channel?.id) {
        await slackApp.client.chat.postMessage({
          channel: result.channel.id,
          text,
          blocks,
        });
      }
    } catch (err) {
      console.error(`Failed to DM user ${userId}:`, err);
    }
  }

  async notifyAssignment(q: QueryRecord) {
    if (!q.assignee_id) return;
    const priorityLabel = PRIORITY_LABELS[q.priority] || q.priority;
    await this.dmUser(
      q.assignee_id,
      `You've been assigned *${q.query_uid}* (${priorityLabel})\n> ${q.description?.substring(0, 200) || 'No description'}\n\nCheck the thread for details.`
    );
  }

  async notifyStatusChange(q: QueryRecord, oldStatus: string, changedBy: string) {
    const statusLabel = STATUS_LABELS[q.status] || q.status;
    const text = `*${q.query_uid}* status changed: *${STATUS_LABELS[oldStatus] || oldStatus}* → *${statusLabel}* by <@${changedBy}>`;

    await this.postInThread(q.slack_channel_id, q.slack_thread_ts, text);
  }

  async notifyBlocked(q: QueryRecord) {
    const text = `:warning: *${q.query_uid}* is *BLOCKED*\nReason: ${q.blocked_reason || 'No reason given'}`;
    await this.postInThread(q.slack_channel_id, q.slack_thread_ts, text);
  }

  async getUserDisplayName(userId: string): Promise<string> {
    try {
      const result = await slackApp.client.users.info({ user: userId });
      return result.user?.real_name || result.user?.name || userId;
    } catch {
      return userId;
    }
  }
}

export const notificationService = new NotificationService();

import { slackApp } from '../../config/slack';
import { queryService } from '../../services/QueryService';
import { notificationService } from '../../services/NotificationService';
import { queryRepository } from '../../database/repositories/QueryRepository';
import { buildQueryConfirmation } from '../blocks/intakeBlock';

export function registerIntakeActions() {
  // Handle priority selection
  slackApp.action('select_priority', async ({ action, body, ack }) => {
    await ack();
    const selectedOption = (action as any).selected_option;
    if (!selectedOption) return;

    const priority = selectedOption.value;
    const blockId = (action as any).block_id;
    const queryId = parseInt(blockId.replace('intake_priority_', ''), 10);

    if (isNaN(queryId)) return;

    const userId = body.user.id;
    await queryService.setPriority(queryId, priority, userId);

    console.log(`[Query ${queryId}] Priority set to ${priority}`);
  });

  // Handle assignee selection
  slackApp.action('select_assignee', async ({ action, body, ack }) => {
    await ack();
    const selectedUser = (action as any).selected_user;
    if (!selectedUser) return;

    const blockId = (action as any).block_id;
    const queryId = parseInt(blockId.replace('intake_assignee_', ''), 10);

    if (isNaN(queryId)) return;

    const userId = body.user.id;
    await queryService.assignQuery(queryId, selectedUser, userId);

    // Post clean confirmation with status buttons
    const q = await queryRepository.findById(queryId);
    if (q) {
      const blocks = buildQueryConfirmation(q, q.team_name);
      await notificationService.postInThread(
        q.slack_channel_id,
        q.slack_thread_ts,
        `${q.query_uid} — Assigned to <@${selectedUser}> · ${q.team_name || 'Unassigned'}`,
        blocks
      );

      // DM the assignee
      await notificationService.notifyAssignment(q);
    }

    console.log(`[Query ${queryId}] Assigned to ${selectedUser}`);
  });
}

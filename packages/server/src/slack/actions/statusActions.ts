import { slackApp } from '../../config/slack';
import { queryService } from '../../services/QueryService';
import { notificationService } from '../../services/NotificationService';
import { queryRepository } from '../../database/repositories/QueryRepository';
import { buildStatusUpdateBlock, buildSatisfactionBlock } from '../blocks/statusBlock';

export function registerStatusActions() {
  // Acknowledge
  slackApp.action('status_acknowledge', async ({ action, body, ack }) => {
    await ack();
    const queryId = parseInt((action as any).value, 10);
    const userId = body.user.id;

    try {
      await queryService.updateStatus(queryId, 'acknowledged', userId);
      const q = await queryRepository.findById(queryId);
      if (q) {
        const blocks = buildStatusUpdateBlock(q);
        await notificationService.postInThread(q.slack_channel_id, q.slack_thread_ts, `${q.query_uid} — Acknowledged by <@${userId}>`, blocks);
      }
    } catch (err: any) {
      console.error('Status update error:', err.message);
    }
  });

  // Start Work (in_progress)
  slackApp.action('status_in_progress', async ({ action, body, ack }) => {
    await ack();
    const queryId = parseInt((action as any).value, 10);
    const userId = body.user.id;

    try {
      await queryService.updateStatus(queryId, 'in_progress', userId);
      const q = await queryRepository.findById(queryId);
      if (q) {
        const blocks = buildStatusUpdateBlock(q);
        await notificationService.postInThread(q.slack_channel_id, q.slack_thread_ts, `${q.query_uid} — Work started by <@${userId}>`, blocks);
      }
    } catch (err: any) {
      console.error('Status update error:', err.message);
    }
  });

  // Blocked — open modal for reason
  slackApp.action('status_blocked', async ({ action, body, ack, client }) => {
    await ack();
    const queryId = (action as any).value;

    await client.views.open({
      trigger_id: (body as any).trigger_id,
      view: {
        type: 'modal',
        callback_id: 'blocked_modal',
        private_metadata: queryId,
        title: { type: 'plain_text', text: 'Mark as Blocked' },
        submit: { type: 'plain_text', text: 'Submit' },
        blocks: [
          {
            type: 'input',
            block_id: 'blocked_reason_block',
            element: {
              type: 'plain_text_input',
              action_id: 'blocked_reason_input',
              multiline: true,
              placeholder: { type: 'plain_text', text: 'Describe what is blocking progress…' },
            },
            label: { type: 'plain_text', text: 'Reason' },
          },
          {
            type: 'input',
            block_id: 'create_sub_query_block',
            optional: true,
            element: {
              type: 'users_select',
              action_id: 'sub_query_assignee',
              placeholder: { type: 'plain_text', text: 'Create dependency query for…' },
            },
            label: { type: 'plain_text', text: 'Create sub-query? (optional)' },
          },
        ],
      },
    });
  });

  // Blocked modal submission
  slackApp.view('blocked_modal', async ({ view, ack, body }) => {
    await ack();
    const queryId = parseInt(view.private_metadata, 10);
    const userId = body.user.id;
    const reason = view.state.values.blocked_reason_block.blocked_reason_input.value || 'No reason given';
    const subQueryAssignee = view.state.values.create_sub_query_block?.sub_query_assignee?.selected_user;

    try {
      await queryService.setBlocked(queryId, reason, userId);
      const q = await queryRepository.findById(queryId);
      if (q) {
        const blocks = buildStatusUpdateBlock(q);
        await notificationService.postInThread(q.slack_channel_id, q.slack_thread_ts, `${q.query_uid} — Blocked`, blocks);

        // Create sub-query if assignee selected
        if (subQueryAssignee) {
          const subQuery = await queryService.createQuery({
            slack_channel_id: q.slack_channel_id,
            slack_thread_ts: q.slack_thread_ts,
            slack_message_ts: q.slack_message_ts,
            requester_id: userId,
            description: `[Dependency for ${q.query_uid}] ${reason}`,
            parent_query_id: q.id,
          });

          await queryService.assignQuery(subQuery.id, subQueryAssignee, userId);
          const subQ = await queryRepository.findById(subQuery.id);
          if (subQ) {
            await notificationService.postInThread(
              q.slack_channel_id,
              q.slack_thread_ts,
              `*Sub-query created:* ${subQ.query_uid} — assigned to <@${subQueryAssignee}> (${subQ.team_name || 'Unassigned'})`
            );
            await notificationService.notifyAssignment(subQ);
          }
        }
      }
    } catch (err: any) {
      console.error('Blocked update error:', err.message);
    }
  });

  // Resolve
  slackApp.action('status_resolved', async ({ action, body, ack }) => {
    await ack();
    const queryId = parseInt((action as any).value, 10);
    const userId = body.user.id;

    try {
      await queryService.updateStatus(queryId, 'resolved', userId);
      const q = await queryRepository.findById(queryId);
      if (q) {
        // Post satisfaction rating prompt (single clean message)
        const satisfactionBlocks = buildSatisfactionBlock(queryId, q.query_uid);
        await notificationService.postInThread(
          q.slack_channel_id,
          q.slack_thread_ts,
          `${q.query_uid} — Resolved by <@${userId}>`,
          satisfactionBlocks
        );
      }
    } catch (err: any) {
      console.error('Status update error:', err.message);
    }
  });

  // Reopen
  slackApp.action('status_reopen', async ({ action, body, ack }) => {
    await ack();
    const queryId = parseInt((action as any).value, 10);
    const userId = body.user.id;

    try {
      await queryRepository.incrementReopen(queryId);
      const q = await queryRepository.findById(queryId);
      if (q) {
        const blocks = buildStatusUpdateBlock(q);
        await notificationService.postInThread(
          q.slack_channel_id,
          q.slack_thread_ts,
          `${q.query_uid} — Reopened by <@${userId}>`,
          blocks
        );
      }
    } catch (err: any) {
      console.error('Reopen error:', err.message);
    }
  });

  // Close
  slackApp.action('status_close', async ({ action, body, ack }) => {
    await ack();
    const queryId = parseInt((action as any).value, 10);
    const userId = body.user.id;

    try {
      await queryService.updateStatus(queryId, 'closed', userId);
      const q = await queryRepository.findById(queryId);
      if (q) {
        const blocks = buildStatusUpdateBlock(q);
        await notificationService.postInThread(
          q.slack_channel_id,
          q.slack_thread_ts,
          `${q.query_uid} — Closed by <@${userId}>`,
          blocks
        );
      }
    } catch (err: any) {
      console.error('Close error:', err.message);
    }
  });

  // Satisfaction rating (rate_1 through rate_5)
  for (let i = 1; i <= 5; i++) {
    slackApp.action(`rate_${i}`, async ({ action, body, ack }) => {
      await ack();
      const [queryIdStr] = ((action as any).value || '').split('_');
      const queryId = parseInt(queryIdStr, 10);

      try {
        const updated = await queryService.rateSatisfaction(queryId, i);
        const blocks = buildStatusUpdateBlock(updated);
        await notificationService.postInThread(
          updated.slack_channel_id,
          updated.slack_thread_ts,
          `${updated.query_uid} — Rated ${'★'.repeat(i)}${'☆'.repeat(5 - i)} and closed.`,
          blocks
        );
      } catch (err: any) {
        console.error('Rating error:', err.message);
      }
    });
  }
}

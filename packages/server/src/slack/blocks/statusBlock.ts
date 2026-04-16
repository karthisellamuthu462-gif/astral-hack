import { QueryRecord } from '../../database/repositories/QueryRepository';
import { STATUS_LABELS, PRIORITY_LABELS } from '../../utils/constants';

const STATUS_EMOJI: Record<string, string> = {
  new: ':large_blue_circle:',
  acknowledged: ':eyes:',
  in_progress: ':hammer_and_wrench:',
  blocked: ':red_circle:',
  resolved: ':white_check_mark:',
  closed: ':lock:',
};

export function buildStatusUpdateBlock(q: QueryRecord, jiraKey?: string) {
  const emoji = STATUS_EMOJI[q.status] || ':grey_question:';
  const assignee = q.assignee_id ? `<@${q.assignee_id}>` : '_Unassigned_';
  const priority = PRIORITY_LABELS[q.priority] || q.priority;
  const status = STATUS_LABELS[q.status] || q.status;

  const fields = [
    { type: 'mrkdwn' as const, text: `*Status*\n${emoji} ${status}` },
    { type: 'mrkdwn' as const, text: `*Priority*\n${priority}` },
    { type: 'mrkdwn' as const, text: `*Assignee*\n${assignee}` },
    { type: 'mrkdwn' as const, text: `*Team*\n${q.team_name || 'Unassigned'}` },
  ];

  if (jiraKey) {
    fields.push({ type: 'mrkdwn' as const, text: `*Jira*\n${jiraKey}` });
  }

  if (q.blocked_reason) {
    fields.push({ type: 'mrkdwn' as const, text: `*Blocked Reason*\n${q.blocked_reason}` });
  }

  const blocks: any[] = [
    {
      type: 'header',
      text: { type: 'plain_text', text: `${q.query_uid}  ·  ${status}` },
    },
    {
      type: 'section',
      fields,
    },
  ];

  // Add action buttons only if not closed
  if (q.status !== 'closed') {
    const buttons: any[] = [];

    if (q.status === 'new') {
      buttons.push({
        type: 'button',
        action_id: 'status_acknowledge',
        text: { type: 'plain_text', text: 'Acknowledge' },
        value: String(q.id),
        style: 'primary',
      });
    }

    if (['new', 'acknowledged', 'blocked'].includes(q.status)) {
      buttons.push({
        type: 'button',
        action_id: 'status_in_progress',
        text: { type: 'plain_text', text: 'Start Work' },
        value: String(q.id),
      });
    }

    if (['acknowledged', 'in_progress'].includes(q.status)) {
      buttons.push({
        type: 'button',
        action_id: 'status_blocked',
        text: { type: 'plain_text', text: 'Blocked' },
        value: String(q.id),
        style: 'danger',
      });
    }

    if (['in_progress', 'blocked', 'acknowledged'].includes(q.status)) {
      buttons.push({
        type: 'button',
        action_id: 'status_resolved',
        text: { type: 'plain_text', text: 'Resolve' },
        value: String(q.id),
      });
    }

    if (q.status === 'resolved') {
      buttons.push(
        {
          type: 'button',
          action_id: 'status_reopen',
          text: { type: 'plain_text', text: 'Reopen' },
          value: String(q.id),
          style: 'danger',
        },
        {
          type: 'button',
          action_id: 'status_close',
          text: { type: 'plain_text', text: 'Close' },
          value: String(q.id),
          style: 'primary',
        },
      );
    }

    if (buttons.length > 0) {
      blocks.push({ type: 'divider' });
      blocks.push({
        type: 'actions',
        block_id: `status_update_${q.id}_${Date.now()}`,
        elements: buttons,
      });
    }
  }

  return blocks;
}

export function buildSatisfactionBlock(queryId: number, queryUid: string) {
  return [
    {
      type: 'header',
      text: { type: 'plain_text', text: `${queryUid}  ·  Resolved` },
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: 'How satisfied are you with the resolution?',
      },
    },
    {
      type: 'actions',
      block_id: `satisfaction_${queryId}_${Date.now()}`,
      elements: [1, 2, 3, 4, 5].map((n) => ({
        type: 'button',
        action_id: `rate_${n}`,
        text: { type: 'plain_text', text: `${'★'.repeat(n)}${'☆'.repeat(5 - n)}` },
        value: `${queryId}_${n}`,
      })),
    },
  ];
}

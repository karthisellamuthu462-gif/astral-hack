import { QueryRecord } from '../../database/repositories/QueryRepository';
import { PRIORITY_LABELS, STATUS_LABELS } from '../../utils/constants';

export function buildIntakeBlock(queryUid: string, queryId: number) {
  return [
    {
      type: 'header',
      text: { type: 'plain_text', text: `${queryUid}  ·  New Query` },
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: 'Please set the *priority* and *assignee* to begin tracking this query.',
      },
    },
    { type: 'divider' },
    {
      type: 'section',
      text: { type: 'mrkdwn', text: '*Priority*' },
      accessory: {
        type: 'static_select',
        action_id: 'select_priority',
        placeholder: { type: 'plain_text', text: 'Select priority' },
        options: [
          { text: { type: 'plain_text', text: 'P0 — Critical' }, value: 'P0' },
          { text: { type: 'plain_text', text: 'P1 — High' }, value: 'P1' },
          { text: { type: 'plain_text', text: 'P2 — Medium' }, value: 'P2' },
          { text: { type: 'plain_text', text: 'P3 — Low' }, value: 'P3' },
        ],
      },
      block_id: `intake_priority_${queryId}`,
    },
    {
      type: 'section',
      text: { type: 'mrkdwn', text: '*Assignee*' },
      accessory: {
        type: 'users_select',
        action_id: 'select_assignee',
        placeholder: { type: 'plain_text', text: 'Assign to…' },
      },
      block_id: `intake_assignee_${queryId}`,
    },
    { type: 'divider' },
    {
      type: 'actions',
      block_id: `intake_jira_${queryId}`,
      elements: [
        {
          type: 'button',
          action_id: 'create_jira_ticket',
          text: { type: 'plain_text', text: 'Create Jira Ticket' },
          value: String(queryId),
          style: 'primary',
        },
        {
          type: 'button',
          action_id: 'skip_jira',
          text: { type: 'plain_text', text: 'Skip Jira' },
          value: String(queryId),
        },
      ],
    },
  ];
}

export function buildQueryConfirmation(q: QueryRecord, teamName?: string) {
  const assignee = q.assignee_id ? `<@${q.assignee_id}>` : '_Unassigned_';
  const team = teamName || 'Unassigned';
  const priority = PRIORITY_LABELS[q.priority] || q.priority;

  return [
    {
      type: 'header',
      text: { type: 'plain_text', text: `${q.query_uid}  ·  Tracking Started` },
    },
    {
      type: 'section',
      fields: [
        { type: 'mrkdwn', text: `*Priority*\n${priority}` },
        { type: 'mrkdwn', text: `*Status*\n${STATUS_LABELS[q.status] || q.status}` },
        { type: 'mrkdwn', text: `*Assignee*\n${assignee}` },
        { type: 'mrkdwn', text: `*Team*\n${team}` },
      ],
    },
    { type: 'divider' },
    {
      type: 'actions',
      block_id: `status_actions_${q.id}_${Date.now()}`,
      elements: [
        {
          type: 'button',
          action_id: 'status_acknowledge',
          text: { type: 'plain_text', text: 'Acknowledge' },
          value: String(q.id),
          style: 'primary',
        },
        {
          type: 'button',
          action_id: 'status_in_progress',
          text: { type: 'plain_text', text: 'Start Work' },
          value: String(q.id),
        },
        {
          type: 'button',
          action_id: 'status_blocked',
          text: { type: 'plain_text', text: 'Blocked' },
          value: String(q.id),
          style: 'danger',
        },
        {
          type: 'button',
          action_id: 'status_resolved',
          text: { type: 'plain_text', text: 'Resolve' },
          value: String(q.id),
        },
      ],
    },
  ];
}

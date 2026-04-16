export const QUERY_STATUSES = {
  NEW: 'new',
  ACKNOWLEDGED: 'acknowledged',
  IN_PROGRESS: 'in_progress',
  BLOCKED: 'blocked',
  RESOLVED: 'resolved',
  CLOSED: 'closed',
} as const;

export type QueryStatus = typeof QUERY_STATUSES[keyof typeof QUERY_STATUSES];

export const PRIORITIES = {
  P0: 'P0',
  P1: 'P1',
  P2: 'P2',
  P3: 'P3',
} as const;

export type Priority = typeof PRIORITIES[keyof typeof PRIORITIES];

export const SLA_DEFAULTS: Record<string, { firstResponseMinutes: number; resolutionMinutes: number; reminderIntervalMinutes: number }> = {
  P0: { firstResponseMinutes: 15, resolutionMinutes: 240, reminderIntervalMinutes: 120 },
  P1: { firstResponseMinutes: 60, resolutionMinutes: 1440, reminderIntervalMinutes: 240 },
  P2: { firstResponseMinutes: 240, resolutionMinutes: 4320, reminderIntervalMinutes: 1440 },
  P3: { firstResponseMinutes: 1440, resolutionMinutes: 10080, reminderIntervalMinutes: 2880 },
};

// Valid status transitions
export const VALID_TRANSITIONS: Record<string, string[]> = {
  new: ['acknowledged', 'in_progress', 'blocked', 'resolved', 'closed'],
  acknowledged: ['in_progress', 'blocked', 'resolved', 'closed'],
  in_progress: ['blocked', 'resolved', 'closed'],
  blocked: ['in_progress', 'resolved', 'closed'],
  resolved: ['closed', 'in_progress'], // reopen goes back to in_progress
  closed: ['in_progress'], // reopen
};

export const STATUS_LABELS: Record<string, string> = {
  new: 'New',
  acknowledged: 'Acknowledged',
  in_progress: 'In Progress',
  blocked: 'Blocked',
  resolved: 'Resolved',
  closed: 'Closed',
};

export const PRIORITY_LABELS: Record<string, string> = {
  P0: 'P0 - Critical',
  P1: 'P1 - High',
  P2: 'P2 - Medium',
  P3: 'P3 - Low',
};

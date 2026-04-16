import { query } from '../../config/database';

export interface QueryRecord {
  id: number;
  query_uid: string;
  parent_query_id: number | null;
  slack_channel_id: string;
  slack_thread_ts: string;
  slack_message_ts: string;
  requester_id: string;
  assignee_id: string | null;
  team_id: number | null;
  priority: string;
  status: string;
  description: string | null;
  blocked_reason: string | null;
  satisfaction: number | null;
  reopen_count: number;
  reassign_count: number;
  created_at: Date;
  acknowledged_at: Date | null;
  first_response_at: Date | null;
  resolved_at: Date | null;
  closed_at: Date | null;
  sla_first_resp_breached: boolean;
  sla_resolution_breached: boolean;
  // Joined fields
  team_name?: string;
  assignee_name?: string;
  requester_name?: string;
  jira_key?: string;
  jira_status?: string;
  jira_board_column?: string;
  sub_query_count?: number;
}

export class QueryRepository {
  async create(data: {
    slack_channel_id: string;
    slack_thread_ts: string;
    slack_message_ts: string;
    requester_id: string;
    description: string;
    parent_query_id?: number;
  }): Promise<QueryRecord> {
    // Get next ID by counting existing queries
    const countResult = await query("SELECT COALESCE(MAX(id), 0) + 1 as next_id FROM queries");
    const nextId = countResult.rows[0].next_id;
    const queryUid = `QRY-${String(nextId).padStart(4, '0')}`;

    await query(
      `INSERT INTO queries (query_uid, slack_channel_id, slack_thread_ts, slack_message_ts, requester_id, description, parent_query_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [queryUid, data.slack_channel_id, data.slack_thread_ts, data.slack_message_ts, data.requester_id, data.description, data.parent_query_id || null]
    );

    // Fetch the inserted record
    const result = await query(`SELECT * FROM queries WHERE query_uid = $1`, [queryUid]);
    return result.rows[0];
  }

  async findById(id: number): Promise<QueryRecord | null> {
    const result = await query(
      `SELECT q.*, t.name as team_name
       FROM queries q
       LEFT JOIN teams t ON q.team_id = t.id
       WHERE q.id = $1`,
      [id]
    );
    return result.rows[0] || null;
  }

  async findByUid(uid: string): Promise<QueryRecord | null> {
    const result = await query(
      `SELECT q.*, t.name as team_name
       FROM queries q
       LEFT JOIN teams t ON q.team_id = t.id
       WHERE q.query_uid = $1`,
      [uid]
    );
    return result.rows[0] || null;
  }

  async findByThread(channelId: string, threadTs: string): Promise<QueryRecord | null> {
    const result = await query(
      `SELECT q.*, t.name as team_name
       FROM queries q
       LEFT JOIN teams t ON q.team_id = t.id
       WHERE q.slack_channel_id = $1 AND q.slack_thread_ts = $2 AND q.parent_query_id IS NULL
       ORDER BY q.created_at DESC LIMIT 1`,
      [channelId, threadTs]
    );
    return result.rows[0] || null;
  }

  async updateStatus(id: number, status: string, extra?: Record<string, any>): Promise<QueryRecord> {
    const now = new Date().toISOString();
    const sets: string[] = ['status = ?'];
    const params: any[] = [status];

    if (status === 'acknowledged' || status === 'in_progress') {
      sets.push(`first_response_at = COALESCE(first_response_at, ?)`);
      params.push(now);
      sets.push(`acknowledged_at = COALESCE(acknowledged_at, ?)`);
      params.push(now);
    }
    if (status === 'resolved') {
      sets.push(`resolved_at = ?`);
      params.push(now);
    }
    if (status === 'closed') {
      sets.push(`closed_at = ?`);
      params.push(now);
    }
    if (extra?.blocked_reason) {
      sets.push(`blocked_reason = ?`);
      params.push(extra.blocked_reason);
    }
    if (extra?.satisfaction !== undefined) {
      sets.push(`satisfaction = ?`);
      params.push(extra.satisfaction);
    }

    params.push(id);

    const { db } = require('../../config/database');
    db.prepare(`UPDATE queries SET ${sets.join(', ')} WHERE id = ?`).run(...params);

    const result = await this.findById(id);
    return result!;
  }

  async updateAssignee(id: number, assigneeId: string, teamId: number): Promise<QueryRecord> {
    const { db } = require('../../config/database');
    db.prepare(`UPDATE queries SET assignee_id = ?, team_id = ?, reassign_count = reassign_count + 1 WHERE id = ?`).run(assigneeId, teamId, id);
    return (await this.findById(id))!;
  }

  async setAssignee(id: number, assigneeId: string, teamId: number): Promise<QueryRecord> {
    const { db } = require('../../config/database');
    db.prepare(`UPDATE queries SET assignee_id = ?, team_id = ? WHERE id = ?`).run(assigneeId, teamId, id);
    return (await this.findById(id))!;
  }

  async updatePriority(id: number, priority: string): Promise<QueryRecord> {
    const { db } = require('../../config/database');
    db.prepare(`UPDATE queries SET priority = ? WHERE id = ?`).run(priority, id);
    return (await this.findById(id))!;
  }

  async setJiraTicketId(id: number, jiraTicketId: number): Promise<void> {
    const { db } = require('../../config/database');
    db.prepare(`UPDATE queries SET jira_ticket_id = ? WHERE id = ?`).run(jiraTicketId, id);
  }

  async findOpen(): Promise<QueryRecord[]> {
    const result = await query(
      `SELECT q.*, t.name as team_name
       FROM queries q
       LEFT JOIN teams t ON q.team_id = t.id
       WHERE q.status NOT IN ('resolved', 'closed')
       ORDER BY q.created_at DESC`
    );
    return result.rows;
  }

  async findAll(filters?: {
    status?: string;
    team_id?: number;
    priority?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ rows: QueryRecord[]; total: number }> {
    const conditions: string[] = [];
    const params: any[] = [];
    let paramIdx = 1;

    if (filters?.status) {
      conditions.push(`q.status = $${paramIdx}`);
      params.push(filters.status);
      paramIdx++;
    }
    if (filters?.team_id) {
      conditions.push(`q.team_id = $${paramIdx}`);
      params.push(filters.team_id);
      paramIdx++;
    }
    if (filters?.priority) {
      conditions.push(`q.priority = $${paramIdx}`);
      params.push(filters.priority);
      paramIdx++;
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const limit = filters?.limit || 50;
    const offset = filters?.offset || 0;

    const countResult = await query(`SELECT COUNT(*) as count FROM queries q ${where}`, params);
    const total = parseInt(countResult.rows[0].count, 10);

    const dataResult = await query(
      `SELECT q.*, t.name as team_name
       FROM queries q
       LEFT JOIN teams t ON q.team_id = t.id
       ${where}
       ORDER BY q.created_at DESC
       LIMIT ${limit} OFFSET ${offset}`,
      params
    );

    return { rows: dataResult.rows, total };
  }

  async findSubQueries(parentId: number): Promise<QueryRecord[]> {
    const result = await query(
      `SELECT q.*, t.name as team_name
       FROM queries q
       LEFT JOIN teams t ON q.team_id = t.id
       WHERE q.parent_query_id = $1
       ORDER BY q.created_at ASC`,
      [parentId]
    );
    return result.rows;
  }

  async incrementReopen(id: number): Promise<void> {
    const { db } = require('../../config/database');
    db.prepare(`UPDATE queries SET reopen_count = reopen_count + 1, status = 'in_progress', resolved_at = NULL WHERE id = ?`).run(id);
  }
}

export const queryRepository = new QueryRepository();

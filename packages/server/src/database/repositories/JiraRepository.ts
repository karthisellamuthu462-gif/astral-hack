import { db } from '../../config/database';

export interface JiraTicketRecord {
  id: number;
  query_id: number;
  jira_key: string;
  jira_url: string | null;
  jira_project: string | null;
  jira_status: string | null;
  jira_board_column: string | null;
  jira_board_id: number | null;
  parent_jira_key: string | null;
  is_sub_ticket: boolean;
  sub_ticket_count: number;
  sub_tickets_done: number;
  last_status_change_at: string | null;
  last_synced_at: string;
  created_at: string;
}

export class JiraRepository {
  create(data: {
    query_id: number;
    jira_key: string;
    jira_url: string;
    jira_project: string;
    jira_status?: string;
  }): JiraTicketRecord {
    db.prepare(
      `INSERT INTO jira_tickets (query_id, jira_key, jira_url, jira_project, jira_status)
       VALUES (?, ?, ?, ?, ?)`
    ).run(data.query_id, data.jira_key, data.jira_url, data.jira_project, data.jira_status || 'To Do');

    return db.prepare('SELECT * FROM jira_tickets WHERE query_id = ?').get(data.query_id) as JiraTicketRecord;
  }

  findByQueryId(queryId: number): JiraTicketRecord | undefined {
    return db.prepare('SELECT * FROM jira_tickets WHERE query_id = ?').get(queryId) as JiraTicketRecord | undefined;
  }

  findByJiraKey(jiraKey: string): JiraTicketRecord | undefined {
    return db.prepare('SELECT * FROM jira_tickets WHERE jira_key = ?').get(jiraKey) as JiraTicketRecord | undefined;
  }

  findAll(): JiraTicketRecord[] {
    return db.prepare('SELECT * FROM jira_tickets ORDER BY created_at DESC').all() as JiraTicketRecord[];
  }

  findActive(): JiraTicketRecord[] {
    return db.prepare(
      `SELECT jt.* FROM jira_tickets jt
       JOIN queries q ON jt.query_id = q.id
       WHERE q.status NOT IN ('closed')
       ORDER BY jt.created_at DESC`
    ).all() as JiraTicketRecord[];
  }

  updateStatus(id: number, status: string, boardColumn?: string): void {
    const now = new Date().toISOString();
    db.prepare(
      `UPDATE jira_tickets SET jira_status = ?, jira_board_column = COALESCE(?, jira_board_column), last_status_change_at = ?, last_synced_at = ? WHERE id = ?`
    ).run(status, boardColumn || null, now, now, id);
  }

  updateSubTickets(id: number, count: number, done: number): void {
    db.prepare(`UPDATE jira_tickets SET sub_ticket_count = ?, sub_tickets_done = ? WHERE id = ?`).run(count, done, id);
  }

  recordColumnChange(jiraTicketId: number, oldColumn: string | null, newColumn: string): void {
    db.prepare(
      `INSERT INTO jira_column_history (jira_ticket_id, old_column, new_column) VALUES (?, ?, ?)`
    ).run(jiraTicketId, oldColumn, newColumn);
  }

  getColumnHistory(jiraTicketId: number): any[] {
    return db.prepare('SELECT * FROM jira_column_history WHERE jira_ticket_id = ? ORDER BY changed_at ASC').all(jiraTicketId);
  }
}

export const jiraRepository = new JiraRepository();

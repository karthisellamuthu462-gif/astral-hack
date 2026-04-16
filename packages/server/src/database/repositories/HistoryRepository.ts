import { query } from '../../config/database';

export interface HistoryRecord {
  id: number;
  query_id: number;
  event_type: string;
  old_value: string | null;
  new_value: string | null;
  changed_by: string | null;
  note: string | null;
  created_at: Date;
}

export class HistoryRepository {
  async create(data: {
    query_id: number;
    event_type: string;
    old_value?: string;
    new_value?: string;
    changed_by?: string;
    note?: string;
  }): Promise<HistoryRecord> {
    const result = await query(
      `INSERT INTO query_history (query_id, event_type, old_value, new_value, changed_by, note)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [data.query_id, data.event_type, data.old_value || null, data.new_value || null, data.changed_by || null, data.note || null]
    );
    return result.rows[0];
  }

  async findByQueryId(queryId: number): Promise<HistoryRecord[]> {
    const result = await query(
      'SELECT * FROM query_history WHERE query_id = $1 ORDER BY created_at ASC',
      [queryId]
    );
    return result.rows;
  }
}

export const historyRepository = new HistoryRepository();

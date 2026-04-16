import { db } from '../../config/database';

export class AnalyticsRepository {
  getOverview() {
    const total = (db.prepare('SELECT COUNT(*) as count FROM queries').get() as any).count;
    const open = (db.prepare("SELECT COUNT(*) as count FROM queries WHERE status NOT IN ('resolved', 'closed')").get() as any).count;
    const resolved = (db.prepare("SELECT COUNT(*) as count FROM queries WHERE status = 'resolved'").get() as any).count;
    const closed = (db.prepare("SELECT COUNT(*) as count FROM queries WHERE status = 'closed'").get() as any).count;
    const blocked = (db.prepare("SELECT COUNT(*) as count FROM queries WHERE status = 'blocked'").get() as any).count;

    const byStatus = db.prepare(
      `SELECT status, COUNT(*) as count FROM queries GROUP BY status ORDER BY count DESC`
    ).all();

    const byPriority = db.prepare(
      `SELECT priority, COUNT(*) as count FROM queries GROUP BY priority ORDER BY priority`
    ).all();

    const byTeam = db.prepare(
      `SELECT t.name as team_name, COUNT(*) as count
       FROM queries q
       LEFT JOIN teams t ON q.team_id = t.id
       GROUP BY q.team_id
       ORDER BY count DESC`
    ).all();

    const avgSatisfaction = (db.prepare(
      'SELECT AVG(satisfaction) as avg FROM queries WHERE satisfaction IS NOT NULL'
    ).get() as any).avg;

    const slaFirstRespBreached = (db.prepare(
      'SELECT COUNT(*) as count FROM queries WHERE sla_first_resp_breached = 1'
    ).get() as any).count;

    const slaResolutionBreached = (db.prepare(
      'SELECT COUNT(*) as count FROM queries WHERE sla_resolution_breached = 1'
    ).get() as any).count;

    return {
      total, open, resolved, closed, blocked,
      byStatus, byPriority, byTeam,
      avgSatisfaction: avgSatisfaction ? Math.round(avgSatisfaction * 10) / 10 : null,
      slaBreaches: { firstResponse: slaFirstRespBreached, resolution: slaResolutionBreached },
    };
  }

  getTeamMetrics() {
    return db.prepare(`
      SELECT
        t.id as team_id,
        t.name as team_name,
        COUNT(q.id) as total_queries,
        SUM(CASE WHEN q.status NOT IN ('resolved', 'closed') THEN 1 ELSE 0 END) as open_queries,
        SUM(CASE WHEN q.status = 'blocked' THEN 1 ELSE 0 END) as blocked_queries,
        SUM(CASE WHEN q.status IN ('resolved', 'closed') THEN 1 ELSE 0 END) as resolved_queries,
        AVG(CASE WHEN q.first_response_at IS NOT NULL
          THEN (julianday(q.first_response_at) - julianday(q.created_at)) * 24 * 60
          ELSE NULL END) as avg_first_response_minutes,
        AVG(CASE WHEN q.resolved_at IS NOT NULL
          THEN (julianday(q.resolved_at) - julianday(q.created_at)) * 24 * 60
          ELSE NULL END) as avg_resolution_minutes,
        AVG(q.satisfaction) as avg_satisfaction,
        SUM(q.reopen_count) as total_reopens,
        SUM(q.reassign_count) as total_reassignments,
        SUM(CASE WHEN q.sla_first_resp_breached = 1 THEN 1 ELSE 0 END) as sla_first_resp_breaches,
        SUM(CASE WHEN q.sla_resolution_breached = 1 THEN 1 ELSE 0 END) as sla_resolution_breaches
      FROM teams t
      LEFT JOIN queries q ON t.id = q.team_id
      GROUP BY t.id
      ORDER BY total_queries DESC
    `).all();
  }

  getTeamDetail(teamId: number) {
    const team = db.prepare('SELECT * FROM teams WHERE id = ?').get(teamId);
    const metrics = db.prepare(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status NOT IN ('resolved', 'closed') THEN 1 ELSE 0 END) as open,
        SUM(CASE WHEN status = 'blocked' THEN 1 ELSE 0 END) as blocked,
        AVG(satisfaction) as avg_satisfaction
      FROM queries WHERE team_id = ?
    `).get(teamId);

    const assigneeWorkload = db.prepare(`
      SELECT assignee_id, COUNT(*) as count,
        SUM(CASE WHEN status NOT IN ('resolved', 'closed') THEN 1 ELSE 0 END) as open_count
      FROM queries WHERE team_id = ? AND assignee_id IS NOT NULL
      GROUP BY assignee_id
      ORDER BY count DESC
    `).all(teamId);

    const recentQueries = db.prepare(`
      SELECT q.*, t.name as team_name FROM queries q
      LEFT JOIN teams t ON q.team_id = t.id
      WHERE q.team_id = ?
      ORDER BY q.created_at DESC LIMIT 20
    `).all(teamId);

    return { team, metrics, assigneeWorkload, recentQueries };
  }

  getQueryPipeline() {
    return db.prepare(`
      SELECT q.*, t.name as team_name,
        jt.jira_key, jt.jira_status, jt.jira_board_column
      FROM queries q
      LEFT JOIN teams t ON q.team_id = t.id
      LEFT JOIN jira_tickets jt ON q.jira_ticket_id = jt.id
      WHERE q.status NOT IN ('closed')
      ORDER BY
        CASE q.priority
          WHEN 'P0' THEN 1
          WHEN 'P1' THEN 2
          WHEN 'P2' THEN 3
          WHEN 'P3' THEN 4
        END,
        q.created_at ASC
    `).all();
  }

  getTrends(days: number = 30) {
    return db.prepare(`
      SELECT
        date(created_at) as date,
        COUNT(*) as created,
        SUM(CASE WHEN status IN ('resolved', 'closed') THEN 1 ELSE 0 END) as resolved
      FROM queries
      WHERE created_at >= datetime('now', '-${days} days')
      GROUP BY date(created_at)
      ORDER BY date
    `).all();
  }

  getDependencyGraph() {
    return db.prepare(`
      SELECT
        requester_team.name as from_team,
        assignee_team.name as to_team,
        COUNT(*) as query_count
      FROM queries q
      JOIN team_members rm ON q.requester_id = rm.slack_user_id
      JOIN teams requester_team ON rm.team_id = requester_team.id
      JOIN teams assignee_team ON q.team_id = assignee_team.id
      WHERE requester_team.id != assignee_team.id
      GROUP BY requester_team.id, assignee_team.id
      ORDER BY query_count DESC
    `).all();
  }

  getSLACompliance() {
    const total = (db.prepare("SELECT COUNT(*) as c FROM queries WHERE status IN ('resolved', 'closed')").get() as any).c;
    const firstRespBreached = (db.prepare("SELECT COUNT(*) as c FROM queries WHERE sla_first_resp_breached = 1").get() as any).c;
    const resolutionBreached = (db.prepare("SELECT COUNT(*) as c FROM queries WHERE sla_resolution_breached = 1").get() as any).c;

    const byPriority = db.prepare(`
      SELECT
        priority,
        COUNT(*) as total,
        SUM(CASE WHEN sla_first_resp_breached = 1 THEN 1 ELSE 0 END) as first_resp_breaches,
        SUM(CASE WHEN sla_resolution_breached = 1 THEN 1 ELSE 0 END) as resolution_breaches
      FROM queries
      GROUP BY priority
      ORDER BY priority
    `).all().map((row: any) => ({
      ...row,
      first_resp_compliance: row.total > 0 ? ((row.total - row.first_resp_breaches) / row.total) * 100 : 100,
      resolution_compliance: row.total > 0 ? ((row.total - row.resolution_breaches) / row.total) * 100 : 100,
    }));

    const byTeam = db.prepare(`
      SELECT
        t.name as team_name,
        COUNT(q.id) as total,
        SUM(CASE WHEN q.sla_first_resp_breached = 1 THEN 1 ELSE 0 END) as first_resp_breaches,
        SUM(CASE WHEN q.sla_resolution_breached = 1 THEN 1 ELSE 0 END) as resolution_breaches
      FROM teams t
      LEFT JOIN queries q ON t.id = q.team_id
      GROUP BY t.id
      ORDER BY total DESC
    `).all();

    return {
      overall: {
        total,
        first_resp_breaches: firstRespBreached,
        resolution_breaches: resolutionBreached,
        first_resp_compliance: total > 0 ? Math.round(((total - firstRespBreached) / total) * 100) : 100,
        resolution_compliance: total > 0 ? Math.round(((total - resolutionBreached) / total) * 100) : 100,
      },
      byPriority,
      byTeam,
    };
  }
}

export const analyticsRepository = new AnalyticsRepository();

import { db } from '../config/database';
import '../config/env';

function seed() {
  console.log('Seeding demo data...');

  // Clear existing data
  db.exec('DELETE FROM query_history');
  db.exec('DELETE FROM jira_column_history');
  db.exec('DELETE FROM jira_tickets');
  db.exec('DELETE FROM queries');

  const teams = db.prepare('SELECT * FROM teams').all() as any[];
  const teamIds = teams.map(t => t.id);
  const teamNames = teams.map(t => t.name);

  const statuses = ['new', 'acknowledged', 'in_progress', 'blocked', 'resolved', 'closed'];
  const priorities = ['P0', 'P1', 'P2', 'P3'];
  const users = ['U001', 'U002', 'U003', 'U004', 'U005', 'U006', 'U007', 'U008'];

  const descriptions = [
    'API endpoint returning 500 errors intermittently',
    'Need access to production database for debugging',
    'Deploy new microservice to staging environment',
    'Login page CSS broken on mobile devices',
    'Set up CI/CD pipeline for new repository',
    'Data pipeline failing for daily analytics report',
    'Memory leak in payment processing service',
    'Need new S3 bucket with proper IAM roles',
    'Fix broken unit tests in auth module',
    'Add rate limiting to public API endpoints',
    'Database migration script failing in staging',
    'SSL certificate expiring in 3 days',
    'Need to scale up Redis cluster for peak traffic',
    'Search feature returning incorrect results',
    'Integrate new payment provider SDK',
    'App crashes on Android 12 devices',
    'Performance regression after last deployment',
    'Need VPN access for remote debugging',
    'Kubernetes pods OOMKilled frequently',
    'GraphQL schema needs to support new field types',
    'CDN cache invalidation not working properly',
    'Need database index optimization for slow queries',
    'Mobile app push notifications not delivered',
    'Webhook endpoint timeout issues',
    'Need to set up monitoring alerts for new service',
    'Build failing due to dependency conflicts',
    'User data export compliance request',
    'WebSocket connections dropping under load',
    'Need to migrate from Redis 5 to Redis 7',
    'Dashboard charts not rendering in Safari',
  ];

  const now = new Date();

  for (let i = 0; i < 80; i++) {
    const daysAgo = Math.floor(Math.random() * 30);
    const hoursAgo = Math.floor(Math.random() * 24);
    const createdAt = new Date(now.getTime() - daysAgo * 86400000 - hoursAgo * 3600000);

    const teamIdx = Math.floor(Math.random() * teamIds.length);
    const priority = priorities[Math.floor(Math.random() * priorities.length)];
    const requester = users[Math.floor(Math.random() * users.length)];
    const assignee = users[Math.floor(Math.random() * users.length)];
    const desc = descriptions[Math.floor(Math.random() * descriptions.length)];

    // Weighted status: more resolved/closed for older, more new/in_progress for recent
    let status: string;
    if (daysAgo > 14) {
      status = Math.random() < 0.8 ? (Math.random() < 0.5 ? 'resolved' : 'closed') : 'in_progress';
    } else if (daysAgo > 7) {
      const r = Math.random();
      if (r < 0.4) status = 'resolved';
      else if (r < 0.55) status = 'closed';
      else if (r < 0.75) status = 'in_progress';
      else if (r < 0.85) status = 'blocked';
      else status = 'acknowledged';
    } else {
      const r = Math.random();
      if (r < 0.2) status = 'new';
      else if (r < 0.35) status = 'acknowledged';
      else if (r < 0.55) status = 'in_progress';
      else if (r < 0.7) status = 'blocked';
      else if (r < 0.85) status = 'resolved';
      else status = 'closed';
    }

    const queryUid = `QRY-${String(i + 1).padStart(4, '0')}`;

    // Calculate response and resolution times
    let firstResponseAt = null;
    let acknowledgedAt = null;
    let resolvedAt = null;
    let closedAt = null;
    let satisfaction = null;
    let reopenCount = 0;
    let reassignCount = 0;
    let slaFirstBreached = 0;
    let slaResBreached = 0;

    if (['acknowledged', 'in_progress', 'blocked', 'resolved', 'closed'].includes(status)) {
      const respMinutes = Math.floor(Math.random() * 300) + 5;
      firstResponseAt = new Date(createdAt.getTime() + respMinutes * 60000).toISOString();
      acknowledgedAt = firstResponseAt;

      // Check SLA breach
      const slaThresholds: Record<string, number> = { P0: 15, P1: 60, P2: 240, P3: 1440 };
      if (respMinutes > (slaThresholds[priority] || 240)) {
        slaFirstBreached = 1;
      }
    }

    if (['resolved', 'closed'].includes(status)) {
      const resMinutes = Math.floor(Math.random() * 5000) + 30;
      resolvedAt = new Date(createdAt.getTime() + resMinutes * 60000).toISOString();
      satisfaction = Math.floor(Math.random() * 3) + 3; // 3-5

      const slaResThresholds: Record<string, number> = { P0: 240, P1: 1440, P2: 4320, P3: 10080 };
      if (resMinutes > (slaResThresholds[priority] || 4320)) {
        slaResBreached = 1;
      }
    }

    if (status === 'closed') {
      closedAt = resolvedAt ? new Date(new Date(resolvedAt).getTime() + 3600000).toISOString() : new Date().toISOString();
    }

    if (Math.random() < 0.15) reopenCount = Math.floor(Math.random() * 3) + 1;
    if (Math.random() < 0.2) reassignCount = Math.floor(Math.random() * 2) + 1;

    const blockedReason = status === 'blocked' ?
      ['Waiting for DevOps team', 'Need DB access', 'Dependency on external API', 'Waiting for approval'][Math.floor(Math.random() * 4)]
      : null;

    db.prepare(`
      INSERT INTO queries (query_uid, slack_channel_id, slack_thread_ts, slack_message_ts, requester_id, assignee_id, team_id, priority, status, description, blocked_reason, satisfaction, reopen_count, reassign_count, created_at, acknowledged_at, first_response_at, resolved_at, closed_at, sla_first_resp_breached, sla_resolution_breached)
      VALUES (?, 'C0ATKTC6L4C', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      queryUid,
      `${Math.floor(createdAt.getTime() / 1000)}.000100`,
      `${Math.floor(createdAt.getTime() / 1000)}.000100`,
      requester, assignee, teamIds[teamIdx], priority, status, desc, blockedReason,
      satisfaction, reopenCount, reassignCount,
      createdAt.toISOString(), acknowledgedAt, firstResponseAt, resolvedAt, closedAt,
      slaFirstBreached, slaResBreached
    );

    // Add some Jira tickets (60% of queries)
    if (Math.random() < 0.6) {
      const jiraKey = `SCRUM-${100 + i}`;
      const jiraStatuses = ['To Do', 'In Progress', 'Code Review', 'QA', 'Done'];
      const jiraStatus = status === 'resolved' || status === 'closed' ? 'Done' :
        status === 'blocked' ? 'In Progress' :
        jiraStatuses[Math.floor(Math.random() * (jiraStatuses.length - 1))];

      db.prepare(`
        INSERT INTO jira_tickets (query_id, jira_key, jira_url, jira_project, jira_status, jira_board_column, created_at)
        VALUES ((SELECT id FROM queries WHERE query_uid = ?), ?, ?, 'SCRUM', ?, ?, ?)
      `).run(
        queryUid, jiraKey,
        `https://saajansuraj.atlassian.net/browse/${jiraKey}`,  // Note: these are synthetic demo Jira keys
        jiraStatus, jiraStatus,
        createdAt.toISOString()
      );

      // Link jira ticket to query
      const jiraTicket = db.prepare('SELECT id FROM jira_tickets WHERE jira_key = ?').get(jiraKey) as any;
      if (jiraTicket) {
        db.prepare('UPDATE queries SET jira_ticket_id = ? WHERE query_uid = ?').run(jiraTicket.id, queryUid);
      }
    }

    // Add history entries
    const queryRecord = db.prepare('SELECT id FROM queries WHERE query_uid = ?').get(queryUid) as any;
    if (queryRecord) {
      db.prepare(`INSERT INTO query_history (query_id, event_type, new_value, note, created_at) VALUES (?, 'created', 'new', 'Query created', ?)`).run(queryRecord.id, createdAt.toISOString());

      if (firstResponseAt) {
        db.prepare(`INSERT INTO query_history (query_id, event_type, old_value, new_value, note, created_at) VALUES (?, 'status_change', 'new', 'acknowledged', 'Acknowledged', ?)`).run(queryRecord.id, firstResponseAt);
      }
    }
  }

  console.log(`✓ Seeded 80 queries with Jira tickets and history`);

  // Add some team members
  const memberNames: Record<string, string[]> = {
    'Backend': ['Alice', 'Bob', 'Charlie'],
    'Frontend': ['Diana', 'Eve', 'Frank'],
    'DevOps': ['Grace', 'Henry'],
    'QA': ['Iris', 'Jack'],
    'Data': ['Karen', 'Leo'],
    'Mobile': ['Maya', 'Noah'],
  };

  let userIdx = 0;
  for (const team of teams) {
    const names = memberNames[team.name] || ['Member1'];
    for (const name of names) {
      db.prepare(`INSERT OR IGNORE INTO team_members (team_id, slack_user_id, display_name, role) VALUES (?, ?, ?, ?)`).run(
        team.id, users[userIdx % users.length], name, userIdx === 0 ? 'lead' : 'member'
      );
      userIdx++;
    }
  }

  console.log(`✓ Seeded team members`);
  console.log('Seed complete!');
}

seed();

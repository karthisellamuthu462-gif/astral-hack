import { query } from '../../config/database';

export interface TeamRecord {
  id: number;
  name: string;
  slack_channel: string | null;
  lead_slack_id: string | null;
  jira_project: string | null;
  created_at: Date;
}

export interface TeamMemberRecord {
  id: number;
  team_id: number;
  slack_user_id: string;
  display_name: string | null;
  role: string;
}

export class TeamRepository {
  async findAll(): Promise<TeamRecord[]> {
    const result = await query('SELECT * FROM teams ORDER BY name');
    return result.rows;
  }

  async findById(id: number): Promise<TeamRecord | null> {
    const result = await query('SELECT * FROM teams WHERE id = $1', [id]);
    return result.rows[0] || null;
  }

  async findByName(name: string): Promise<TeamRecord | null> {
    const result = await query('SELECT * FROM teams WHERE name = $1', [name]);
    return result.rows[0] || null;
  }

  async findMemberTeam(slackUserId: string): Promise<TeamRecord | null> {
    const result = await query(
      `SELECT t.* FROM teams t
       JOIN team_members tm ON t.id = tm.team_id
       WHERE tm.slack_user_id = $1
       LIMIT 1`,
      [slackUserId]
    );
    return result.rows[0] || null;
  }

  async findMembers(teamId: number): Promise<TeamMemberRecord[]> {
    const result = await query('SELECT * FROM team_members WHERE team_id = $1', [teamId]);
    return result.rows;
  }

  async addMember(teamId: number, slackUserId: string, displayName: string, role: string = 'member'): Promise<TeamMemberRecord> {
    // Note: query() converts each $N to a separate ?, so reused $3/$4 in ON CONFLICT
    // need their values passed again (6 params total for 6 ? placeholders)
    const result = await query(
      `INSERT INTO team_members (team_id, slack_user_id, display_name, role)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (team_id, slack_user_id) DO UPDATE SET display_name = $5, role = $6
       RETURNING *`,
      [teamId, slackUserId, displayName, role, displayName, role]
    );
    return result.rows[0];
  }

  async create(name: string, jiraProject?: string): Promise<TeamRecord> {
    const result = await query(
      `INSERT INTO teams (name, jira_project) VALUES ($1, $2) RETURNING *`,
      [name, jiraProject || null]
    );
    return result.rows[0];
  }
}

export const teamRepository = new TeamRepository();

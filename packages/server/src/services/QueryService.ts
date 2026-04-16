import { queryRepository, QueryRecord } from '../database/repositories/QueryRepository';
import { teamRepository } from '../database/repositories/TeamRepository';
import { historyRepository } from '../database/repositories/HistoryRepository';
import { VALID_TRANSITIONS } from '../utils/constants';

export class QueryService {
  async createQuery(data: {
    slack_channel_id: string;
    slack_thread_ts: string;
    slack_message_ts: string;
    requester_id: string;
    description: string;
    parent_query_id?: number;
  }): Promise<QueryRecord> {
    const record = await queryRepository.create(data);

    await historyRepository.create({
      query_id: record.id,
      event_type: 'created',
      new_value: 'new',
      changed_by: data.requester_id,
      note: 'Query created',
    });

    return record;
  }

  async updateStatus(queryId: number, newStatus: string, changedBy: string, note?: string): Promise<QueryRecord> {
    const current = await queryRepository.findById(queryId);
    if (!current) throw new Error('Query not found');

    const allowed = VALID_TRANSITIONS[current.status] || [];
    if (!allowed.includes(newStatus)) {
      throw new Error(`Cannot transition from ${current.status} to ${newStatus}`);
    }

    // Track reopens
    if (current.status === 'resolved' && newStatus === 'in_progress') {
      await queryRepository.incrementReopen(queryId);
    }

    const updated = await queryRepository.updateStatus(queryId, newStatus);

    await historyRepository.create({
      query_id: queryId,
      event_type: 'status_change',
      old_value: current.status,
      new_value: newStatus,
      changed_by: changedBy,
      note,
    });

    return updated;
  }

  async assignQuery(queryId: number, assigneeId: string, changedBy: string): Promise<QueryRecord> {
    const current = await queryRepository.findById(queryId);
    if (!current) throw new Error('Query not found');

    // Try to find assignee's team
    let team = await teamRepository.findMemberTeam(assigneeId);

    // If no team found, randomly assign one and register the user
    if (!team) {
      const allTeams = await teamRepository.findAll();
      if (allTeams.length > 0) {
        team = allTeams[Math.floor(Math.random() * allTeams.length)];
        // Auto-register this user in the randomly picked team
        await teamRepository.addMember(team.id, assigneeId, assigneeId, 'member');
      }
    }

    const isReassign = current.assignee_id !== null && current.assignee_id !== assigneeId;

    let updated: QueryRecord;
    if (isReassign) {
      updated = await queryRepository.updateAssignee(queryId, assigneeId, team?.id || 1);
      await historyRepository.create({
        query_id: queryId,
        event_type: 'reassign',
        old_value: current.assignee_id || undefined,
        new_value: assigneeId,
        changed_by: changedBy,
        note: `Reassigned to <@${assigneeId}>`,
      });
    } else {
      updated = await queryRepository.setAssignee(queryId, assigneeId, team?.id || 1);
      await historyRepository.create({
        query_id: queryId,
        event_type: 'assigned',
        new_value: assigneeId,
        changed_by: changedBy,
        note: `Assigned to <@${assigneeId}>`,
      });
    }

    return updated;
  }

  async setPriority(queryId: number, priority: string, changedBy: string): Promise<QueryRecord> {
    const current = await queryRepository.findById(queryId);
    if (!current) throw new Error('Query not found');

    const updated = await queryRepository.updatePriority(queryId, priority);

    await historyRepository.create({
      query_id: queryId,
      event_type: 'priority_change',
      old_value: current.priority,
      new_value: priority,
      changed_by: changedBy,
    });

    return updated;
  }

  async setBlocked(queryId: number, reason: string, changedBy: string): Promise<QueryRecord> {
    const updated = await queryRepository.updateStatus(queryId, 'blocked', { blocked_reason: reason });

    await historyRepository.create({
      query_id: queryId,
      event_type: 'status_change',
      new_value: 'blocked',
      changed_by: changedBy,
      note: `Blocked: ${reason}`,
    });

    return updated;
  }

  async rateSatisfaction(queryId: number, rating: number): Promise<QueryRecord> {
    return queryRepository.updateStatus(queryId, 'closed', { satisfaction: rating });
  }

  async getById(id: number): Promise<QueryRecord | null> {
    return queryRepository.findById(id);
  }

  async getByThread(channelId: string, threadTs: string): Promise<QueryRecord | null> {
    return queryRepository.findByThread(channelId, threadTs);
  }

  async getSubQueries(parentId: number): Promise<QueryRecord[]> {
    return queryRepository.findSubQueries(parentId);
  }
}

export const queryService = new QueryService();

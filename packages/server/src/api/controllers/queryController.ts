import { Request, Response } from 'express';
import { queryRepository } from '../../database/repositories/QueryRepository';
import { historyRepository } from '../../database/repositories/HistoryRepository';
import { jiraRepository } from '../../database/repositories/JiraRepository';

export const queryController = {
  async list(req: Request, res: Response) {
    try {
      const { status, team_id, priority, limit, offset } = req.query;
      const result = await queryRepository.findAll({
        status: status as string,
        team_id: team_id ? parseInt(team_id as string, 10) : undefined,
        priority: priority as string,
        limit: limit ? parseInt(limit as string, 10) : 50,
        offset: offset ? parseInt(offset as string, 10) : 0,
      });
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  async getById(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id, 10);
      const q = await queryRepository.findById(id);
      if (!q) return res.status(404).json({ error: 'Not found' });

      const history = await historyRepository.findByQueryId(id);
      const subQueries = await queryRepository.findSubQueries(id);
      const jiraTicket = q.jira_ticket_id ? jiraRepository.findByQueryId(id) : null;

      res.json({ ...q, history, subQueries, jiraTicket });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },
};

import { Request, Response } from 'express';
import { analyticsRepository } from '../../database/repositories/AnalyticsRepository';

export const analyticsController = {
  overview(_req: Request, res: Response) {
    try {
      const data = analyticsRepository.getOverview();
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  teams(_req: Request, res: Response) {
    try {
      const data = analyticsRepository.getTeamMetrics();
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  teamDetail(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id, 10);
      const data = analyticsRepository.getTeamDetail(id);
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  pipeline(_req: Request, res: Response) {
    try {
      const data = analyticsRepository.getQueryPipeline();
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  trends(req: Request, res: Response) {
    try {
      const days = parseInt(req.query.days as string, 10) || 30;
      const data = analyticsRepository.getTrends(days);
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  sla(_req: Request, res: Response) {
    try {
      const data = analyticsRepository.getSLACompliance();
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  dependencies(_req: Request, res: Response) {
    try {
      const data = analyticsRepository.getDependencyGraph();
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },
};

import { Request, Response } from 'express';
import { teamRepository } from '../../database/repositories/TeamRepository';

export const teamController = {
  async list(_req: Request, res: Response) {
    try {
      const teams = await teamRepository.findAll();
      res.json(teams);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },
};

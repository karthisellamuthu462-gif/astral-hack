import { Router } from 'express';
import { queryController } from './controllers/queryController';
import { analyticsController } from './controllers/analyticsController';
import { teamController } from './controllers/teamController';
import { jiraService } from '../services/JiraService';

const router = Router();

// Query endpoints
router.get('/queries', queryController.list);
router.get('/queries/:id', queryController.getById);

// Analytics endpoints
router.get('/analytics/overview', analyticsController.overview);
router.get('/analytics/teams', analyticsController.teams);
router.get('/analytics/teams/:id', analyticsController.teamDetail);
router.get('/analytics/pipeline', analyticsController.pipeline);
router.get('/analytics/trends', analyticsController.trends);
router.get('/analytics/sla', analyticsController.sla);
router.get('/analytics/dependencies', analyticsController.dependencies);

// Team endpoints
router.get('/teams', teamController.list);

// Manual Jira sync (fallback)
router.post('/jira/sync', async (_req, res) => {
  try {
    await jiraService.syncAllActive();
    res.json({ ok: true, message: 'Jira sync completed' });
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Jira webhook receiver
router.post('/webhooks/jira', async (req, res) => {
  // Respond immediately so Jira doesn't timeout
  res.status(200).json({ ok: true });

  try {
    await jiraService.handleWebhook(req.body);
  } catch (err: any) {
    console.error('[Webhook] Error processing Jira event:', err.message);
  }
});

export { router };

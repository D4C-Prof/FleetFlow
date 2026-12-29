const express = require('express');

function createNotificationsRouter({ notificationService, sseBroker, rabbitConsumer }) {
  const router = express.Router();

  router.get('/health', (_req, res) => {
    const rabbit = rabbitConsumer ? rabbitConsumer.getStatus() : { enabled: false, connected: false };
    res.json({
      status: 'UP',
      service: 'Notifications',
      timestamp: new Date().toISOString(),
      rabbitmq: rabbit,
      stats: notificationService.stats()
    });
  });

  router.get('/unread-count', (req, res) => {
    const { role, recipientId } = req.query;
    const count = notificationService.getUnreadCount({ role, recipientId });
    res.json({ count });
  });

  router.get('/stream', (req, res) => {
    const { role, recipientId } = req.query;
    const clientId = sseBroker.addClient(res, { role, recipientId });
    req.on('close', () => {
      sseBroker.removeClient(clientId);
    });
  });

  router.get('/preferences', (req, res) => {
    const key = req.query.userId || req.query.role || 'default';
    res.json(notificationService.getPreferences(key));
  });

  router.put('/preferences', (req, res) => {
    const key = req.query.userId || req.query.role || req.body?.key || 'default';
    const updated = notificationService.updatePreferences(key, req.body || {});
    res.json(updated);
  });

  router.get('/', (req, res) => {
    const result = notificationService.list({
      role: req.query.role,
      recipientId: req.query.recipientId,
      unreadOnly: req.query.unreadOnly,
      severity: req.query.severity,
      type: req.query.type,
      sourceService: req.query.sourceService,
      limit: req.query.limit,
      offset: req.query.offset
    });
    res.json(result);
  });

  router.get('/:id', (req, res) => {
    const item = notificationService.getById(req.params.id);
    if (!item) {
      return res.status(404).json({ error: 'Notification not found' });
    }
    res.json(item);
  });

  router.post('/', (req, res) => {
    const { title, message } = req.body || {};
    if (!title || !message) {
      return res.status(400).json({ error: 'Both "title" and "message" are required.' });
    }
    const created = notificationService.dispatch(req.body);
    res.status(201).json(created);
  });

  router.post('/broadcast', (req, res) => {
    const { title, message, severity, recipientRoles, sourceService, metadata } = req.body || {};
    if (!title || !message) {
      return res.status(400).json({ error: 'Both "title" and "message" are required.' });
    }
    const created = notificationService.broadcast({
      title,
      message,
      severity,
      recipientRoles: Array.isArray(recipientRoles) && recipientRoles.length ? recipientRoles : ['ALL'],
      sourceService,
      metadata
    });
    res.status(201).json(created);
  });

  router.patch('/read-all', (req, res) => {
    const role = req.query.role || req.body?.role;
    const recipientId = req.query.recipientId || req.body?.recipientId;
    const updated = notificationService.markAllAsRead({ role, recipientId });
    res.json({ updated });
  });

  router.patch('/:id/read', (req, res) => {
    const updated = notificationService.markAsRead(req.params.id);
    if (!updated) {
      return res.status(404).json({ error: 'Notification not found' });
    }
    res.json(updated);
  });

  router.delete('/:id', (req, res) => {
    const deleted = notificationService.remove(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Notification not found' });
    }
    res.status(204).send();
  });

  router.delete('/', (req, res) => {
    const role = req.query.role;
    const recipientId = req.query.recipientId;
    const readOnly = req.query.readOnly !== 'false';
    const removed = notificationService.clear({ role, recipientId, readOnly });
    res.json({ removed });
  });

  return router;
}

module.exports = { createNotificationsRouter };


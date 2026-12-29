const express = require('express');
const cors = require('cors');
const config = require('./config/env');
const { createNotificationsRouter } = require('./routes/notifications.routes');

function createApp({ notificationService, sseBroker, rabbitConsumer }) {
  const app = express();

  // APIGateway owns CORS headers for browser traffic (http://localhost:9000).
  // Set ENABLE_EXPRESS_CORS=true only when calling :8088 directly from a browser.
  if (String(process.env.ENABLE_EXPRESS_CORS || '').toLowerCase() === 'true') {
    app.use(
      cors({
        origin: (origin, callback) => {
          if (!origin || config.corsOrigins.includes(origin)) {
            return callback(null, true);
          }
          return callback(null, false);
        },
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']
      })
    );
  }
  app.use(express.json({ limit: '1mb' }));

  app.get('/actuator/health', (_req, res) => {
    const rabbit = rabbitConsumer ? rabbitConsumer.getStatus() : { enabled: false, connected: false };
    res.json({
      status: 'UP',
      components: {
        store: { status: 'UP', details: notificationService.stats() },
        rabbit: { status: rabbit.connected ? 'UP' : (rabbit.enabled ? 'DOWN' : 'DISABLED'), details: rabbit }
      }
    });
  });

  app.get('/actuator/info', (_req, res) => {
    res.json({
      app: {
        name: config.serviceName,
        version: '1.0.0',
        runtime: 'Node.js / Express.js',
        team: 'LockIn'
      }
    });
  });

  app.use('/api/notifications', createNotificationsRouter({ notificationService, sseBroker, rabbitConsumer }));

  app.use((_req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
  });

  app.use((err, _req, res, _next) => {
    console.error('[Notifications] Unhandled error:', err);
    res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
  });

  return app;
}

module.exports = { createApp };


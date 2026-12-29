const config = require('./config/env');
const { NotificationStore } = require('./store/notificationStore');
const { SseBroker } = require('./realtime/sseBroker');
const { NotificationService } = require('./services/notificationService');
const { RabbitConsumer } = require('./messaging/rabbitConsumer');
const { startEureka, stopEureka } = require('./services/eurekaClient');
const { createApp } = require('./app');

const store = new NotificationStore();
const sseBroker = new SseBroker();
const notificationService = new NotificationService(store, sseBroker);
const rabbitConsumer = new RabbitConsumer(notificationService);

const app = createApp({ notificationService, sseBroker, rabbitConsumer });

const server = app.listen(config.port, config.host, async () => {
  console.log(`[${config.serviceName}] Listening on http://${config.host}:${config.port}`);
  console.log(`[${config.serviceName}] Health: http://${config.host}:${config.port}/actuator/health`);
  startEureka();
  await rabbitConsumer.start();
});

async function shutdown(signal) {
  console.log(`\n[${config.serviceName}] Received ${signal}, shutting down gracefully...`);
  sseBroker.close();
  await rabbitConsumer.stop();
  await stopEureka();
  server.close(() => {
    console.log(`[${config.serviceName}] Stopped.`);
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 3000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));


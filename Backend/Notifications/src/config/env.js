const path = require('path');
require('dotenv').config();

function parseBool(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  return String(value).toLowerCase() === 'true' || value === '1';
}

function parseIntOr(value, fallback) {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? n : fallback;
}

const config = {
  port: parseIntOr(process.env.PORT, 8088),
  host: process.env.HOST || '127.0.0.1',
  serviceName: process.env.SERVICE_NAME || 'Notifications',
  nodeEnv: process.env.NODE_ENV || 'development',

  rabbitmq: {
    enabled: parseBool(process.env.RABBITMQ_ENABLED, true),
    url: process.env.RABBITMQ_URL || 'amqp://fleetflow:fleetflow_dev_password@localhost:5672',
    reconnectMs: parseIntOr(process.env.RABBITMQ_RECONNECT_MS, 5000),
    exchanges: {
      events: process.env.RABBITMQ_EVENTS_EXCHANGE || 'fleetflow.events',
      deliveries: process.env.RABBITMQ_DELIVERIES_EXCHANGE || 'fleetflow.deliveries',
      returns: process.env.RABBITMQ_RETURNS_EXCHANGE || 'fleetflow.returns.exchange'
    },
    queues: {
      userCreated: process.env.RABBITMQ_USER_CREATED_QUEUE || 'notification.user-created',
      deliveries: process.env.RABBITMQ_DELIVERIES_QUEUE || 'notification.deliveries',
      returns: process.env.RABBITMQ_RETURNS_QUEUE || 'notification.returns',
      events: process.env.RABBITMQ_EVENTS_QUEUE || 'notification.events'
    }
  },

  eureka: {
    enabled: parseBool(process.env.EUREKA_ENABLED, true),
    host: process.env.EUREKA_HOST || 'localhost',
    port: parseIntOr(process.env.EUREKA_PORT, 8761),
    ip: process.env.EUREKA_IP || '127.0.0.1'
  },

  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:4200,http://localhost:9000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),

  store: {
    dataFile: path.resolve(process.cwd(), process.env.DATA_FILE || './data/notifications.json'),
    maxNotifications: parseIntOr(process.env.MAX_NOTIFICATIONS, 500)
  }
};

module.exports = config;


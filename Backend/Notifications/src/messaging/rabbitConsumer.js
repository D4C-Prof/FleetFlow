const amqp = require('amqplib');
const config = require('../config/env');
const { mapDomainEvent } = require('./eventMappers');

class RabbitConsumer {
  constructor(notificationService) {
    this.notificationService = notificationService;
    this.connection = null;
    this.channel = null;
    this.connected = false;
    this.lastError = null;
    this.reconnectTimer = null;
    this.stopping = false;
    this.consumedCount = 0;
  }

  getStatus() {
    return {
      enabled: config.rabbitmq.enabled,
      connected: this.connected,
      consumedCount: this.consumedCount,
      lastError: this.lastError,
      exchanges: config.rabbitmq.exchanges,
      queues: config.rabbitmq.queues
    };
  }

  async start() {
    if (!config.rabbitmq.enabled) {
      console.log('[RabbitMQ] Disabled via RABBITMQ_ENABLED=false');
      return;
    }
    this.stopping = false;
    await this._connect();
  }

  async _connect() {
    if (this.stopping) return;
    try {
      this.connection = await amqp.connect(config.rabbitmq.url);
      this.connection.on('error', (err) => {
        this.lastError = err.message;
        console.warn(`[RabbitMQ] Connection error: ${err.message}`);
      });
      this.connection.on('close', () => {
        this.connected = false;
        if (!this.stopping) {
          console.warn(`[RabbitMQ] Connection closed. Retrying in ${config.rabbitmq.reconnectMs}ms...`);
          this._scheduleReconnect();
        }
      });

      this.channel = await this.connection.createChannel();
      await this._setupTopology();

      this.connected = true;
      this.lastError = null;
      console.log('[RabbitMQ] Connected and consuming FleetFlow domain events.');
    } catch (err) {
      this.connected = false;
      this.lastError = err.message;
      console.warn(`[RabbitMQ] Unavailable (${err.message}). Retrying in ${config.rabbitmq.reconnectMs}ms...`);
      this._scheduleReconnect();
    }
  }

  async _setupTopology() {
    const ch = this.channel;
    const { exchanges, queues } = config.rabbitmq;

    await ch.assertExchange(exchanges.events, 'topic', { durable: true });
    await ch.assertExchange(exchanges.deliveries, 'topic', { durable: true });
    await ch.assertExchange(exchanges.returns, 'topic', { durable: true });

    await ch.assertQueue(queues.userCreated, { durable: true });
    await ch.bindQueue(queues.userCreated, exchanges.events, 'user.created');

    await ch.assertQueue(queues.deliveries, { durable: true });
    await ch.bindQueue(queues.deliveries, exchanges.deliveries, 'delivery.status.changed');
    await ch.bindQueue(queues.deliveries, exchanges.deliveries, 'route.completed');
    await ch.bindQueue(queues.deliveries, exchanges.deliveries, 'route.cancelled');
    await ch.bindQueue(queues.deliveries, exchanges.deliveries, 'incident.reported');

    await ch.assertQueue(queues.returns, { durable: true });
    await ch.bindQueue(queues.returns, exchanges.returns, 'return.#');

    await ch.assertQueue(queues.events, { durable: true });
    for (const pattern of ['notification.send', 'order.#', 'storage.#', 'vehicle.#', 'driver.#']) {
      await ch.bindQueue(queues.events, exchanges.events, pattern);
    }

    await ch.prefetch(10);

    for (const queueName of [queues.userCreated, queues.deliveries, queues.returns, queues.events]) {
      await ch.consume(queueName, (msg) => this._handleMessage(queueName, msg), { noAck: false });
    }
  }

  _handleMessage(queueName, msg) {
    if (!msg) return;
    const routingKey = msg.fields.routingKey || '';
    try {
      const raw = msg.content.toString('utf8');
      const payload = raw ? JSON.parse(raw) : {};
      const mapped = mapDomainEvent(routingKey, payload);
      this.notificationService.dispatch(mapped);
      this.consumedCount += 1;
      this.channel.ack(msg);
      console.log(`[RabbitMQ] Processed ${routingKey} from ${queueName}`);
    } catch (err) {
      console.error(`[RabbitMQ] Failed to process message (${routingKey}) from ${queueName}: ${err.message}`);
      this.channel.nack(msg, false, false);
    }
  }

  async publish(exchange, routingKey, payload) {
    if (!this.channel || !this.connected) {
      return false;
    }
    try {
      const buffer = Buffer.from(JSON.stringify(payload));
      this.channel.publish(exchange, routingKey, buffer, {
        contentType: 'application/json',
        persistent: true
      });
      return true;
    } catch (err) {
      console.warn(`[RabbitMQ] Failed to publish ${routingKey}: ${err.message}`);
      return false;
    }
  }

  _scheduleReconnect() {
    if (this.reconnectTimer || this.stopping) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this._connect();
    }, config.rabbitmq.reconnectMs);
    if (this.reconnectTimer.unref) {
      this.reconnectTimer.unref();
    }
  }

  async stop() {
    this.stopping = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    try {
      if (this.channel) await this.channel.close();
      if (this.connection) await this.connection.close();
    } catch {
      // ignore shutdown errors
    } finally {
      this.connected = false;
    }
  }
}

module.exports = { RabbitConsumer };


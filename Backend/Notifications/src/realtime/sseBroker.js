const crypto = require('crypto');

class SseBroker {
  constructor() {
    this.clients = new Map();
    this.heartbeatTimer = setInterval(() => {
      for (const client of this.clients.values()) {
        try {
          client.res.write(': heartbeat\n\n');
        } catch {
          this.removeClient(client.id);
        }
      }
    }, 25000);
    if (this.heartbeatTimer.unref) {
      this.heartbeatTimer.unref();
    }
  }

  addClient(res, { role, recipientId } = {}) {
    const id = crypto.randomUUID();
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    if (typeof res.flushHeaders === 'function') {
      res.flushHeaders();
    }

    const client = {
      id,
      res,
      role: role ? String(role).trim().toUpperCase() : null,
      recipientId: recipientId ? String(recipientId).trim() : null
    };
    this.clients.set(id, client);

    res.write(`event: connected\ndata: ${JSON.stringify({ clientId: id, timestamp: new Date().toISOString() })}\n\n`);
    return id;
  }

  removeClient(id) {
    this.clients.delete(id);
  }

  _matches(client, notification) {
    if (!client.role && !client.recipientId) return true;
    if (!notification.recipientRoles.length && !notification.recipientId) return true;
    if (client.recipientId && notification.recipientId && notification.recipientId === client.recipientId) {
      return true;
    }
    if (client.role && (notification.recipientRoles.includes(client.role) || notification.recipientRoles.includes('ALL'))) {
      return true;
    }
    return false;
  }

  broadcast(notification) {
    const payload = JSON.stringify(notification);
    for (const client of this.clients.values()) {
      if (!this._matches(client, notification)) continue;
      try {
        client.res.write(`event: notification\ndata: ${payload}\n\n`);
      } catch {
        this.removeClient(client.id);
      }
    }
  }

  clientCount() {
    return this.clients.size;
  }

  close() {
    clearInterval(this.heartbeatTimer);
    for (const client of this.clients.values()) {
      try {
        client.res.end();
      } catch {
        // ignore close errors
      }
    }
    this.clients.clear();
  }
}

module.exports = { SseBroker };


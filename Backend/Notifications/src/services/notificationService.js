class NotificationService {
  constructor(store, sseBroker) {
    this.store = store;
    this.sseBroker = sseBroker;
  }

  dispatch(input) {
    const notification = this.store.create(input);
    this.sseBroker.broadcast(notification);
    return notification;
  }

  broadcast({ title, message, severity = 'INFO', recipientRoles = ['ALL'], sourceService = 'Notifications', metadata = {} }) {
    return this.dispatch({
      title,
      message,
      severity,
      type: 'BROADCAST',
      sourceService,
      eventType: 'notification.broadcast',
      recipientRoles,
      recipientId: null,
      metadata
    });
  }

  list(filters) {
    return this.store.findAll(filters);
  }

  getById(id) {
    return this.store.findById(id);
  }

  getUnreadCount(filters) {
    return this.store.countUnread(filters);
  }

  markAsRead(id) {
    return this.store.markAsRead(id);
  }

  markAllAsRead(filters) {
    return this.store.markAllAsRead(filters);
  }

  remove(id) {
    return this.store.remove(id);
  }

  clear(options) {
    return this.store.clear(options);
  }

  getPreferences(key) {
    return this.store.getPreferences(key);
  }

  updatePreferences(key, patch) {
    return this.store.updatePreferences(key, patch);
  }

  stats() {
    return {
      ...this.store.stats(),
      sseClients: this.sseBroker.clientCount()
    };
  }
}

module.exports = { NotificationService };


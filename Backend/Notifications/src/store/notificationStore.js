const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const config = require('../config/env');

const VALID_SEVERITIES = new Set(['INFO', 'SUCCESS', 'WARNING', 'CRITICAL']);

const DEFAULT_PREFERENCES = {
  emailEnabled: true,
  inAppEnabled: true,
  mutedSeverities: [],
  mutedServices: []
};

class NotificationStore {
  constructor(options = {}) {
    this.dataFile = options.dataFile || config.store.dataFile;
    this.maxNotifications = options.maxNotifications || config.store.maxNotifications;
    this.notifications = [];
    this.preferences = {};
    this._load();
  }

  _load() {
    try {
      if (!fs.existsSync(this.dataFile)) {
        this._persist();
        return;
      }
      const raw = fs.readFileSync(this.dataFile, 'utf8');
      const parsed = JSON.parse(raw);
      this.notifications = Array.isArray(parsed.notifications) ? parsed.notifications : [];
      this.preferences = parsed.preferences && typeof parsed.preferences === 'object' ? parsed.preferences : {};
    } catch (err) {
      console.warn(`[Store] Could not read ${this.dataFile}, starting fresh: ${err.message}`);
      this.notifications = [];
      this.preferences = {};
    }
  }

  _persist() {
    try {
      const dir = path.dirname(this.dataFile);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const tmp = `${this.dataFile}.tmp`;
      fs.writeFileSync(
        tmp,
        JSON.stringify({ notifications: this.notifications, preferences: this.preferences }, null, 2),
        'utf8'
      );
      fs.renameSync(tmp, this.dataFile);
    } catch (err) {
      console.error(`[Store] Failed to persist notifications: ${err.message}`);
    }
  }

  _normalizeRoles(roles) {
    if (!roles) return [];
    const list = Array.isArray(roles) ? roles : [roles];
    return [...new Set(list.map((r) => String(r).trim().toUpperCase()).filter(Boolean))];
  }

  create(input) {
    const severity = VALID_SEVERITIES.has(String(input.severity || '').toUpperCase())
      ? String(input.severity).toUpperCase()
      : 'INFO';

    const title = String(input.title || 'FleetFlow Notification').trim();
    const sourceService = String(input.sourceService || 'Notifications').trim();
    const eventType = input.eventType ? String(input.eventType).trim() : null;
    const recipientId = input.recipientId ? String(input.recipientId).trim() : null;
    const createdAt = input.createdAt || new Date().toISOString();

    // Deduplicate identical bursts (e.g. RabbitMQ event + UI mutation within 5 seconds)
    const nowMs = Date.now();
    const existing = this.notifications.find((n) => {
      if (n.sourceService !== sourceService) return false;
      if (n.title !== title) return false;
      if ((n.recipientId || null) !== recipientId) return false;
      if (eventType && n.eventType && n.eventType !== eventType) return false;
      const ageMs = nowMs - new Date(n.createdAt).getTime();
      return ageMs >= 0 && ageMs < 5000;
    });
    if (existing) {
      return existing;
    }

    const notification = {
      id: input.id || crypto.randomUUID(),
      title,
      message: String(input.message || '').trim(),
      severity,
      type: String(input.type || 'SYSTEM').trim(),
      sourceService,
      eventType,
      recipientRoles: this._normalizeRoles(input.recipientRoles),
      recipientId,
      read: Boolean(input.read),
      readAt: input.read ? new Date().toISOString() : null,
      createdAt,
      metadata: input.metadata && typeof input.metadata === 'object' ? input.metadata : {}
    };

    this.notifications.unshift(notification);
    if (this.notifications.length > this.maxNotifications) {
      this.notifications = this.notifications.slice(0, this.maxNotifications);
    }
    this._persist();
    return notification;
  }

  _matchesScope(item, { role, recipientId } = {}) {
    if (!role && !recipientId) return true;

    const normalizedRole = role ? String(role).trim().toUpperCase() : null;
    const normalizedRecipient = recipientId ? String(recipientId).trim() : null;

    if (item.recipientRoles.length === 0 && !item.recipientId) {
      return true;
    }

    if (normalizedRecipient && item.recipientId && item.recipientId === normalizedRecipient) {
      return true;
    }

    if (normalizedRole && item.recipientRoles.includes(normalizedRole)) {
      return true;
    }

    if (normalizedRole && item.recipientRoles.includes('ALL')) {
      return true;
    }

    return false;
  }

  findAll(filters = {}) {
    const {
      role,
      recipientId,
      unreadOnly,
      severity,
      type,
      sourceService,
      limit = 50,
      offset = 0
    } = filters;

    const parsedLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 50, 1), 200);
    const parsedOffset = Math.max(Number.parseInt(offset, 10) || 0, 0);

    const filtered = this.notifications.filter((item) => {
      if (!this._matchesScope(item, { role, recipientId })) return false;
      if (unreadOnly === true || unreadOnly === 'true') {
        if (item.read) return false;
      }
      if (severity) {
        const severities = String(severity).split(',').map((s) => s.trim().toUpperCase()).filter(Boolean);
        if (severities.length && !severities.includes(item.severity)) return false;
      }
      if (type && item.type.toUpperCase() !== String(type).trim().toUpperCase()) return false;
      if (sourceService && item.sourceService.toLowerCase() !== String(sourceService).trim().toLowerCase()) {
        return false;
      }
      return true;
    });

    const items = filtered.slice(parsedOffset, parsedOffset + parsedLimit);
    return {
      total: filtered.length,
      unreadCount: filtered.filter((n) => !n.read).length,
      items
    };
  }

  findById(id) {
    return this.notifications.find((n) => n.id === id) || null;
  }

  countUnread(filters = {}) {
    return this.notifications.filter(
      (item) => !item.read && this._matchesScope(item, filters)
    ).length;
  }

  markAsRead(id) {
    const item = this.findById(id);
    if (!item) return null;
    if (!item.read) {
      item.read = true;
      item.readAt = new Date().toISOString();
      this._persist();
    }
    return item;
  }

  markAllAsRead(filters = {}) {
    const now = new Date().toISOString();
    let updated = 0;
    for (const item of this.notifications) {
      if (!item.read && this._matchesScope(item, filters)) {
        item.read = true;
        item.readAt = now;
        updated += 1;
      }
    }
    if (updated > 0) this._persist();
    return updated;
  }

  remove(id) {
    const index = this.notifications.findIndex((n) => n.id === id);
    if (index === -1) return false;
    this.notifications.splice(index, 1);
    this._persist();
    return true;
  }

  clear({ role, recipientId, readOnly = true } = {}) {
    const before = this.notifications.length;
    this.notifications = this.notifications.filter((item) => {
      if (!this._matchesScope(item, { role, recipientId })) return true;
      if (readOnly && !item.read) return true;
      return false;
    });
    const removed = before - this.notifications.length;
    if (removed > 0) this._persist();
    return removed;
  }

  getPreferences(key) {
    const safeKey = String(key || 'default').trim();
    return { ...DEFAULT_PREFERENCES, ...(this.preferences[safeKey] || {}) };
  }

  updatePreferences(key, patch = {}) {
    const safeKey = String(key || 'default').trim();
    const current = this.getPreferences(safeKey);
    const updated = {
      emailEnabled: typeof patch.emailEnabled === 'boolean' ? patch.emailEnabled : current.emailEnabled,
      inAppEnabled: typeof patch.inAppEnabled === 'boolean' ? patch.inAppEnabled : current.inAppEnabled,
      mutedSeverities: Array.isArray(patch.mutedSeverities)
        ? patch.mutedSeverities.map((s) => String(s).toUpperCase())
        : current.mutedSeverities,
      mutedServices: Array.isArray(patch.mutedServices)
        ? patch.mutedServices.map((s) => String(s))
        : current.mutedServices
    };
    this.preferences[safeKey] = updated;
    this._persist();
    return updated;
  }

  stats() {
    return {
      total: this.notifications.length,
      unread: this.notifications.filter((n) => !n.read).length,
      bySeverity: this.notifications.reduce((acc, n) => {
        acc[n.severity] = (acc[n.severity] || 0) + 1;
        return acc;
      }, {}),
      byService: this.notifications.reduce((acc, n) => {
        acc[n.sourceService] = (acc[n.sourceService] || 0) + 1;
        return acc;
      }, {})
    };
  }
}

module.exports = { NotificationStore, VALID_SEVERITIES, DEFAULT_PREFERENCES };


const DELIVERY_STATUS_SEVERITY = {
  PENDING: 'INFO',
  IN_PROGRESS: 'INFO',
  DELIVERED: 'SUCCESS',
  FAILED: 'CRITICAL',
  RESCHEDULED: 'WARNING'
};

function shortId(value) {
  if (!value) return '—';
  const str = String(value);
  return str.length > 8 ? str.slice(0, 8) : str;
}

function mapUserCreated(payload) {
  const name = payload.firstName || payload.email || shortId(payload.userId);
  const role = payload.role ? String(payload.role).replace(/_/g, ' ') : 'User';
  return {
    title: 'New user registered',
    message: `${name} (${payload.email || 'no email'}) joined as ${role}.`,
    severity: 'INFO',
    type: 'USER_CREATED',
    sourceService: 'Users',
    eventType: 'user.created',
    recipientRoles: ['ADMIN'],
    recipientId: null,
    metadata: {
      userId: payload.userId || null,
      email: payload.email || null,
      role: payload.role || null
    }
  };
}

function mapDeliveryStatusChanged(payload) {
  const status = String(payload.status || 'UPDATED').toUpperCase();
  const severity = DELIVERY_STATUS_SEVERITY[status] || 'INFO';
  const orderLabel = payload.orderId ? `Order #${payload.orderId}` : `Delivery ${shortId(payload.deliveryId)}`;
  return {
    title: `Delivery ${status.replace(/_/g, ' ').toLowerCase()}`,
    message: `${orderLabel} moved to status ${status}.`,
    severity,
    type: 'DELIVERY_STATUS',
    sourceService: 'Deliveries',
    eventType: 'delivery.status.changed',
    recipientRoles: ['LOGISTICS_MANAGER', 'CUSTOMER', 'ADMIN'],
    recipientId: payload.driverId || null,
    createdAt: payload.occurredAt || new Date().toISOString(),
    metadata: {
      deliveryId: payload.deliveryId || null,
      routeId: payload.routeId || null,
      orderId: payload.orderId || null,
      status
    }
  };
}

function mapRouteCompleted(payload) {
  return {
    title: 'Route completed',
    message: `Route ${shortId(payload.routeId)} has been completed. Driver and vehicle ${payload.vehicleId || ''} are free again.`.replace(/\s+/g, ' '),
    severity: 'SUCCESS',
    type: 'ROUTE_COMPLETED',
    sourceService: 'Deliveries',
    eventType: 'route.completed',
    recipientRoles: ['LOGISTICS_MANAGER', 'FLEET_MANAGER', 'ADMIN'],
    recipientId: payload.driverId || null,
    createdAt: payload.occurredAt || new Date().toISOString(),
    metadata: {
      routeId: payload.routeId || null,
      driverId: payload.driverId || null,
      vehicleId: payload.vehicleId || null
    }
  };
}

function mapRouteCancelled(payload) {
  return {
    title: 'Route cancelled',
    message: `Route ${shortId(payload.routeId)} was cancelled. Assigned driver and vehicle are now available.`,
    severity: 'WARNING',
    type: 'ROUTE_CANCELLED',
    sourceService: 'Deliveries',
    eventType: 'route.cancelled',
    recipientRoles: ['LOGISTICS_MANAGER', 'FLEET_MANAGER', 'ADMIN'],
    recipientId: payload.driverId || null,
    createdAt: payload.occurredAt || new Date().toISOString(),
    metadata: {
      routeId: payload.routeId || null,
      driverId: payload.driverId || null,
      vehicleId: payload.vehicleId || null
    }
  };
}

function mapIncidentReported(payload) {
  const incidentType = payload.type ? String(payload.type).replace(/_/g, ' ') : 'Incident';
  return {
    title: `Delivery incident: ${incidentType}`,
    message: `An incident (${incidentType}) was reported on ${payload.orderId ? `Order #${payload.orderId}` : `delivery ${shortId(payload.deliveryId)}`}.`,
    severity: 'CRITICAL',
    type: 'INCIDENT_REPORTED',
    sourceService: 'Deliveries',
    eventType: 'incident.reported',
    recipientRoles: ['LOGISTICS_MANAGER', 'FLEET_MANAGER', 'ADMIN'],
    recipientId: payload.reportedBy || null,
    createdAt: payload.occurredAt || new Date().toISOString(),
    metadata: {
      deliveryId: payload.deliveryId || null,
      orderId: payload.orderId || null,
      incidentType: payload.type || null,
      reportedBy: payload.reportedBy || null
    }
  };
}

function mapReturnEvent(routingKey, payload) {
  const eventType = payload.eventType || routingKey || 'return.updated';
  const rma = payload.rmaNumber || shortId(payload.returnId);
  const status = payload.status ? String(payload.status).replace(/_/g, ' ') : 'UPDATED';
  const isAlert = /REJECTED|DAMAGED|CANCELLED|FAILED/i.test(`${eventType} ${status}`);
  return {
    title: `Return ${rma}: ${status}`,
    message: `Return request ${rma}${payload.orderId ? ` (Order #${payload.orderId})` : ''} recorded event ${eventType}.`,
    severity: isAlert ? 'WARNING' : 'INFO',
    type: 'RETURN_EVENT',
    sourceService: 'Returns',
    eventType,
    recipientRoles: ['LOGISTICS_MANAGER', 'WAREHOUSE_MANAGER', 'ADMIN'],
    recipientId: null,
    createdAt: payload.occurredAt || new Date().toISOString(),
    metadata: {
      returnId: payload.returnId || null,
      rmaNumber: payload.rmaNumber || null,
      orderId: payload.orderId || null,
      packageBarcode: payload.packageBarcode || null,
      status: payload.status || null,
      disposition: payload.disposition || null,
      refundStatus: payload.refundStatus || null
    }
  };
}

function mapGenericEvent(routingKey, payload) {
  if (routingKey === 'notification.send') {
    return {
      title: payload.title || 'System Notification',
      message: payload.message || '',
      severity: payload.severity || 'INFO',
      type: payload.type || 'CUSTOM',
      sourceService: payload.sourceService || 'External',
      eventType: routingKey,
      recipientRoles: payload.recipientRoles || ['ADMIN'],
      recipientId: payload.recipientId || null,
      metadata: payload.metadata || {}
    };
  }

  const prefix = String(routingKey || 'system').split('.')[0];
  const serviceMap = {
    order: 'Orders',
    package: 'Orders',
    storage: 'Storage',
    warehouse: 'Storage',
    bay: 'Storage',
    vehicle: 'Vehicles',
    maintenance: 'Vehicles',
    driver: 'Drivers',
    user: 'Users',
    delivery: 'Deliveries',
    route: 'Deliveries',
    return: 'Returns'
  };

  return {
    title: payload.title || `${serviceMap[prefix] || 'System'} event: ${routingKey}`,
    message: payload.message || `Event "${routingKey}" received from ${serviceMap[prefix] || prefix}.`,
    severity: payload.severity || 'INFO',
    type: String(routingKey || 'EVENT').toUpperCase().replace(/[^A-Z0-9]+/g, '_'),
    sourceService: payload.sourceService || serviceMap[prefix] || 'System',
    eventType: routingKey,
    recipientRoles: payload.recipientRoles || ['ADMIN', 'LOGISTICS_MANAGER'],
    recipientId: payload.recipientId || null,
    metadata: payload
  };
}

function mapDomainEvent(routingKey, payload = {}) {
  switch (routingKey) {
    case 'user.created':
      return mapUserCreated(payload);
    case 'delivery.status.changed':
      return mapDeliveryStatusChanged(payload);
    case 'route.completed':
      return mapRouteCompleted(payload);
    case 'route.cancelled':
      return mapRouteCancelled(payload);
    case 'incident.reported':
      return mapIncidentReported(payload);
    default:
      if (String(routingKey).startsWith('return.')) {
        return mapReturnEvent(routingKey, payload);
      }
      return mapGenericEvent(routingKey, payload);
  }
}

module.exports = { mapDomainEvent };


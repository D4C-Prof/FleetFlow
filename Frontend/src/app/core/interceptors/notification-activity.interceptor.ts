import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { tap } from 'rxjs';
import { API_GATEWAY_URL } from '../api.config';
import { NotificationSeverity } from '../models/fleetflow.models';
import { NotificationsService } from '../services/notifications.service';
import { WorkspaceService } from '../services/workspace.service';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

interface EventDescriptor {
  title: string;
  message: string;
  severity: NotificationSeverity;
  type: string;
  sourceService: string;
  eventType: string;
  recipientRoles: string[];
  recipientId: string | null;
  metadata?: Record<string, unknown>;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function pickString(obj: Record<string, unknown>, ...keys: string[]): string | null {
  for (const key of keys) {
    const v = obj[key];
    if (typeof v === 'string' && v.trim()) return v.trim();
    if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  }
  return null;
}

function describeMutation(
  method: string,
  pathname: string,
  reqBody: unknown,
  resBody: unknown,
  actorRole: string
): EventDescriptor | null {
  const reqObj = asRecord(reqBody);
  const resObj = asRecord(resBody);
  const combined = { ...reqObj, ...resObj };
  const lower = pathname.toLowerCase();

  // Extract a readable ID from URL if present (e.g. /api/orders/12 -> 12)
  const segments = pathname.split('/').filter(Boolean);
  const lastSeg = segments[segments.length - 1] || '';

  const verb =
    method === 'POST' ? 'created' :
    method === 'DELETE' ? 'deleted' :
    'updated';

  // 1. Users microservice
  if (lower.startsWith('/api/users')) {
    const userId = pickString(resObj, 'id', 'userId') || pickString(reqObj, 'id');
    const name = [pickString(combined, 'firstName'), pickString(combined, 'lastName')]
      .filter(Boolean)
      .join(' ');
    const label = name || pickString(combined, 'email') || lastSeg;
    const role = pickString(combined, 'role');
    const action = lower.includes('/deactivate')
      ? 'deactivated'
      : lower.includes('/activate')
        ? 'activated'
        : lower.includes('/role')
          ? 'role updated'
          : verb;

    return {
      title: `User ${action}`,
      message: `${label}${role ? ` (${role.replace(/_/g, ' ')})` : ''} was ${action} by ${actorRole.replace(/_/g, ' ')}.`,
      severity: method === 'DELETE' || action === 'deactivated' ? 'WARNING' : 'INFO',
      type: `USER_${action.toUpperCase().replace(/\s+/g, '_')}`,
      sourceService: 'Users',
      eventType: `user.${action.replace(/\s+/g, '_')}`,
      recipientRoles: ['ADMIN', 'LOGISTICS_MANAGER'],
      recipientId: role === 'DRIVER' ? userId : null,
      metadata: { userId, role, path: pathname }
    };
  }

  // 2. Orders & Packages microservice
  if (lower.startsWith('/api/orders') || lower.startsWith('/api/packages')) {
    const isPackage = lower.startsWith('/api/packages');
    const entity = isPackage ? 'Package' : 'Order';
    const ref =
      pickString(combined, 'barcode', 'trackingNumber', 'orderNumber', 'id') ||
      (lastSeg !== 'orders' && lastSeg !== 'packages' ? lastSeg : '');
    const status = pickString(combined, 'status');

    return {
      title: `${entity} ${status ? status.replace(/_/g, ' ').toLowerCase() : verb}`,
      message: `${entity}${ref ? ` ${ref}` : ''} was ${verb}${status ? ` (status: ${status})` : ''}.`,
      severity: method === 'DELETE' ? 'WARNING' : 'INFO',
      type: `${entity.toUpperCase()}_${verb.toUpperCase()}`,
      sourceService: 'Orders',
      eventType: `${entity.toLowerCase()}.${verb}`,
      recipientRoles: ['LOGISTICS_MANAGER', 'WAREHOUSE_MANAGER', 'CUSTOMER', 'ADMIN'],
      recipientId: null,
      metadata: { ref, status, path: pathname }
    };
  }

  // 3. Storage microservice (warehouses, bays, allocations)
  if (
    lower.startsWith('/api/warehouses') ||
    lower.startsWith('/api/bays') ||
    lower.startsWith('/api/allocations')
  ) {
    const entity = lower.startsWith('/api/warehouses')
      ? 'Warehouse'
      : lower.startsWith('/api/bays')
        ? 'Storage bay'
        : 'Allocation';
    const isRelease = lower.includes('release');
    const action = isRelease ? 'released' : verb;
    const label = pickString(combined, 'name', 'code', 'barcode', 'packageBarcode', 'id') || '';

    return {
      title: `${entity} ${action}`,
      message: `${entity}${label ? ` ${label}` : ''} was ${action}.`,
      severity: method === 'DELETE' || isRelease ? 'WARNING' : 'INFO',
      type: `STORAGE_${entity.toUpperCase().replace(/\s+/g, '_')}_${action.toUpperCase()}`,
      sourceService: 'Storage',
      eventType: `storage.${action}`,
      recipientRoles: ['WAREHOUSE_MANAGER', 'LOGISTICS_MANAGER', 'ADMIN'],
      recipientId: null,
      metadata: { entity, label, path: pathname }
    };
  }

  // 4. Vehicles & Maintenance microservice
  if (lower.startsWith('/vmapi')) {
    const isMaintenance = lower.includes('maintenance');
    const entity = isMaintenance ? 'Maintenance' : 'Vehicle';
    const label =
      pickString(combined, 'licensePlate', 'plateNumber', 'registrationNumber', 'model', 'vehicleId', 'id') || '';
    const status = pickString(combined, 'status');

    return {
      title: `${entity} ${status ? status.replace(/_/g, ' ').toLowerCase() : verb}`,
      message: `${entity}${label ? ` (${label})` : ''} was ${verb}${status ? ` — status: ${status}` : ''}.`,
      severity: isMaintenance || method === 'DELETE' ? 'WARNING' : 'INFO',
      type: `VEHICLE_${entity.toUpperCase()}_${verb.toUpperCase()}`,
      sourceService: 'Vehicles',
      eventType: `vehicle.${isMaintenance ? 'maintenance' : verb}`,
      recipientRoles: isMaintenance
        ? ['FLEET_MANAGER', 'LOGISTICS_MANAGER', 'DRIVER', 'ADMIN']
        : ['FLEET_MANAGER', 'LOGISTICS_MANAGER', 'ADMIN'],
      recipientId: null,
      metadata: { label, status, path: pathname }
    };
  }

  // 5. Drivers & Assignments microservice
  if (lower.startsWith('/api/drivers')) {
    const isHiccup = lower.includes('hiccup');
    const driverId = pickString(combined, 'driverId', 'userId');
    const vehicleId = pickString(combined, 'vehicleId');
    const title = isHiccup ? 'Driver hiccup reported' : `Driver assignment ${verb}`;
    const message = isHiccup
      ? `A hiccup was reported for driver assignment${vehicleId ? ` (vehicle ${vehicleId})` : ''}.`
      : `Driver assignment${vehicleId ? ` for vehicle ${vehicleId}` : ''} was ${verb}.`;

    return {
      title,
      message,
      severity: isHiccup ? 'WARNING' : 'INFO',
      type: isHiccup ? 'DRIVER_HICCUP' : `DRIVER_ASSIGNMENT_${verb.toUpperCase()}`,
      sourceService: 'Drivers',
      eventType: isHiccup ? 'driver.hiccup' : `driver.assignment.${verb}`,
      recipientRoles: ['FLEET_MANAGER', 'LOGISTICS_MANAGER', 'ADMIN'],
      recipientId: driverId,
      metadata: { driverId, vehicleId, path: pathname }
    };
  }

  // 6. Deliveries & Routes microservice
  if (lower.startsWith('/api/routes') || lower.startsWith('/api/deliveries')) {
    const isRoute = lower.startsWith('/api/routes');
    const isIncident = lower.includes('incident');
    const isStart = lower.includes('start');
    const isCancel = lower.includes('cancel');
    const isComplete = lower.includes('complete');
    const isAssign = lower.includes('assign');
    const isOptimize = lower.includes('optimize');

    const driverId = pickString(combined, 'driverId', 'assignedDriverId', 'reportedBy');
    const status = pickString(combined, 'status');
    const ref = pickString(combined, 'orderId', 'routeId', 'deliveryId', 'id') || '';

    let title = `${isRoute ? 'Route' : 'Delivery'} ${verb}`;
    let severity: NotificationSeverity = 'INFO';
    let eventType = `${isRoute ? 'route' : 'delivery'}.${verb}`;

    if (isIncident) {
      title = 'Delivery incident reported';
      severity = 'CRITICAL';
      eventType = 'incident.reported';
    } else if (isCancel) {
      title = 'Route cancelled';
      severity = 'WARNING';
      eventType = 'route.cancelled';
    } else if (isComplete || status === 'DELIVERED') {
      title = isRoute ? 'Route completed' : 'Delivery completed';
      severity = 'SUCCESS';
      eventType = isRoute ? 'route.completed' : 'delivery.status.changed';
    } else if (isStart) {
      title = 'Route started';
      severity = 'INFO';
      eventType = 'route.started';
    } else if (isAssign) {
      title = 'Route assigned to driver';
      severity = 'INFO';
      eventType = 'route.assigned';
    } else if (isOptimize) {
      title = 'Route stops optimized';
      severity = 'INFO';
      eventType = 'route.optimized';
    } else if (status) {
      title = `Delivery ${status.replace(/_/g, ' ').toLowerCase()}`;
      severity = status === 'FAILED' ? 'CRITICAL' : status === 'RESCHEDULED' ? 'WARNING' : 'INFO';
      eventType = 'delivery.status.changed';
    }

    return {
      title,
      message: `${title}${ref ? ` (#${ref})` : ''}${status ? ` — ${status}` : ''}.`,
      severity,
      type: eventType.toUpperCase().replace(/[^A-Z0-9]+/g, '_'),
      sourceService: 'Deliveries',
      eventType,
      recipientRoles: ['LOGISTICS_MANAGER', 'FLEET_MANAGER', 'CUSTOMER', 'ADMIN'],
      recipientId: driverId,
      metadata: { ref, status, driverId, path: pathname }
    };
  }

  // 7. Returns microservice
  if (lower.startsWith('/api/returns')) {
    const rma = pickString(combined, 'rmaNumber', 'id') || '';
    const status = pickString(combined, 'status');
    return {
      title: `Return ${status ? status.replace(/_/g, ' ').toLowerCase() : verb}`,
      message: `Return request${rma ? ` ${rma}` : ''} was ${verb}.`,
      severity: method === 'DELETE' ? 'WARNING' : 'INFO',
      type: `RETURN_${verb.toUpperCase()}`,
      sourceService: 'Returns',
      eventType: `return.${verb}`,
      recipientRoles: ['LOGISTICS_MANAGER', 'WAREHOUSE_MANAGER', 'CUSTOMER', 'ADMIN'],
      recipientId: null,
      metadata: { rma, status, path: pathname }
    };
  }

  return null;
}

export const notificationActivityInterceptor: HttpInterceptorFn = (req, next) => {
  if (!MUTATING_METHODS.has(req.method.toUpperCase())) {
    return next(req);
  }

  // Only watch requests going through the API Gateway, and never loop on /api/notifications
  if (!req.url.startsWith(API_GATEWAY_URL) || req.url.includes('/api/notifications')) {
    return next(req);
  }

  const notifications = inject(NotificationsService);
  const ws = inject(WorkspaceService);

  return next(req).pipe(
    tap({
      next: (event) => {
        if (!(event instanceof HttpResponse) || event.status >= 400) return;
        let pathname = req.url;
        try {
          pathname = new URL(req.url).pathname;
        } catch {
          // keep raw URL
        }
        const descriptor = describeMutation(
          req.method.toUpperCase(),
          pathname,
          req.body,
          event.body,
          ws.activeRole()
        );
        if (descriptor) {
          notifications.emitChange(descriptor);
        }
      }
    })
  );
};

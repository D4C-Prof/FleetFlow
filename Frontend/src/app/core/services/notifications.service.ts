import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, OnDestroy, computed, effect, inject, signal } from '@angular/core';
import { API_GATEWAY_URL } from '../api.config';
import { NotificationItem, NotificationListResponse } from '../models/fleetflow.models';
import { ToastService } from './toast.service';
import { WorkspaceService } from './workspace.service';

@Injectable({ providedIn: 'root' })
export class NotificationsService implements OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly ws = inject(WorkspaceService);
  private readonly toast = inject(ToastService);

  private readonly baseUrl = `${API_GATEWAY_URL}/api/notifications`;
  private eventSource: EventSource | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private destroyed = false;

  readonly notifications = signal<NotificationItem[]>([]);
  readonly loading = signal<boolean>(false);
  readonly connected = signal<boolean>(false);
  readonly offline = signal<boolean>(false);

  readonly unreadCount = computed(
    () => this.notifications().filter((n) => !n.read).length
  );

  constructor() {
    effect(() => {
      const role = this.ws.activeRole();
      const driverId = role === 'DRIVER' ? this.ws.actingDriverId() : '';
      this.reload(role, driverId);
      this.connectStream(role, driverId);
    });
  }

  private buildParams(role: string, recipientId?: string): HttpParams {
    let params = new HttpParams().set('role', role);
    if (recipientId) {
      params = params.set('recipientId', recipientId);
    }
    return params;
  }

  reload(role = this.ws.activeRole(), recipientId = role === 'DRIVER' ? this.ws.actingDriverId() : ''): void {
    this.loading.set(true);
    const params = this.buildParams(role, recipientId).set('limit', '50');
    this.http.get<NotificationListResponse>(this.baseUrl, { params }).subscribe({
      next: (res) => {
        this.notifications.set(Array.isArray(res.items) ? res.items : []);
        this.offline.set(false);
        this.loading.set(false);
      },
      error: () => {
        this.offline.set(true);
        this.loading.set(false);
      }
    });
  }

  private connectStream(role: string, recipientId?: string): void {
    this.disconnectStream();
    if (this.destroyed || typeof EventSource === 'undefined') return;

    const query = new URLSearchParams({ role });
    if (recipientId) query.set('recipientId', recipientId);

    try {
      const es = new EventSource(`${this.baseUrl}/stream?${query.toString()}`);
      this.eventSource = es;

      es.addEventListener('connected', () => {
        this.connected.set(true);
        this.offline.set(false);
      });

      es.addEventListener('notification', (event: MessageEvent) => {
        try {
          const incoming = JSON.parse(event.data) as NotificationItem;
          this.notifications.update((list) => {
            if (list.some((n) => n.id === incoming.id)) return list;
            return [incoming, ...list].slice(0, 50);
          });
          this.offline.set(false);

          if (incoming.severity === 'CRITICAL' || incoming.severity === 'WARNING') {
            this.toast.error(`${incoming.title}: ${incoming.message}`);
          } else if (incoming.severity === 'SUCCESS') {
            this.toast.success(incoming.title);
          } else {
            this.toast.info(incoming.title);
          }
        } catch {
          // ignore malformed SSE payload
        }
      });

      es.onerror = () => {
        this.connected.set(false);
        es.close();
        if (this.eventSource === es) {
          this.eventSource = null;
        }
        if (!this.destroyed && !this.reconnectTimer) {
          this.reconnectTimer = setTimeout(() => {
            this.reconnectTimer = null;
            const currentRole = this.ws.activeRole();
            const currentDriver = currentRole === 'DRIVER' ? this.ws.actingDriverId() : '';
            this.connectStream(currentRole, currentDriver);
          }, 8000);
        }
      };
    } catch {
      this.connected.set(false);
    }
  }

  private disconnectStream(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
    this.connected.set(false);
  }

  markAsRead(id: string): void {
    const target = this.notifications().find((n) => n.id === id);
    if (!target || target.read) return;

    this.notifications.update((list) =>
      list.map((n) => (n.id === id ? { ...n, read: true, readAt: new Date().toISOString() } : n))
    );

    this.http.patch<NotificationItem>(`${this.baseUrl}/${id}/read`, {}).subscribe({
      error: () => this.reload()
    });
  }

  markAllAsRead(): void {
    const role = this.ws.activeRole();
    const recipientId = role === 'DRIVER' ? this.ws.actingDriverId() : '';
    const params = this.buildParams(role, recipientId);

    this.notifications.update((list) =>
      list.map((n) => (n.read ? n : { ...n, read: true, readAt: new Date().toISOString() }))
    );

    this.http.patch<{ updated: number }>(`${this.baseUrl}/read-all`, {}, { params }).subscribe({
      next: () => this.toast.success('All notifications marked as read.'),
      error: () => this.reload(role, recipientId)
    });
  }

  deleteNotification(id: string): void {
    this.notifications.update((list) => list.filter((n) => n.id !== id));
    this.http.delete(`${this.baseUrl}/${id}`).subscribe({
      error: () => this.reload()
    });
  }

  clearRead(): void {
    const role = this.ws.activeRole();
    const recipientId = role === 'DRIVER' ? this.ws.actingDriverId() : '';
    const params = this.buildParams(role, recipientId).set('readOnly', 'true');

    this.http.delete<{ removed: number }>(this.baseUrl, { params }).subscribe({
      next: (res) => {
        this.notifications.update((list) => list.filter((n) => !n.read));
        if (res.removed > 0) {
          this.toast.info(`Cleared ${res.removed} read notification${res.removed === 1 ? '' : 's'}.`);
        }
      },
      error: () => this.toast.error('Could not clear read notifications.')
    });
  }

  emitChange(payload: Partial<NotificationItem> & { title: string; message: string }): void {
    this.http.post<NotificationItem>(this.baseUrl, payload).subscribe({
      next: (created) => {
        const activeRole = this.ws.activeRole();
        const activeDriverId = activeRole === 'DRIVER' ? this.ws.actingDriverId() : '';
        const isInterested =
          (!created.recipientRoles.length && !created.recipientId) ||
          created.recipientRoles.includes('ALL') ||
          created.recipientRoles.includes(activeRole) ||
          (Boolean(activeDriverId) && created.recipientId === activeDriverId);

        if (isInterested) {
          this.notifications.update((list) => {
            if (list.some((n) => n.id === created.id)) return list;
            return [created, ...list].slice(0, 50);
          });
        }
      },
      error: () => {
        // Non-blocking: app actions succeed even if Notifications is temporarily offline
      }
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.disconnectStream();
  }
}


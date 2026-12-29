import { CommonModule } from '@angular/common';
import { Component, ElementRef, HostListener, computed, inject, signal } from '@angular/core';
import { NotificationItem } from '../../core/models/fleetflow.models';
import { NotificationsService } from '../../core/services/notifications.service';
import { IconComponent } from './icon.component';

type FilterTab = 'all' | 'unread' | 'alerts';

@Component({
  selector: 'ff-notification-center',
  imports: [CommonModule, IconComponent],
  template: `
    <div class="notif-anchor">
      <button
        type="button"
        class="notif-trigger"
        [class.open]="open()"
        [attr.aria-expanded]="open()"
        aria-haspopup="true"
        aria-label="Open notifications"
        (click)="toggle()"
      >
        <ff-icon name="bell" [size]="18" />
        @if (service.unreadCount() > 0) {
          <span class="notif-badge" aria-label="Unread notifications">
            {{ service.unreadCount() > 99 ? '99+' : service.unreadCount() }}
          </span>
        }
      </button>

      @if (open()) {
        <section class="notif-panel" role="dialog" aria-label="Notification center">
          <header class="notif-header">
            <div class="notif-title-group">
              <h3>Notifications</h3>
              <span
                class="notif-status"
                [class.live]="service.connected()"
                [class.offline]="service.offline()"
              >
                <span class="status-dot"></span>
                {{ service.connected() ? 'Live' : service.offline() ? 'Offline' : 'Polling' }}
              </span>
            </div>

            <div class="notif-header-actions">
              <button
                type="button"
                class="link-btn"
                title="Refresh notifications"
                (click)="service.reload()"
              >
                <ff-icon name="refresh" [size]="14" />
              </button>
              @if (service.unreadCount() > 0) {
                <button type="button" class="link-btn" (click)="service.markAllAsRead()">
                  Mark all read
                </button>
              }
            </div>
          </header>

          <div class="notif-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              class="notif-tab"
              [class.active]="activeTab() === 'all'"
              (click)="activeTab.set('all')"
            >
              All ({{ service.notifications().length }})
            </button>
            <button
              type="button"
              role="tab"
              class="notif-tab"
              [class.active]="activeTab() === 'unread'"
              (click)="activeTab.set('unread')"
            >
              Unread ({{ service.unreadCount() }})
            </button>
            <button
              type="button"
              role="tab"
              class="notif-tab"
              [class.active]="activeTab() === 'alerts'"
              (click)="activeTab.set('alerts')"
            >
              Alerts ({{ alertCount() }})
            </button>
          </div>

          @if (service.offline()) {
            <div class="notif-offline-banner">
              Notifications service is currently unreachable via API Gateway.
            </div>
          }

          <div class="notif-list">
            @if (service.loading() && service.notifications().length === 0) {
              <div class="notif-empty">Loading notifications...</div>
            } @else if (filteredItems().length === 0) {
              <div class="notif-empty">
                <ff-icon name="check" [size]="22" />
                <span>You're all caught up.</span>
              </div>
            } @else {
              @for (item of filteredItems(); track item.id) {
                <article
                  class="notif-item"
                  [class.unread]="!item.read"
                  [attr.data-severity]="item.severity"
                  (click)="service.markAsRead(item.id)"
                >
                  <span class="severity-bar" [class]="'sev-' + item.severity.toLowerCase()"></span>

                  <div class="notif-body">
                    <div class="notif-row">
                      <span class="notif-item-title">{{ item.title }}</span>
                      <button
                        type="button"
                        class="notif-delete"
                        title="Delete notification"
                        aria-label="Delete notification"
                        (click)="onDelete($event, item)"
                      >
                        <ff-icon name="trash" [size]="13" />
                      </button>
                    </div>
                    <p class="notif-message">{{ item.message }}</p>
                    <div class="notif-meta">
                      <span class="service-pill">{{ item.sourceService }}</span>
                      <span class="notif-time">{{ relativeTime(item.createdAt) }}</span>
                      @if (!item.read) {
                        <span class="unread-dot" title="Unread"></span>
                      }
                    </div>
                  </div>
                </article>
              }
            }
          </div>

          @if (hasReadItems()) {
            <footer class="notif-footer">
              <button type="button" class="link-btn muted" (click)="service.clearRead()">
                Clear read notifications
              </button>
            </footer>
          }
        </section>
      }
    </div>
  `,
  styles: [`
    .notif-anchor {
      position: relative;
      display: inline-flex;
      align-items: center;
    }

    .notif-trigger {
      position: relative;
      width: 36px;
      height: 36px;
      border-radius: 7px;
      border: 1px solid var(--ff-border);
      background: var(--ff-surface);
      color: var(--ff-text);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: background 150ms var(--ff-ease), border-color 150ms var(--ff-ease), color 150ms var(--ff-ease);
    }

    .notif-trigger:hover,
    .notif-trigger.open {
      background: var(--ff-primary-soft);
      border-color: var(--ff-primary);
      color: var(--ff-primary);
    }

    .notif-badge {
      position: absolute;
      top: -5px;
      right: -6px;
      min-width: 18px;
      height: 18px;
      padding: 0 5px;
      border-radius: 999px;
      background: var(--ff-danger);
      color: #ffffff;
      font-size: 0.68rem;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      line-height: 1;
      border: 2px solid var(--ff-surface);
      font-variant-numeric: tabular-nums;
    }

    .notif-panel {
      position: absolute;
      top: calc(100% + 8px);
      right: 0;
      width: min(390px, calc(100vw - 24px));
      background: var(--ff-surface);
      border: 1px solid var(--ff-border);
      border-radius: var(--ff-radius);
      box-shadow: 0 16px 40px rgba(16, 35, 42, 0.16);
      z-index: 120;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .notif-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      padding: 0.75rem 0.95rem;
      border-bottom: 1px solid var(--ff-border);
      background: var(--ff-surface);
    }

    .notif-title-group {
      display: flex;
      align-items: center;
      gap: 0.55rem;
    }

    .notif-title-group h3 {
      font-size: 0.92rem;
      font-weight: 600;
    }

    .notif-status {
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
      font-size: 0.7rem;
      font-weight: 600;
      color: var(--ff-text-muted);
      padding: 0.12rem 0.45rem;
      border-radius: 999px;
      background: var(--ff-surface-muted);
    }

    .status-dot {
      width: 6px;
      height: 6px;
      border-radius: 999px;
      background: var(--ff-warning);
    }

    .notif-status.live {
      color: var(--ff-success);
      background: #e9f7ef;
    }

    .notif-status.live .status-dot {
      background: var(--ff-success);
    }

    .notif-status.offline {
      color: var(--ff-danger);
      background: #fdecec;
    }

    .notif-status.offline .status-dot {
      background: var(--ff-danger);
    }

    .notif-header-actions {
      display: flex;
      align-items: center;
      gap: 0.55rem;
    }

    .link-btn {
      background: none;
      border: none;
      padding: 0.2rem 0.3rem;
      font-family: inherit;
      font-size: 0.74rem;
      font-weight: 600;
      color: var(--ff-primary);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
      border-radius: 4px;
    }

    .link-btn:hover {
      background: var(--ff-primary-soft);
    }

    .link-btn.muted {
      color: var(--ff-text-muted);
    }

    .notif-tabs {
      display: flex;
      gap: 0.25rem;
      padding: 0.45rem 0.95rem;
      border-bottom: 1px solid var(--ff-border);
      background: #faf9f5;
    }

    .notif-tab {
      background: transparent;
      border: 1px solid transparent;
      border-radius: 6px;
      padding: 0.24rem 0.6rem;
      font-family: inherit;
      font-size: 0.74rem;
      font-weight: 600;
      color: var(--ff-text-muted);
      cursor: pointer;
    }

    .notif-tab:hover {
      color: var(--ff-text);
      background: var(--ff-surface-muted);
    }

    .notif-tab.active {
      background: var(--ff-surface);
      color: var(--ff-primary);
      border-color: var(--ff-border);
    }

    .notif-offline-banner {
      padding: 0.5rem 0.95rem;
      font-size: 0.75rem;
      color: var(--ff-warning);
      background: #fef3c7;
      border-bottom: 1px solid #fde68a;
    }

    .notif-list {
      max-height: 360px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
    }

    .notif-empty {
      padding: 2rem 1rem;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.45rem;
      color: var(--ff-text-muted);
      font-size: 0.82rem;
    }

    .notif-item {
      display: flex;
      gap: 0.65rem;
      padding: 0.72rem 0.95rem;
      border-bottom: 1px solid var(--ff-border);
      cursor: pointer;
      transition: background 120ms var(--ff-ease);
    }

    .notif-item:last-child {
      border-bottom: none;
    }

    .notif-item:hover {
      background: #f8f7f2;
    }

    .notif-item.unread {
      background: #f2f9fa;
    }

    .notif-item.unread:hover {
      background: #e8f4f5;
    }

    .severity-bar {
      width: 3px;
      border-radius: 999px;
      flex-shrink: 0;
      background: var(--ff-info);
    }

    .sev-info { background: var(--ff-info); }
    .sev-success { background: var(--ff-success); }
    .sev-warning { background: var(--ff-warning); }
    .sev-critical { background: var(--ff-danger); }

    .notif-body {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 0.22rem;
    }

    .notif-row {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 0.4rem;
    }

    .notif-item-title {
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--ff-text);
      line-height: 1.25;
    }

    .notif-delete {
      background: none;
      border: none;
      color: var(--ff-text-muted);
      padding: 0.1rem;
      cursor: pointer;
      border-radius: 4px;
      opacity: 0.6;
      flex-shrink: 0;
    }

    .notif-delete:hover {
      opacity: 1;
      color: var(--ff-danger);
      background: #fdecec;
    }

    .notif-message {
      margin: 0;
      font-size: 0.78rem;
      color: var(--ff-text-muted);
      line-height: 1.38;
    }

    .notif-meta {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin-top: 0.15rem;
      font-size: 0.7rem;
      color: var(--ff-text-muted);
    }

    .service-pill {
      background: var(--ff-surface-muted);
      color: var(--ff-text);
      font-weight: 600;
      padding: 0.08rem 0.42rem;
      border-radius: 4px;
      font-size: 0.68rem;
    }

    .unread-dot {
      width: 7px;
      height: 7px;
      border-radius: 999px;
      background: var(--ff-primary);
      margin-left: auto;
    }

    .notif-footer {
      padding: 0.5rem 0.95rem;
      border-top: 1px solid var(--ff-border);
      background: #faf9f5;
      display: flex;
      justify-content: flex-end;
    }
  `]
})
export class NotificationCenterComponent {
  private readonly host = inject(ElementRef<HTMLElement>);
  readonly service = inject(NotificationsService);

  readonly open = signal(false);
  readonly activeTab = signal<FilterTab>('all');

  readonly alertCount = computed(
    () =>
      this.service
        .notifications()
        .filter((n) => n.severity === 'WARNING' || n.severity === 'CRITICAL').length
  );

  readonly hasReadItems = computed(
    () => this.service.notifications().some((n) => n.read)
  );

  readonly filteredItems = computed(() => {
    const items = this.service.notifications();
    const tab = this.activeTab();
    if (tab === 'unread') return items.filter((n) => !n.read);
    if (tab === 'alerts') {
      return items.filter((n) => n.severity === 'WARNING' || n.severity === 'CRITICAL');
    }
    return items;
  });

  toggle(): void {
    const next = !this.open();
    this.open.set(next);
    if (next) {
      this.service.reload();
    }
  }

  onDelete(event: MouseEvent, item: NotificationItem): void {
    event.stopPropagation();
    this.service.deleteNotification(item.id);
  }

  relativeTime(iso: string): string {
    const ts = new Date(iso).getTime();
    if (Number.isNaN(ts)) return '';
    const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 60) return 'Just now';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDays = Math.floor(diffHr / 24);
    return `${diffDays}d ago`;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.open()) return;
    if (!this.host.nativeElement.contains(event.target as Node)) {
      this.open.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.open.set(false);
  }
}


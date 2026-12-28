import { Component, EventEmitter, HostListener, Input, Output } from '@angular/core';
import { IconComponent } from './icon.component';

@Component({
  selector: 'ff-drawer',
  imports: [IconComponent],
  template: `
    @if (open) {
      <div class="drawer-backdrop" (click)="close.emit()"></div>
      <aside class="drawer-panel" [style.max-width.px]="width" role="dialog" [attr.aria-label]="title">
        <header class="drawer-header">
          <div>
            <h2>{{ title }}</h2>
            @if (subtitle) {
              <p class="drawer-sub">{{ subtitle }}</p>
            }
          </div>
          <button type="button" class="btn btn-sm" (click)="close.emit()" aria-label="Close panel">
            <ff-icon name="close" [size]="15" />
          </button>
        </header>
        <div class="drawer-body">
          <ng-content />
        </div>
      </aside>
    }
  `,
  styles: [`
    .drawer-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(16, 35, 42, 0.36);
      z-index: 1000;
    }
    .drawer-panel {
      position: fixed;
      top: 0;
      right: 0;
      bottom: 0;
      width: 100%;
      background: var(--ff-surface);
      border-left: 1px solid var(--ff-border);
      box-shadow: var(--ff-shadow-drawer);
      z-index: 1001;
      display: flex;
      flex-direction: column;
      animation: drawer-slide 180ms var(--ff-ease);
    }
    @keyframes drawer-slide {
      from { transform: translateX(24px); opacity: 0.92; }
      to { transform: translateX(0); opacity: 1; }
    }
    .drawer-header {
      padding: 1rem 1.25rem;
      border-bottom: 1px solid var(--ff-border);
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 0.75rem;
      background: var(--ff-bg);
    }
    .drawer-header h2 {
      font-size: 1.05rem;
    }
    .drawer-sub {
      margin: 0.2rem 0 0;
      font-size: 0.8rem;
      color: var(--ff-text-muted);
    }
    .drawer-body {
      padding: 1.25rem;
      overflow-y: auto;
      flex: 1;
    }
  `]
})
export class DrawerComponent {
  @Input() open = false;
  @Input() title = '';
  @Input() subtitle = '';
  @Input() width = 520;
  @Output() close = new EventEmitter<void>();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open) {
      this.close.emit();
    }
  }
}

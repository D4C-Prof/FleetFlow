import { Component, Input } from '@angular/core';

export interface ChainStage {
  label: string;
  detail: string;
  state: 'done' | 'active' | 'blocked' | 'pending';
}

@Component({
  selector: 'ff-manifest-chain',
  template: `
    <div class="chain-strip" role="list" aria-label="Operational manifest chain">
      @for (stage of stages; track stage.label; let last = $last) {
        <div class="chain-node" [class]="'state-' + stage.state" role="listitem">
          <div class="node-head">
            <span class="node-dot"></span>
            <span class="node-label">{{ stage.label }}</span>
          </div>
          <div class="node-detail">{{ stage.detail }}</div>
        </div>
        @if (!last) {
          <div class="chain-connector" aria-hidden="true">→</div>
        }
      }
    </div>
  `,
  styles: [`
    .chain-strip {
      display: flex;
      align-items: stretch;
      gap: 0.4rem;
      overflow-x: auto;
      padding: 0.65rem 0.75rem;
      background: var(--ff-bg);
      border: 1px solid var(--ff-border);
      border-radius: var(--ff-radius);
    }
    .chain-node {
      flex: 1;
      min-width: 130px;
      padding: 0.45rem 0.6rem;
      border-radius: var(--ff-radius-sm);
      background: var(--ff-surface);
      border: 1px solid var(--ff-border);
    }
    .chain-node.state-done {
      border-color: #bbf7d0;
      background: #f0fdf4;
    }
    .chain-node.state-active {
      border-color: #93c5cd;
      background: var(--ff-primary-soft);
    }
    .chain-node.state-blocked {
      border-color: #fecaca;
      background: #fef2f2;
    }
    .node-head {
      display: flex;
      align-items: center;
      gap: 0.4rem;
    }
    .node-dot {
      width: 8px;
      height: 8px;
      border-radius: 999px;
      background: var(--ff-border-strong);
      flex-shrink: 0;
    }
    .state-done .node-dot { background: var(--ff-success); }
    .state-active .node-dot { background: var(--ff-primary); }
    .state-blocked .node-dot { background: var(--ff-danger); }
    .node-label {
      font-size: 0.76rem;
      font-weight: 600;
      color: var(--ff-text);
    }
    .node-detail {
      margin-top: 0.2rem;
      font-size: 0.75rem;
      color: var(--ff-text-muted);
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .chain-connector {
      display: flex;
      align-items: center;
      color: var(--ff-text-muted);
      font-size: 0.85rem;
      font-weight: 600;
    }
  `]
})
export class ManifestChainComponent {
  @Input({ required: true }) stages: ChainStage[] = [];
}

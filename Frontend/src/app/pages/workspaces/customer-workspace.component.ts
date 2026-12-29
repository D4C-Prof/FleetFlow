import { CommonModule } from '@angular/common';
import { Component, OnInit, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  OrderRequest,
  OrderTrackingDTO,
  PackageDTO,
  PackageRequest,
  ShipmentOrderDTO
} from '../../core/models/fleetflow.models';
import { OrdersService } from '../../core/services/orders.service';
import { ToastService } from '../../core/services/toast.service';
import { WorkspaceService } from '../../core/services/workspace.service';
import { DrawerComponent } from '../../shared/components/drawer.component';
import { IconComponent } from '../../shared/components/icon.component';
import { ChainStage, ManifestChainComponent } from '../../shared/components/manifest-chain.component';

@Component({
  selector: 'app-customer-workspace',
  imports: [CommonModule, FormsModule, DrawerComponent, IconComponent, ManifestChainComponent],
  template: `
    <div class="page-header">
      <div>
        <h1>Customer Shipment Portal</h1>
        <p class="page-subtitle">Place shipment orders, manage pending shipments, and track package barcodes</p>
      </div>
      <div class="header-actions">
        <button class="btn" (click)="loadOrders()">
          <ff-icon name="refresh" [size]="15" />
          Refresh
        </button>
        <button class="btn btn-primary" (click)="openNewOrder()">
          <ff-icon name="plus" [size]="15" />
          New Shipment
        </button>
      </div>
    </div>

    @if (ws.activeSection() === 'orders') {
      <section class="card">
        <div class="card-title">
          <span>Orders for Customer {{ ws.customerId() ? '(' + (ws.customerId() | slice:0:8) + '…)' : '' }} ({{ orders().length }})</span>
        </div>
        @if (orders().length === 0) {
          <div class="empty-state">
            <strong>No orders for selected Customer</strong>
            Select a CUSTOMER account in the topbar or submit a new shipment.
          </div>
        } @else {
          <div class="table-wrap">
            <table>
              <thead>
                <tr><th>Order ID</th><th>Origin → Destination</th><th>Packages</th><th>Weight</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                @for (o of orders(); track o.id) {
                  <tr>
                    <td class="mono">#{{ o.id }}</td>
                    <td>{{ o.origin }} → {{ o.destination }}</td>
                    <td class="num">{{ o.packages.length }}</td>
                    <td class="num">{{ o.totalWeight }} kg</td>
                    <td><span class="badge badge-info">{{ o.status }}</span></td>
                    <td class="actions-cell">
                      <button class="btn btn-sm btn-primary" (click)="jumpToTrack(o.id)">Track</button>
                      @if (o.status === 'PENDING' || o.status === 'CONFIRMED') {
                        <button class="btn btn-sm" (click)="openEditOrder(o)">Edit</button>
                        <button class="btn btn-sm btn-danger" (click)="cancelOrder(o)">Cancel</button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    }

    @if (ws.activeSection() === 'tracking') {
      <div class="split-2 mb-1">
        <section class="card">
          <div class="card-title"><span>Track by Order ID</span></div>
          <div class="toolbar">
            <input [(ngModel)]="trackOrderId" type="number" placeholder="Order ID" style="flex:1;" />
            <button class="btn btn-primary" (click)="trackByOrder()">Track Order</button>
          </div>
          @if (tracking()) {
            <ff-manifest-chain class="mb-1" [stages]="orderChain(tracking()!)" />
            <p class="mt-1"><strong>#{{ tracking()!.orderId }}</strong> · {{ tracking()!.origin }} → {{ tracking()!.destination }}</p>
            @for (p of tracking()!.packages; track p.id) {
              <div style="display:flex; justify-content:space-between; padding:0.4rem 0; border-top:1px solid var(--ff-border);">
                <span class="mono">{{ p.barcode }}</span>
                <span class="badge badge-teal">{{ p.status }}</span>
              </div>
            }
          }
        </section>

        <section class="card">
          <div class="card-title"><span>Lookup Package Barcode</span></div>
          <div class="toolbar">
            <input [(ngModel)]="barcodeSearch" placeholder="PKG-..." style="flex:1;" />
            <button class="btn btn-primary" (click)="lookupBarcode()">Lookup</button>
          </div>
          @if (foundPackage()) {
            <div class="notice-box notice-box-info">
              <div><strong class="mono">{{ foundPackage()!.barcode }}</strong></div>
              <div>Status: <span class="badge badge-teal">{{ foundPackage()!.status }}</span></div>
              <div>Weight: {{ foundPackage()!.weight }} kg ({{ foundPackage()!.length }}×{{ foundPackage()!.width }}×{{ foundPackage()!.height }} cm)</div>
            </div>
          }
        </section>
      </div>
    }

    <ff-drawer [open]="drawerOpen()" [title]="editingId() ? 'Edit Shipment Order' : 'New Shipment Order'" (close)="drawerOpen.set(false)">
      <form (ngSubmit)="submitOrder()" #cf="ngForm">
        <div class="form-field mb-1"><label>Origin *</label><input name="co" [(ngModel)]="orderForm.origin" required /></div>
        <div class="form-field mb-1"><label>Destination *</label><input name="cd" [(ngModel)]="orderForm.destination" required /></div>
        @if (!editingId()) {
          <div style="display:flex; justify-content:space-between; align-items:center; margin:0.75rem 0 0.5rem;">
            <strong style="font-size:0.85rem;">Packages ({{ newPackages.length }})</strong>
            <button type="button" class="btn btn-sm" (click)="addPackageRow()">+ Row</button>
          </div>
          @for (pkg of newPackages; track $index) {
            <div class="form-grid mb-1" style="padding:0.6rem; background:var(--ff-surface-muted); border-radius:6px;">
              <div class="form-field"><label>Weight</label><input [name]="'cw'+$index" type="number" step="0.1" [(ngModel)]="pkg.weight" required /></div>
              <div class="form-field"><label>Length</label><input [name]="'cl'+$index" type="number" step="0.1" [(ngModel)]="pkg.length" required /></div>
              <div class="form-field"><label>Width</label><input [name]="'cwi'+$index" type="number" step="0.1" [(ngModel)]="pkg.width" required /></div>
              <div class="form-field"><label>Height</label><input [name]="'ch'+$index" type="number" step="0.1" [(ngModel)]="pkg.height" required /></div>
            </div>
          }
        }
        <div class="actions-cell mt-1">
          <button type="submit" class="btn btn-primary" [disabled]="cf.invalid">Submit Order</button>
          <button type="button" class="btn" (click)="drawerOpen.set(false)">Cancel</button>
        </div>
      </form>
    </ff-drawer>
  `
})
export class CustomerWorkspaceComponent implements OnInit {
  readonly ws = inject(WorkspaceService);
  private readonly ordersService = inject(OrdersService);
  private readonly toast = inject(ToastService);

  readonly orders = signal<ShipmentOrderDTO[]>([]);
  readonly tracking = signal<OrderTrackingDTO | null>(null);
  readonly foundPackage = signal<PackageDTO | null>(null);
  readonly drawerOpen = signal(false);
  readonly editingId = signal<number | null>(null);

  orderForm = { origin: '', destination: '' };
  newPackages: PackageRequest[] = [{ weight: 2, length: 25, width: 20, height: 15 }];
  trackOrderId = '';
  barcodeSearch = '';

  constructor() {
    effect(() => {
      const cid = this.ws.customerId();
      if (cid && this.ws.activeRole() === 'CUSTOMER') {
        this.loadOrders();
      }
    });
  }

  ngOnInit(): void {
    this.ws.syncRoleFromSlug('customer');
    this.loadOrders();
  }

  loadOrders(): void {
    const cid = this.ws.customerId().trim();
    if (!cid) {
      this.orders.set([]);
      return;
    }
    this.ordersService.getAll(cid).subscribe({
      next: (list) => this.orders.set(list),
      error: (err) => this.toast.error(err, 'Failed to load orders')
    });
  }

  openNewOrder(): void {
    this.editingId.set(null);
    this.orderForm = { origin: '', destination: '' };
    this.newPackages = [{ weight: 2, length: 25, width: 20, height: 15 }];
    this.drawerOpen.set(true);
  }

  openEditOrder(o: ShipmentOrderDTO): void {
    this.editingId.set(o.id);
    this.orderForm = { origin: o.origin, destination: o.destination };
    this.drawerOpen.set(true);
  }

  addPackageRow(): void {
    this.newPackages.push({ weight: 1, length: 20, width: 15, height: 10 });
  }

  submitOrder(): void {
    const id = this.editingId();
    const payload: OrderRequest = {
      customerId: this.ws.customerId(),
      origin: this.orderForm.origin.trim(),
      destination: this.orderForm.destination.trim(),
      packages: this.newPackages.map((p) => ({
        weight: Number(p.weight), length: Number(p.length), width: Number(p.width), height: Number(p.height)
      }))
    };
    const req$ = id !== null ? this.ordersService.update(id, payload) : this.ordersService.create(payload);
    req$.subscribe({
      next: () => {
        this.toast.success(id !== null ? 'Order updated' : 'Shipment order submitted');
        this.drawerOpen.set(false);
        this.loadOrders();
      },
      error: (err) => this.toast.error(err, 'Order save failed')
    });
  }

  cancelOrder(o: ShipmentOrderDTO): void {
    if (!confirm(`Cancel order #${o.id}?`)) return;
    this.ordersService.cancel(o.id).subscribe({
      next: () => {
        this.toast.success(`Order #${o.id} cancelled`);
        this.loadOrders();
      },
      error: (err) => this.toast.error(err, 'Cancel failed')
    });
  }

  jumpToTrack(orderId: number): void {
    this.trackOrderId = String(orderId);
    this.ws.setSection('tracking');
    this.trackByOrder();
  }

  trackByOrder(): void {
    if (!this.trackOrderId) return;
    this.ordersService.track(Number(this.trackOrderId)).subscribe({
      next: (t) => this.tracking.set(t),
      error: (err) => this.toast.error(err, 'Order not found')
    });
  }

  lookupBarcode(): void {
    if (!this.barcodeSearch.trim()) return;
    this.ordersService.getPackageByBarcode(this.barcodeSearch.trim()).subscribe({
      next: (p) => this.foundPackage.set(p),
      error: (err) => this.toast.error(err, 'Package not found')
    });
  }

  orderChain(t: OrderTrackingDTO): ChainStage[] {
    const inStorage = t.packages.some((p) => p.status === 'IN_STORAGE');
    const inTransit = t.orderStatus === 'IN_TRANSIT' || t.packages.some((p) => p.status === 'IN_TRANSIT');
    const delivered = t.orderStatus === 'DELIVERED';
    const cancelled = t.orderStatus === 'CANCELLED';
    return [
      { label: 'Order Placed', detail: `#${t.orderId}`, state: cancelled ? 'blocked' : 'done' },
      { label: 'Storage', detail: inStorage ? 'In bay' : 'Hub staging', state: inStorage ? 'active' : delivered || inTransit ? 'done' : 'pending' },
      { label: 'In Transit', detail: inTransit ? 'Out for delivery' : t.orderStatus, state: inTransit ? 'active' : delivered ? 'done' : 'pending' },
      { label: 'Delivered', detail: t.destination, state: delivered ? 'done' : cancelled ? 'blocked' : 'pending' }
    ];
  }
}

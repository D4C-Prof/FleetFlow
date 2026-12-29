import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AddDeliveryRequest,
  IncidentDTO,
  OrderRequest,
  OrderStatisticsDTO,
  OrderTrackingDTO,
  PackageDTO,
  PackageRequest,
  RouteDTO,
  RouteProgressDTO,
  ShipmentOrderDTO,
  UserDTO,
  VehicleDTO
} from '../../core/models/fleetflow.models';
import { DeliveriesService } from '../../core/services/deliveries.service';
import { OrdersService } from '../../core/services/orders.service';
import { ToastService } from '../../core/services/toast.service';
import { UsersService } from '../../core/services/users.service';
import { VehiclesService } from '../../core/services/vehicles.service';
import { WorkspaceService } from '../../core/services/workspace.service';
import { DrawerComponent } from '../../shared/components/drawer.component';
import { IconComponent } from '../../shared/components/icon.component';
import { ChainStage, ManifestChainComponent } from '../../shared/components/manifest-chain.component';

@Component({
  selector: 'app-logistics-workspace',
  imports: [CommonModule, FormsModule, DrawerComponent, IconComponent, ManifestChainComponent],
  template: `
    <div class="page-header">
      <div>
        <h1>Logistics & Dispatch Operations</h1>
        <p class="page-subtitle">Manage shipment orders, barcode lookups, multi-stop route planning, and dispatch readiness</p>
      </div>
      <div class="header-actions">
        <button class="btn" (click)="loadAll()">
          <ff-icon name="refresh" [size]="15" />
          Refresh
        </button>
        @if (ws.activeSection() === 'orders') {
          <button class="btn btn-primary" (click)="openNewOrder()">
            <ff-icon name="plus" [size]="15" />
            New Order
          </button>
        }
        @if (ws.activeSection() === 'routes') {
          <button class="btn btn-primary" (click)="openNewRoute()">
            <ff-icon name="plus" [size]="15" />
            New Route
          </button>
        }
      </div>
    </div>

    @if (ws.activeSection() === 'overview') {
      <div class="kpi-strip">
        <div class="kpi-cell">
          <div class="kpi-label">Total Orders</div>
          <div class="kpi-value">{{ orderStats()?.totalOrders ?? orders().length }}</div>
          <div class="kpi-meta">{{ orderStats()?.ordersLast30Days ?? 0 }} in last 30 days</div>
        </div>
        <div class="kpi-cell">
          <div class="kpi-label">Pending Orders</div>
          <div class="kpi-value">{{ orderStats()?.ordersByStatus?.['PENDING'] ?? 0 }}</div>
          <div class="kpi-meta">{{ orderStats()?.ordersByStatus?.['IN_TRANSIT'] ?? 0 }} currently in transit</div>
        </div>
        <div class="kpi-cell">
          <div class="kpi-label">Planned Routes</div>
          <div class="kpi-value">{{ countRoutes('PLANNED') }}</div>
          <div class="kpi-meta">{{ countRoutes('IN_PROGRESS') }} active in transit</div>
        </div>
        <div class="kpi-cell">
          <div class="kpi-label">Available Dispatch Pool</div>
          <div class="kpi-value">{{ availableVehiclesCount() }}</div>
          <div class="kpi-meta">{{ drivers().length }} drivers in directory</div>
        </div>
      </div>

      <section class="card mb-1">
        <div class="card-title"><span>Dispatch Pipeline</span></div>
        <ff-manifest-chain [stages]="overviewChain()" />
      </section>

      <section class="card">
        <div class="card-title">
          <span>Active & Planned Routes</span>
          <button class="btn btn-sm" (click)="ws.setSection('routes')">Open Route Planner</button>
        </div>
        @if (routes().length === 0) {
          <div class="empty-state"><strong>No delivery routes yet</strong>Open Route Planner to create your first route.</div>
        } @else {
          <div class="table-wrap">
            <table>
              <thead><tr><th>Origin</th><th>Scheduled</th><th>Stops</th><th>Distance</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                @for (r of routes(); track r.id) {
                  <tr>
                    <td><strong>{{ r.origin.city }}</strong> · {{ r.origin.street }}</td>
                    <td>{{ r.scheduledDate | date:'short' }}</td>
                    <td class="num">{{ r.deliveries?.length || 0 }}</td>
                    <td class="num">{{ r.estimatedDistance ? (r.estimatedDistance | number:'1.1-1') : '0' }} km</td>
                    <td><span class="badge badge-info">{{ r.status }}</span></td>
                    <td><button class="btn btn-sm btn-primary" (click)="openRouteWorkspace(r)">Manage</button></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    }

    @if (ws.activeSection() === 'orders') {
      <section class="card mb-1">
        <div class="toolbar" style="justify-content:space-between; margin-bottom:0;">
          <div style="display:flex; gap:0.45rem; align-items:center;">
            <input [(ngModel)]="customerIdFilter" type="text" placeholder="Filter Customer UUID" style="width:210px;" />
            <button class="btn btn-sm" (click)="loadOrders()">Filter</button>
          </div>
          <div style="display:flex; gap:0.45rem; align-items:center;">
            <input [(ngModel)]="barcodeSearch" placeholder="Lookup PKG-... barcode" style="width:210px;" />
            <button class="btn btn-sm btn-primary" (click)="lookupBarcode()">Find Package</button>
          </div>
        </div>
        @if (foundPackage()) {
          <div class="notice-box notice-box-info mt-1" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
            <span>
              <strong class="mono">{{ foundPackage()!.barcode }}</strong> (#{{ foundPackage()!.id }}) ·
              {{ foundPackage()!.weight }} kg · {{ foundPackage()!.length }}×{{ foundPackage()!.width }}×{{ foundPackage()!.height }} cm ·
              <span class="badge badge-teal">{{ foundPackage()!.status }}</span>
            </span>
            <button class="btn btn-sm" (click)="foundPackage.set(null)">Dismiss</button>
          </div>
        }
      </section>

      <section class="card">
        @if (orders().length === 0) {
          <div class="empty-state"><strong>No shipment orders found</strong>Click New Order to submit an order and generate package barcodes.</div>
        } @else {
          <div class="table-wrap">
            <table>
              <thead>
                <tr><th>Order</th><th>Customer</th><th>Origin → Destination</th><th>Packages</th><th>Weight</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                @for (o of orders(); track o.id) {
                  <tr>
                    <td class="mono">#{{ o.id }}</td>
                    <td class="mono" [title]="o.customerId">{{ o.customerId | slice:0:8 }}…</td>
                    <td>{{ o.origin }} → {{ o.destination }}</td>
                    <td class="num">{{ o.packages.length }}</td>
                    <td class="num">{{ o.totalWeight }} kg</td>
                    <td><span class="badge" [class]="orderBadge(o.status)">{{ o.status }}</span></td>
                    <td class="actions-cell">
                      <button class="btn btn-sm" (click)="trackOrder(o.id)">Track</button>
                      <button class="btn btn-sm" (click)="openEditOrder(o)">Edit</button>
                      <button class="btn btn-sm" (click)="openAddPackage(o.id)">+ Package</button>
                      @if (o.status === 'PENDING' || o.status === 'CONFIRMED') {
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

    @if (ws.activeSection() === 'routes') {
      <section class="card">
        @if (routes().length === 0) {
          <div class="empty-state"><strong>No routes created</strong>Click New Route to initialize a delivery route from an origin address.</div>
        } @else {
          <div class="table-wrap">
            <table>
              <thead>
                <tr><th>Origin</th><th>Scheduled</th><th>Stops</th><th>Distance</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                @for (r of routes(); track r.id) {
                  <tr [class.row-selected]="selectedRoute()?.id === r.id">
                    <td><strong>{{ r.origin.city }}</strong><div style="font-size:0.77rem; color:var(--ff-text-muted);">{{ r.origin.street }}</div></td>
                    <td>{{ r.scheduledDate | date:'short' }}</td>
                    <td class="num">{{ r.deliveries?.length || 0 }}</td>
                    <td class="num">{{ r.estimatedDistance ? (r.estimatedDistance | number:'1.1-1') : '0' }} km</td>
                    <td><span class="badge badge-info">{{ r.status }}</span></td>
                    <td class="actions-cell">
                      <button class="btn btn-sm btn-primary" (click)="openRouteWorkspace(r)">Manage Stops</button>
                      @if (r.status === 'PLANNED') {
                        <button class="btn btn-sm" (click)="openEditRoute(r)">Edit</button>
                        <button class="btn btn-sm btn-danger" (click)="deleteRoute(r)">Delete</button>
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

    <ff-drawer [open]="orderDrawerOpen()" [title]="editingOrderId() ? 'Edit Order #' + editingOrderId() : 'New Shipment Order'" (close)="orderDrawerOpen.set(false)">
      <form (ngSubmit)="submitOrder()" #oForm="ngForm">
        <div class="form-field mb-1">
          <label>Customer *</label>
          @if (customers().length) {
            <select name="ocid" [(ngModel)]="orderForm.customerId" required>
              <option value="">Select customer...</option>
              @for (c of customers(); track c.id) {
                <option [value]="c.id">{{ c.firstName }} {{ c.lastName }} ({{ c.email }})</option>
              }
            </select>
          } @else {
            <input name="ocid" type="text" [(ngModel)]="orderForm.customerId" required placeholder="Customer UUID" />
          }
        </div>
        <div class="form-field mb-1"><label>Origin *</label><input name="oor" [(ngModel)]="orderForm.origin" required placeholder="Tunis Warehouse" /></div>
        <div class="form-field mb-1"><label>Destination *</label><input name="ode" [(ngModel)]="orderForm.destination" required placeholder="Sfax Hub" /></div>

        @if (!editingOrderId()) {
          <div style="display:flex; justify-content:space-between; align-items:center; margin:1rem 0 0.5rem;">
            <strong style="font-size:0.85rem;">Packages ({{ newPackages.length }})</strong>
            <button type="button" class="btn btn-sm" (click)="addPackageRow()">+ Row</button>
          </div>
          @for (pkg of newPackages; track $index) {
            <div class="form-grid mb-1" style="padding:0.65rem; background:var(--ff-surface-muted); border-radius:6px;">
              <div class="form-field"><label>Weight</label><input [name]="'w'+$index" type="number" step="0.1" min="0.1" [(ngModel)]="pkg.weight" required /></div>
              <div class="form-field"><label>Length</label><input [name]="'l'+$index" type="number" step="0.1" min="0.1" [(ngModel)]="pkg.length" required /></div>
              <div class="form-field"><label>Width</label><input [name]="'wi'+$index" type="number" step="0.1" min="0.1" [(ngModel)]="pkg.width" required /></div>
              <div class="form-field"><label>Height</label><input [name]="'h'+$index" type="number" step="0.1" min="0.1" [(ngModel)]="pkg.height" required /></div>
            </div>
          }
        }
        <div class="actions-cell mt-1">
          <button type="submit" class="btn btn-primary" [disabled]="oForm.invalid">Save Order</button>
          <button type="button" class="btn" (click)="orderDrawerOpen.set(false)">Cancel</button>
        </div>
      </form>
    </ff-drawer>

    <ff-drawer [open]="extraPkgOrderId() !== null" [title]="'Add Package to Order #' + extraPkgOrderId()" (close)="extraPkgOrderId.set(null)">
      <form (ngSubmit)="submitExtraPackage()">
        <div class="form-grid">
          <div class="form-field"><label>Weight</label><input name="ew" type="number" step="0.1" [(ngModel)]="extraPackage.weight" required /></div>
          <div class="form-field"><label>Length</label><input name="el" type="number" step="0.1" [(ngModel)]="extraPackage.length" required /></div>
          <div class="form-field"><label>Width</label><input name="ewi" type="number" step="0.1" [(ngModel)]="extraPackage.width" required /></div>
          <div class="form-field"><label>Height</label><input name="eh" type="number" step="0.1" [(ngModel)]="extraPackage.height" required /></div>
        </div>
        <div class="actions-cell mt-1">
          <button type="submit" class="btn btn-primary">Add Package</button>
          <button type="button" class="btn" (click)="extraPkgOrderId.set(null)">Cancel</button>
        </div>
      </form>
    </ff-drawer>

    <ff-drawer [open]="tracking() !== null" [title]="'Order #' + tracking()?.orderId + ' Tracking'" [width]="580" (close)="tracking.set(null)">
      @if (tracking()) {
        <ff-manifest-chain class="mb-1" [stages]="orderChain(tracking()!)" />
        <p class="mt-1"><strong>Route:</strong> {{ tracking()!.origin }} → {{ tracking()!.destination }}</p>
        <p><strong>Total Weight:</strong> {{ tracking()!.totalWeight }} kg · <span class="badge" [class]="orderBadge(tracking()!.orderStatus)">{{ tracking()!.orderStatus }}</span></p>
        <h4 style="font-size:0.85rem; margin:1rem 0 0.5rem;">Packages ({{ tracking()!.packages.length }})</h4>
        @for (p of tracking()!.packages; track p.id) {
          <div style="display:flex; justify-content:space-between; padding:0.45rem 0; border-top:1px solid var(--ff-border);">
            <span class="mono">#{{ p.id }} · {{ p.barcode }}</span>
            <span>{{ p.weight }} kg · <span class="badge badge-teal">{{ p.status }}</span></span>
          </div>
        }
      }
    </ff-drawer>

    <ff-drawer [open]="routeFormDrawerOpen()" [title]="editingRouteId() ? 'Edit Planned Route' : 'New Delivery Route'" (close)="routeFormDrawerOpen.set(false)">
      <form (ngSubmit)="submitRoute()" #rf="ngForm">
        <div class="form-field mb-1"><label>Origin Street *</label><input name="rs" [(ngModel)]="routeForm.origin.street" required /></div>
        <div class="form-field mb-1"><label>Origin City *</label><input name="rc" [(ngModel)]="routeForm.origin.city" required /></div>
        <div class="form-field mb-1"><label>Postal Code</label><input name="rp" [(ngModel)]="routeForm.origin.postalCode" /></div>
        <div class="form-grid mb-1">
          <div class="form-field"><label>Latitude *</label><input name="rlat" type="number" step="0.0001" [(ngModel)]="routeForm.origin.latitude" required /></div>
          <div class="form-field"><label>Longitude *</label><input name="rlng" type="number" step="0.0001" [(ngModel)]="routeForm.origin.longitude" required /></div>
        </div>
        <div class="form-field mb-1"><label>Scheduled Date *</label><input name="rdt" type="datetime-local" [(ngModel)]="routeForm.scheduledDate" required /></div>
        <div class="actions-cell mt-1">
          <button type="submit" class="btn btn-primary" [disabled]="rf.invalid">Save Route</button>
          <button type="button" class="btn" (click)="routeFormDrawerOpen.set(false)">Cancel</button>
        </div>
      </form>
    </ff-drawer>

    <ff-drawer [open]="selectedRoute() !== null" [title]="'Route Workspace · ' + (selectedRoute()?.origin?.city ?? '')" [width]="620" (close)="selectedRoute.set(null)">
      @if (selectedRoute()) {
        <ff-manifest-chain class="mb-1" [stages]="routeChain(selectedRoute()!)" />

        @if (routeProgress()) {
          <div class="mt-1 mb-1">
            <div style="display:flex; justify-content:space-between; font-size:0.82rem; margin-bottom:0.3rem;">
              <span>Completion Progress ({{ routeProgress()!.totalDeliveries }} stops)</span>
              <strong class="num">{{ routeProgress()!.percentComplete }}%</strong>
            </div>
            <div class="progress-bar"><div class="progress-fill" [style.width.%]="routeProgress()!.percentComplete"></div></div>
          </div>
        }

        <div class="toolbar mt-1">
          @if (selectedRoute()!.status === 'PLANNED') {
            <button class="btn btn-sm" (click)="optimizeSelected()">Optimize Stops</button>
            <button class="btn btn-sm btn-success" (click)="startSelected()">Start Route</button>
          }
          @if (selectedRoute()!.status === 'PLANNED' || selectedRoute()!.status === 'IN_PROGRESS') {
            <button class="btn btn-sm btn-danger" (click)="cancelSelected()">Cancel Route</button>
          }
        </div>

        @if (selectedRoute()!.status === 'PLANNED') {
          <div class="card mb-1" style="background:var(--ff-bg);">
            <strong style="font-size:0.85rem;">Assign Driver & Vehicle</strong>
            <div class="form-grid mt-1">
              <select [(ngModel)]="assignForm.driverId">
                @for (d of drivers(); track d.id) { <option [value]="d.id">{{ d.firstName }} {{ d.lastName }}</option> }
              </select>
              <select [(ngModel)]="assignForm.vehicleId">
                @for (v of vehicles(); track v.id) { <option [value]="v.id">{{ v.registration }} ({{ v.status }})</option> }
              </select>
              <button class="btn btn-primary btn-sm" (click)="assignSelected()">Assign</button>
            </div>
          </div>

          <div class="card mb-1" style="background:var(--ff-bg);">
            <strong style="font-size:0.85rem;">Add Stop (Order Delivery)</strong>
            <form (ngSubmit)="addDeliveryToRoute()" class="mt-1">
              <div class="form-grid">
                <div class="form-field"><label>Order ID</label><input name="doid" type="number" [(ngModel)]="addDeliveryForm.orderId" required /></div>
                <div class="form-field"><label>Street</label><input name="dstr" [(ngModel)]="addDeliveryForm.deliveryAddress.street" required /></div>
                <div class="form-field"><label>City</label><input name="dcity" [(ngModel)]="addDeliveryForm.deliveryAddress.city" required /></div>
                <div class="form-field"><label>Lat</label><input name="dlat" type="number" step="0.0001" [(ngModel)]="addDeliveryForm.deliveryAddress.latitude" required /></div>
                <div class="form-field"><label>Lng</label><input name="dlng" type="number" step="0.0001" [(ngModel)]="addDeliveryForm.deliveryAddress.longitude" required /></div>
              </div>
              <button type="submit" class="btn btn-sm btn-primary mt-1">+ Add Stop</button>
            </form>
          </div>
        }

        <h4 style="font-size:0.85rem; margin:0.75rem 0 0.5rem;">Stops ({{ selectedRoute()!.deliveries?.length || 0 }})</h4>
        @for (d of selectedRoute()!.deliveries ?? []; track d.id) {
          <div style="display:flex; justify-content:space-between; align-items:center; padding:0.5rem 0; border-top:1px solid var(--ff-border); gap:0.5rem;">
            <div>
              <strong>#{{ d.sequenceNumber + 1 }}</strong> Order #{{ d.orderId }} — {{ d.deliveryAddress.city }} ({{ d.deliveryAddress.street }})
            </div>
            <div class="actions-cell">
              <span class="badge badge-info">{{ d.status }}</span>
              <button class="btn btn-sm" (click)="viewDeliveryIncidents(d.id)">Incidents</button>
              @if (selectedRoute()!.status === 'PLANNED') {
                <button class="btn btn-sm btn-danger" (click)="removeDelivery(d.id)">Remove</button>
              }
            </div>
          </div>
        }

        @if (stopIncidents().length) {
          <div class="notice-box notice-box-warn mt-1">
            <strong>Reported Incidents ({{ stopIncidents().length }})</strong>
            @for (inc of stopIncidents(); track $index) {
              <div style="margin-top:0.35rem;">
                <span class="badge badge-danger">{{ inc.type }}</span> {{ inc.description || 'No description' }}
              </div>
            }
          </div>
        }
      }
    </ff-drawer>
  `
})
export class LogisticsWorkspaceComponent implements OnInit {
  readonly ws = inject(WorkspaceService);
  private readonly ordersService = inject(OrdersService);
  private readonly deliveriesService = inject(DeliveriesService);
  private readonly usersService = inject(UsersService);
  private readonly vehiclesService = inject(VehiclesService);
  private readonly toast = inject(ToastService);

  readonly orders = signal<ShipmentOrderDTO[]>([]);
  readonly orderStats = signal<OrderStatisticsDTO | null>(null);
  readonly tracking = signal<OrderTrackingDTO | null>(null);
  readonly foundPackage = signal<PackageDTO | null>(null);

  readonly routes = signal<RouteDTO[]>([]);
  readonly selectedRoute = signal<RouteDTO | null>(null);
  readonly routeProgress = signal<RouteProgressDTO | null>(null);
  readonly stopIncidents = signal<IncidentDTO[]>([]);
  readonly drivers = signal<UserDTO[]>([]);
  readonly customers = signal<UserDTO[]>([]);
  readonly vehicles = signal<VehicleDTO[]>([]);

  readonly orderDrawerOpen = signal(false);
  readonly editingOrderId = signal<number | null>(null);
  readonly extraPkgOrderId = signal<number | null>(null);
  readonly routeFormDrawerOpen = signal(false);
  readonly editingRouteId = signal<string | null>(null);

  customerIdFilter = '';
  barcodeSearch = '';

  orderForm = { customerId: '', origin: '', destination: '' };
  newPackages: PackageRequest[] = [{ weight: 2.5, length: 30, width: 20, height: 15 }];
  extraPackage: PackageRequest = { weight: 1, length: 20, width: 15, height: 10 };

  routeForm: RouteDTO = {
    origin: { street: 'Av. Habib Bourguiba', city: 'Tunis', postalCode: '1000', latitude: 36.8065, longitude: 10.1815 },
    scheduledDate: new Date(Date.now() + 3600000).toISOString().slice(0, 16)
  };
  addDeliveryForm: AddDeliveryRequest = {
    orderId: 1,
    deliveryAddress: { street: 'Rue de la République', city: 'Sfax', postalCode: '3000', latitude: 34.7406, longitude: 10.7603 }
  };
  assignForm = { driverId: '', vehicleId: '' };

  ngOnInit(): void {
    this.ws.syncRoleFromSlug('logistics');
    this.loadAll();
  }

  loadAll(): void {
    this.loadOrders();
    this.loadRoutes();
    this.usersService.findAll('DRIVER').subscribe({
      next: (list) => {
        this.drivers.set(list);
        if (!this.assignForm.driverId && list.length) this.assignForm.driverId = list[0].id;
      },
      error: () => {}
    });
    this.usersService.findAll('CUSTOMER').subscribe({
      next: (list) => {
        this.customers.set(list);
        if (!this.orderForm.customerId && list.length) this.orderForm.customerId = list[0].id;
      },
      error: () => {}
    });
    this.vehiclesService.getVehicles().subscribe({
      next: (list) => {
        this.vehicles.set(list);
        if (!this.assignForm.vehicleId && list.length && list[0].id) this.assignForm.vehicleId = list[0].id;
      },
      error: () => {}
    });
  }

  countRoutes(status: string): number {
    return this.routes().filter((r) => r.status === status).length;
  }
  availableVehiclesCount(): number {
    return this.vehicles().filter((v) => v.status === 'Available').length;
  }

  overviewChain(): ChainStage[] {
    const pending = this.orderStats()?.ordersByStatus?.['PENDING'] ?? 0;
    const planned = this.countRoutes('PLANNED');
    const active = this.countRoutes('IN_PROGRESS');
    const done = this.countRoutes('COMPLETED');
    return [
      { label: 'Order Intake', detail: `${this.orders().length} orders (${pending} pending)`, state: this.orders().length ? 'done' : 'pending' },
      { label: 'Route Planning', detail: `${planned} planned routes`, state: planned ? 'active' : 'pending' },
      { label: 'Dispatch Pool', detail: `${this.drivers().length} drivers · ${this.availableVehiclesCount()} avail`, state: this.availableVehiclesCount() ? 'done' : 'blocked' },
      { label: 'In Transit', detail: `${active} active routes`, state: active ? 'active' : 'pending' },
      { label: 'Completed', detail: `${done} completed routes`, state: done ? 'done' : 'pending' }
    ];
  }

  orderChain(t: OrderTrackingDTO): ChainStage[] {
    const inStorage = t.packages.some((p) => p.status === 'IN_STORAGE');
    const inTransit = t.orderStatus === 'IN_TRANSIT' || t.packages.some((p) => p.status === 'IN_TRANSIT');
    const delivered = t.orderStatus === 'DELIVERED';
    const cancelled = t.orderStatus === 'CANCELLED';
    return [
      { label: 'Order Created', detail: `#${t.orderId} (${t.packages.length} pkg)`, state: cancelled ? 'blocked' : 'done' },
      { label: 'Warehouse', detail: inStorage ? 'In storage bay' : 'Awaiting/Passed bay', state: inStorage ? 'active' : delivered || inTransit ? 'done' : 'pending' },
      { label: 'Dispatch', detail: `${t.origin}`, state: inTransit || delivered ? 'done' : 'pending' },
      { label: 'Transit', detail: inTransit ? 'On route' : t.orderStatus, state: inTransit ? 'active' : delivered ? 'done' : 'pending' },
      { label: 'Destination', detail: t.destination, state: delivered ? 'done' : cancelled ? 'blocked' : 'pending' }
    ];
  }

  routeChain(r: RouteDTO): ChainStage[] {
    const hasStops = (r.deliveries?.length ?? 0) > 0;
    const assigned = Boolean(r.driverId && r.vehicleId);
    const inProgress = r.status === 'IN_PROGRESS';
    const completed = r.status === 'COMPLETED';
    const cancelled = r.status === 'CANCELLED';
    return [
      { label: 'Route Created', detail: r.origin.city, state: cancelled ? 'blocked' : 'done' },
      { label: 'Stops Added', detail: `${r.deliveries?.length ?? 0} deliveries`, state: hasStops ? 'done' : 'pending' },
      { label: 'Assigned', detail: assigned ? 'Driver & vehicle set' : 'Needs driver + vehicle', state: assigned ? 'done' : 'pending' },
      { label: 'Execution', detail: r.status ?? 'PLANNED', state: inProgress ? 'active' : completed ? 'done' : cancelled ? 'blocked' : 'pending' }
    ];
  }

  loadOrders(): void {
    const cid = this.customerIdFilter.trim() || undefined;
    this.ordersService.getAll(cid).subscribe({
      next: (list) => {
        this.orders.set(list);
        if (list.length) this.addDeliveryForm.orderId = list[0].id;
      },
      error: (err) => this.toast.error(err, 'Failed to load orders')
    });
    this.ordersService.getStatistics().subscribe({ next: (s) => this.orderStats.set(s), error: () => {} });
  }

  openNewOrder(): void {
    this.editingOrderId.set(null);
    this.orderForm = { customerId: this.customers()[0]?.id ?? '', origin: '', destination: '' };
    this.newPackages = [{ weight: 2.5, length: 30, width: 20, height: 15 }];
    this.orderDrawerOpen.set(true);
  }

  openEditOrder(o: ShipmentOrderDTO): void {
    this.editingOrderId.set(o.id);
    this.orderForm = { customerId: o.customerId, origin: o.origin, destination: o.destination };
    this.orderDrawerOpen.set(true);
  }

  addPackageRow(): void {
    this.newPackages.push({ weight: 1, length: 20, width: 15, height: 10 });
  }

  submitOrder(): void {
    const id = this.editingOrderId();
    const payload: OrderRequest = {
      customerId: this.orderForm.customerId.trim(),
      origin: this.orderForm.origin.trim(),
      destination: this.orderForm.destination.trim(),
      packages: this.newPackages.map((p) => ({
        weight: Number(p.weight), length: Number(p.length), width: Number(p.width), height: Number(p.height)
      }))
    };
    const req$ = id !== null ? this.ordersService.update(id, payload) : this.ordersService.create(payload);
    req$.subscribe({
      next: () => {
        this.toast.success(id !== null ? 'Order updated' : 'Order created');
        this.orderDrawerOpen.set(false);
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

  openAddPackage(orderId: number): void {
    this.extraPkgOrderId.set(orderId);
    this.extraPackage = { weight: 1, length: 20, width: 15, height: 10 };
  }

  submitExtraPackage(): void {
    const id = this.extraPkgOrderId();
    if (!id) return;
    this.ordersService.addPackage(id, this.extraPackage).subscribe({
      next: (pkg) => {
        this.toast.success(`Package ${pkg.barcode} added`);
        this.extraPkgOrderId.set(null);
        this.loadOrders();
      },
      error: (err) => this.toast.error(err, 'Failed to add package')
    });
  }

  trackOrder(orderId: number): void {
    this.ordersService.track(orderId).subscribe({
      next: (t) => this.tracking.set(t),
      error: (err) => this.toast.error(err, 'Failed to track order')
    });
  }

  lookupBarcode(): void {
    if (!this.barcodeSearch.trim()) return;
    this.ordersService.getPackageByBarcode(this.barcodeSearch.trim()).subscribe({
      next: (pkg) => this.foundPackage.set(pkg),
      error: (err) => this.toast.error(err, 'Package not found')
    });
  }

  loadRoutes(): void {
    this.deliveriesService.getRoutes().subscribe({
      next: (list) => {
        this.routes.set(list);
        const cur = this.selectedRoute();
        if (cur?.id) {
          const updated = list.find((r) => r.id === cur.id) ?? null;
          this.selectedRoute.set(updated);
          if (updated?.id) this.refreshProgress(updated.id);
        }
      },
      error: (err) => this.toast.error(err, 'Failed to load routes')
    });
  }

  openNewRoute(): void {
    this.editingRouteId.set(null);
    this.routeFormDrawerOpen.set(true);
  }

  openEditRoute(r: RouteDTO): void {
    this.editingRouteId.set(r.id!);
    this.routeForm = { origin: { ...r.origin }, scheduledDate: String(r.scheduledDate).slice(0, 16) };
    this.routeFormDrawerOpen.set(true);
  }

  submitRoute(): void {
    const id = this.editingRouteId();
    const payload: RouteDTO = {
      origin: { ...this.routeForm.origin, latitude: Number(this.routeForm.origin.latitude), longitude: Number(this.routeForm.origin.longitude) },
      scheduledDate: this.routeForm.scheduledDate
    };
    const req$ = id ? this.deliveriesService.updateRoute(id, payload) : this.deliveriesService.createRoute(payload);
    req$.subscribe({
      next: (r) => {
        this.toast.success(id ? 'Route updated' : 'Route created');
        this.routeFormDrawerOpen.set(false);
        this.loadRoutes();
        if (!id) this.openRouteWorkspace(r);
      },
      error: (err) => this.toast.error(err, 'Route save failed')
    });
  }

  deleteRoute(r: RouteDTO): void {
    if (!confirm('Delete this PLANNED route?')) return;
    this.deliveriesService.deleteRoute(r.id!).subscribe({
      next: () => {
        this.toast.success('Route deleted');
        if (this.selectedRoute()?.id === r.id) this.selectedRoute.set(null);
        this.loadRoutes();
      },
      error: (err) => this.toast.error(err, 'Delete failed')
    });
  }

  openRouteWorkspace(r: RouteDTO): void {
    this.selectedRoute.set(r);
    this.stopIncidents.set([]);
    if (r.id) this.refreshProgress(r.id);
  }

  refreshProgress(routeId: string): void {
    this.deliveriesService.getRouteProgress(routeId).subscribe({
      next: (p) => this.routeProgress.set(p),
      error: () => this.routeProgress.set(null)
    });
  }

  addDeliveryToRoute(): void {
    const r = this.selectedRoute();
    if (!r?.id) return;
    this.deliveriesService.addDelivery(r.id, {
      orderId: Number(this.addDeliveryForm.orderId),
      deliveryAddress: {
        ...this.addDeliveryForm.deliveryAddress,
        latitude: Number(this.addDeliveryForm.deliveryAddress.latitude),
        longitude: Number(this.addDeliveryForm.deliveryAddress.longitude)
      }
    }).subscribe({
      next: () => {
        this.toast.success('Stop added to route');
        this.loadRoutes();
      },
      error: (err) => this.toast.error(err, 'Failed to add stop')
    });
  }

  removeDelivery(deliveryId: string): void {
    const r = this.selectedRoute();
    if (!r?.id) return;
    this.deliveriesService.removeDelivery(r.id, deliveryId).subscribe({
      next: () => {
        this.toast.success('Stop removed');
        this.loadRoutes();
      },
      error: (err) => this.toast.error(err, 'Remove failed')
    });
  }

  optimizeSelected(): void {
    const r = this.selectedRoute();
    if (!r?.id) return;
    this.deliveriesService.optimizeRoute(r.id).subscribe({
      next: (updated) => {
        this.toast.success('Route stops optimized');
        this.selectedRoute.set(updated);
        this.loadRoutes();
      },
      error: (err) => this.toast.error(err, 'Optimize failed')
    });
  }

  assignSelected(): void {
    const r = this.selectedRoute();
    if (!r?.id) return;
    this.deliveriesService.assignRoute(r.id, this.assignForm).subscribe({
      next: (updated) => {
        this.toast.success('Driver & vehicle assigned');
        this.selectedRoute.set(updated);
        this.loadRoutes();
      },
      error: (err) => this.toast.error(err, 'Route assignment failed')
    });
  }

  startSelected(): void {
    const r = this.selectedRoute();
    if (!r?.id) return;
    this.deliveriesService.startRoute(r.id).subscribe({
      next: (updated) => {
        this.toast.success('Route started');
        this.selectedRoute.set(updated);
        this.loadRoutes();
      },
      error: (err) => this.toast.error(err, 'Start failed')
    });
  }

  cancelSelected(): void {
    const r = this.selectedRoute();
    if (!r?.id) return;
    this.deliveriesService.cancelRoute(r.id).subscribe({
      next: (updated) => {
        this.toast.success('Route cancelled');
        this.selectedRoute.set(updated);
        this.loadRoutes();
      },
      error: (err) => this.toast.error(err, 'Cancel failed')
    });
  }

  viewDeliveryIncidents(deliveryId: string): void {
    this.deliveriesService.getDeliveryIncidents(deliveryId).subscribe({
      next: (list) => {
        this.stopIncidents.set(list);
        if (!list.length) this.toast.show('info', 'No incidents reported on this stop');
      },
      error: (err) => this.toast.error(err, 'Failed to load incidents')
    });
  }

  orderBadge(status: string): string {
    switch (status) {
      case 'DELIVERED': return 'badge-success';
      case 'CANCELLED': return 'badge-danger';
      case 'IN_TRANSIT': return 'badge-info';
      case 'CONFIRMED': return 'badge-teal';
      default: return 'badge-warning';
    }
  }
}

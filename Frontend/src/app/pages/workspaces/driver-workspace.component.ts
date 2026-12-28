import { CommonModule } from '@angular/common';
import { Component, OnInit, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  DeliveryDTO,
  DeliveryStatus,
  DriverDeliveryDashboardDTO,
  IncidentDTO,
  IncidentType,
  MaintenanceDTO,
  MaintenanceType,
  OrderTrackingDTO,
  PackageDTO,
  VehicleDTO
} from '../../core/models/fleetflow.models';
import { DeliveriesService } from '../../core/services/deliveries.service';
import { DriversService } from '../../core/services/drivers.service';
import { ToastService } from '../../core/services/toast.service';
import { WorkspaceService } from '../../core/services/workspace.service';
import { DrawerComponent } from '../../shared/components/drawer.component';
import { IconComponent } from '../../shared/components/icon.component';

@Component({
  selector: 'app-driver-workspace',
  imports: [CommonModule, FormsModule, DrawerComponent, IconComponent],
  template: `
    <div class="page-header">
      <div>
        <h1>Driver Execution Console</h1>
        <p class="page-subtitle">Start assigned routes, advance delivery stops, report incidents, and look up packages</p>
      </div>
      <div class="header-actions">
        <button class="btn" (click)="refresh()">
          <ff-icon name="refresh" [size]="15" />
          Refresh
        </button>
      </div>
    </div>

    @if (!ws.actingDriverId()) {
      <div class="empty-state">
        <strong>Select an Acting Driver in the Topbar</strong>
        Requests for delivery status and incident reporting send the driver UUID via <span class="mono">X-User-Id</span>. Pick a driver above (or register a DRIVER user in Admin).
      </div>
    } @else {
      @if (ws.activeSection() === 'dispatch') {
        @if (dashboard()) {
          <div class="kpi-strip">
            <div class="kpi-cell">
              <div class="kpi-label">Completed Deliveries</div>
              <div class="kpi-value">{{ dashboard()!.statistics.completedDeliveries }}</div>
            </div>
            <div class="kpi-cell">
              <div class="kpi-label">Delayed Deliveries</div>
              <div class="kpi-value">{{ dashboard()!.statistics.delayedDeliveries }}</div>
            </div>
            <div class="kpi-cell">
              <div class="kpi-label">Incidents Logged</div>
              <div class="kpi-value">{{ dashboard()!.statistics.incidentsCount }}</div>
            </div>
            <div class="kpi-cell">
              <div class="kpi-label">Assigned Routes</div>
              <div class="kpi-value">{{ dashboard()!.routes.length }}</div>
            </div>
          </div>

          <section class="card mb-1">
            <div class="card-title"><span>My Assigned Routes</span></div>
            @if (dashboard()!.routes.length === 0) {
              <div class="empty-state"><strong>No routes assigned</strong>Logistics must assign a route to this driver first.</div>
            } @else {
              <div class="table-wrap">
                <table>
                  <thead><tr><th>Origin</th><th>Scheduled</th><th>Distance</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>
                    @for (r of dashboard()!.routes; track r.id) {
                      <tr>
                        <td><strong>{{ r.origin.city }}</strong> · {{ r.origin.street }}</td>
                        <td>{{ r.scheduledDate | date:'short' }}</td>
                        <td class="num">{{ r.estimatedDistance | number:'1.1-1' }} km</td>
                        <td><span class="badge badge-info">{{ r.status }}</span></td>
                        <td>
                          @if (r.status === 'PLANNED') {
                            <button class="btn btn-sm btn-success" (click)="startRoute(r.id!)">Start Route</button>
                          }
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </section>

          <section class="card">
            <div class="card-title"><span>Assigned Delivery Stops</span></div>
            @if (dashboard()!.deliveries.length === 0) {
              <div class="empty-state"><strong>No deliveries assigned</strong>Assigned route stops will appear here.</div>
            } @else {
              <div class="table-wrap">
                <table>
                  <thead><tr><th>Order</th><th>Destination</th><th>Status</th><th>Actions</th></tr></thead>
                  <tbody>
                    @for (d of dashboard()!.deliveries; track d.id) {
                      <tr>
                        <td class="mono">#{{ d.orderId }}</td>
                        <td>{{ d.deliveryAddress.city }} · {{ d.deliveryAddress.street }}</td>
                        <td><span class="badge badge-teal">{{ d.status }}</span></td>
                        <td class="actions-cell">
                          @if (d.status === 'PENDING') {
                            <button class="btn btn-sm btn-primary" (click)="advanceDelivery(d, 'IN_PROGRESS')">Start Stop</button>
                          }
                          @if (d.status === 'IN_PROGRESS') {
                            <button class="btn btn-sm btn-success" (click)="advanceDelivery(d, 'DELIVERED')">Delivered</button>
                            <button class="btn btn-sm btn-danger" (click)="advanceDelivery(d, 'FAILED')">Failed</button>
                          }
                          @if (d.status === 'FAILED') {
                            <button class="btn btn-sm btn-warning" (click)="advanceDelivery(d, 'RESCHEDULED')">Reschedule</button>
                          }
                          <button class="btn btn-sm" (click)="openIncidentDrawer(d.id)">Incidents</button>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </section>
        }
      }

      @if (ws.activeSection() === 'vehicle') {
        <section class="card">
          <div class="card-title"><span>Available Fleet Vehicles</span></div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Registration</th><th>Vehicle</th><th>Mileage</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                @for (v of vehicles(); track v.id) {
                  <tr>
                    <td class="mono"><strong>{{ v.registration }}</strong></td>
                    <td>{{ v.brand }} {{ v.model }}</td>
                    <td class="num">{{ v.mileage }} km</td>
                    <td><span class="badge badge-success">{{ v.status }}</span></td>
                    <td>
                      <button class="btn btn-sm btn-warning" (click)="openMaintDrawer(v.id!)">Report Maintenance</button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }

      @if (ws.activeSection() === 'lookup') {
        <div class="split-2">
          <section class="card">
            <div class="card-title"><span>Order Tracking Lookup</span></div>
            <div class="toolbar">
              <input [(ngModel)]="orderLookupId" type="number" placeholder="Order ID" style="flex:1;" />
              <button class="btn btn-primary" (click)="lookupOrder()">Track</button>
            </div>
            @if (orderTracking()) {
              <p><strong>Order #{{ orderTracking()!.orderId }}</strong> — <span class="badge badge-info">{{ orderTracking()!.orderStatus }}</span></p>
              <p>{{ orderTracking()!.origin }} → {{ orderTracking()!.destination }} ({{ orderTracking()!.totalWeight }} kg)</p>
            }
          </section>

          <section class="card">
            <div class="card-title"><span>Package Barcode Lookup</span></div>
            <div class="toolbar">
              <input [(ngModel)]="barcodeLookup" placeholder="PKG-..." style="flex:1;" />
              <button class="btn btn-primary" (click)="lookupBarcode()">Find</button>
            </div>
            @if (foundPkg()) {
              <p><strong class="mono">{{ foundPkg()!.barcode }}</strong> — <span class="badge badge-teal">{{ foundPkg()!.status }}</span></p>
              <p>{{ foundPkg()!.weight }} kg · {{ foundPkg()!.length }}×{{ foundPkg()!.width }}×{{ foundPkg()!.height }} cm</p>
            }
          </section>
        </div>
      }
    }

    <ff-drawer [open]="incidentDeliveryId() !== null" title="Delivery Incidents" (close)="incidentDeliveryId.set(null)">
      <form (ngSubmit)="submitIncident()" class="mb-1">
        <div class="form-field mb-1">
          <label>Incident Type *</label>
          <select name="it" [(ngModel)]="incidentForm.type" required>
            @for (t of incidentTypes; track t) { <option [value]="t">{{ t }}</option> }
          </select>
        </div>
        <div class="form-field mb-1">
          <label>Description</label>
          <textarea name="id" rows="3" [(ngModel)]="incidentForm.description" placeholder="Describe delay or issue..."></textarea>
        </div>
        <button type="submit" class="btn btn-warning">Report Incident</button>
      </form>

      <h4 style="font-size:0.85rem; margin:1rem 0 0.5rem;">Existing Incidents ({{ deliveryIncidents().length }})</h4>
      @for (inc of deliveryIncidents(); track $index) {
        <div style="padding:0.5rem 0; border-top:1px solid var(--ff-border);">
          <span class="badge badge-danger">{{ inc.type }}</span>
          <span style="margin-left:0.5rem;">{{ inc.description || 'No description' }}</span>
          <div style="font-size:0.75rem; color:var(--ff-text-muted);">{{ inc.reportedAt | date:'short' }}</div>
        </div>
      }
    </ff-drawer>

    <ff-drawer [open]="maintVehicleId() !== null" title="Report Vehicle Maintenance" (close)="maintVehicleId.set(null)">
      <form (ngSubmit)="submitMaintenance()">
        <div class="form-field mb-1">
          <label>Type *</label>
          <select name="mt" [(ngModel)]="maintForm.type" required>
            @for (t of maintTypes; track t) { <option [value]="t">{{ t }}</option> }
          </select>
        </div>
        <div class="form-field mb-1"><label>Estimated Cost *</label><input name="mc" type="number" step="0.01" [(ngModel)]="maintForm.cost" required /></div>
        <div class="form-field mb-1"><label>Description</label><textarea name="md" rows="3" [(ngModel)]="maintForm.description"></textarea></div>
        <button type="submit" class="btn btn-primary">Submit Maintenance</button>
      </form>
    </ff-drawer>
  `
})
export class DriverWorkspaceComponent implements OnInit {
  readonly ws = inject(WorkspaceService);
  private readonly driversService = inject(DriversService);
  private readonly deliveriesService = inject(DeliveriesService);
  private readonly toast = inject(ToastService);

  readonly incidentTypes: IncidentType[] = ['DELAY', 'CUSTOMER_ABSENT', 'ADDRESS_NOT_FOUND', 'VEHICLE_ISSUE', 'OTHER'];
  readonly maintTypes: MaintenanceType[] = ['CURATIVE', 'INSPECTION', 'PREVENTIVE'];

  readonly dashboard = signal<DriverDeliveryDashboardDTO | null>(null);
  readonly vehicles = signal<VehicleDTO[]>([]);
  readonly incidentDeliveryId = signal<string | null>(null);
  readonly deliveryIncidents = signal<IncidentDTO[]>([]);
  readonly maintVehicleId = signal<string | null>(null);
  readonly orderTracking = signal<OrderTrackingDTO | null>(null);
  readonly foundPkg = signal<PackageDTO | null>(null);

  incidentForm = { type: 'DELAY' as IncidentType, description: '' };
  maintForm: Partial<MaintenanceDTO> = { type: 'CURATIVE', cost: 0, description: '', status: 'SCHEDULED' };
  orderLookupId = '';
  barcodeLookup = '';

  constructor() {
    effect(() => {
      const id = this.ws.actingDriverId();
      if (id && this.ws.activeRole() === 'DRIVER') {
        this.loadDashboard(id);
      }
    });
  }

  ngOnInit(): void {
    this.ws.syncRoleFromSlug('driver');
    this.refresh();
  }

  refresh(): void {
    const id = this.ws.actingDriverId();
    if (id) this.loadDashboard(id);
    this.driversService.getAvailableVehiclesAsync().subscribe({
      next: (list) => this.vehicles.set(list),
      error: () => {}
    });
  }

  loadDashboard(driverId: string): void {
    this.driversService.getDriverDashboardAsync(driverId).subscribe({
      next: (dash) => this.dashboard.set(dash),
      error: (err) => this.toast.error(err, 'Failed to load driver dashboard')
    });
  }

  startRoute(routeId: string): void {
    this.driversService.startDriverRoute(routeId).subscribe({
      next: () => {
        this.toast.success('Route started');
        this.refresh();
      },
      error: (err) => this.toast.error(err, 'Cannot start route')
    });
  }

  advanceDelivery(d: DeliveryDTO, nextStatus: DeliveryStatus): void {
    const driverId = this.ws.actingDriverId();
    if (!driverId) return;
    this.driversService.updateDeliveryStatusAsDriver(d.id, driverId, nextStatus).subscribe({
      next: () => {
        this.toast.success(`Delivery moved to ${nextStatus}`);
        this.refresh();
      },
      error: (err) => this.toast.error(err, 'Status update failed')
    });
  }

  openIncidentDrawer(deliveryId: string): void {
    this.incidentDeliveryId.set(deliveryId);
    this.incidentForm = { type: 'DELAY', description: '' };
    this.deliveriesService.getDeliveryIncidents(deliveryId).subscribe({
      next: (list) => this.deliveryIncidents.set(list),
      error: () => {}
    });
  }

  submitIncident(): void {
    const deliveryId = this.incidentDeliveryId();
    const driverId = this.ws.actingDriverId();
    if (!deliveryId || !driverId) return;
    this.driversService.reportIncidentAsDriver(deliveryId, driverId, this.incidentForm.type, this.incidentForm.description).subscribe({
      next: () => {
        this.toast.success('Incident reported');
        this.openIncidentDrawer(deliveryId);
        this.refresh();
      },
      error: (err) => this.toast.error(err, 'Failed to report incident')
    });
  }

  openMaintDrawer(vehicleId: string): void {
    this.maintVehicleId.set(vehicleId);
    this.maintForm = { type: 'CURATIVE', cost: 0, description: '', status: 'SCHEDULED' };
  }

  submitMaintenance(): void {
    const vehicleId = this.maintVehicleId();
    if (!vehicleId) return;
    this.driversService.reportVehicleMaintenance(vehicleId, {
      vehicleId,
      type: this.maintForm.type ?? 'CURATIVE',
      description: this.maintForm.description ?? '',
      maintenanceDate: new Date().toISOString(),
      cost: Number(this.maintForm.cost ?? 0),
      status: 'SCHEDULED'
    }).subscribe({
      next: () => {
        this.toast.success('Maintenance report submitted');
        this.maintVehicleId.set(null);
      },
      error: (err) => this.toast.error(err, 'Maintenance submission failed')
    });
  }

  lookupOrder(): void {
    if (!this.orderLookupId) return;
    this.driversService.trackOrderForDriver(Number(this.orderLookupId)).subscribe({
      next: (t) => this.orderTracking.set(t),
      error: (err) => this.toast.error(err, 'Order not found')
    });
  }

  lookupBarcode(): void {
    if (!this.barcodeLookup.trim()) return;
    this.driversService.lookupPackageForDriver(this.barcodeLookup.trim()).subscribe({
      next: (p) => this.foundPkg.set(p),
      error: (err) => this.toast.error(err, 'Package not found')
    });
  }
}

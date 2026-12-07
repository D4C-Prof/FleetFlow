import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AssignmentStatus,
  DriverAssignmentDTO,
  DriverHiccupDTO,
  DriverProfileDTO,
  HiccupType,
  MaintenanceDTO,
  MaintenanceStatus,
  MaintenanceType,
  UserDTO,
  VehicleDTO,
  VehicleReadinessDTO,
  VehicleStatus
} from '../../core/models/fleetflow.models';
import { DriversService } from '../../core/services/drivers.service';
import { ToastService } from '../../core/services/toast.service';
import { VehiclesService } from '../../core/services/vehicles.service';
import { WorkspaceService } from '../../core/services/workspace.service';
import { DrawerComponent } from '../../shared/components/drawer.component';
import { IconComponent } from '../../shared/components/icon.component';

@Component({
  selector: 'app-fleet-workspace',
  imports: [CommonModule, FormsModule, DrawerComponent, IconComponent],
  template: `
    <div class="page-header">
      <div>
        <h1>Fleet & Driver Management</h1>
        <p class="page-subtitle">Manage vehicles, maintenance logs, readiness checks, and validated driver-to-vehicle assignments</p>
      </div>
      <div class="header-actions">
        <button class="btn" (click)="loadAll()">
          <ff-icon name="refresh" [size]="15" />
          Refresh
        </button>
        @if (ws.activeSection() === 'vehicles') {
          <button class="btn btn-primary" (click)="openNewVehicle()">
            <ff-icon name="plus" [size]="15" />
            Register Vehicle
          </button>
        }
        @if (ws.activeSection() === 'maintenances') {
          <button class="btn btn-primary" (click)="openNewMaint()">
            <ff-icon name="plus" [size]="15" />
            Log Maintenance
          </button>
        }
        @if (ws.activeSection() === 'assignments') {
          <button class="btn btn-primary" (click)="assignDrawerOpen.set(true)">
            <ff-icon name="plus" [size]="15" />
            Assign Driver & Vehicle
          </button>
        }
      </div>
    </div>

    @if (ws.activeSection() === 'overview') {
      <div class="kpi-strip">
        <div class="kpi-cell">
          <div class="kpi-label">Total Fleet</div>
          <div class="kpi-value">{{ vehicles().length }}</div>
          <div class="kpi-meta">{{ countVehicles('Available') }} available · {{ countVehicles('inUse') }} in use</div>
        </div>
        <div class="kpi-cell">
          <div class="kpi-label">Ongoing Maintenance</div>
          <div class="kpi-value">{{ ongoingMaintenancesCount() }}</div>
          <div class="kpi-meta">{{ maintenances().length }} total service logs</div>
        </div>
        <div class="kpi-cell">
          <div class="kpi-label">Active Assignments</div>
          <div class="kpi-value">{{ activeAssignmentsCount() }}</div>
          <div class="kpi-meta">{{ driverUsers().length }} registered drivers</div>
        </div>
        <div class="kpi-cell">
          <div class="kpi-label">Driver Hiccups</div>
          <div class="kpi-value">{{ hiccups().length }}</div>
          <div class="kpi-meta">Leave & unavailability records</div>
        </div>
      </div>

      <section class="card">
        <div class="card-title"><span>Fleet Status Snapshot</span></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Registration</th><th>Vehicle</th><th>Year</th><th>Mileage</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              @for (v of vehicles(); track v.id) {
                <tr>
                  <td class="mono"><strong>{{ v.registration }}</strong></td>
                  <td>{{ v.brand }} {{ v.model }}</td>
                  <td class="num">{{ v.year }}</td>
                  <td class="num">{{ v.mileage }} km</td>
                  <td><span class="badge" [class]="vehicleBadge(v.status)">{{ v.status }}</span></td>
                  <td><button class="btn btn-sm" (click)="checkReadiness(v)">Check Readiness</button></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    }

    @if (ws.activeSection() === 'vehicles') {
      <section class="card">
        <div class="toolbar">
          <select [(ngModel)]="statusFilter" style="width:185px;">
            <option value="">All Statuses</option>
            @for (s of vehicleStatuses; track s) { <option [value]="s">{{ s }}</option> }
          </select>
          <input [(ngModel)]="brandFilter" placeholder="Filter by brand" style="width:165px;" />
          <button class="btn btn-sm" (click)="loadVehicles()">Filter</button>

          <div style="margin-left:auto; display:flex; gap:0.4rem;">
            <input [(ngModel)]="regSearch" placeholder="Lookup plate..." style="width:170px;" />
            <button class="btn btn-sm btn-primary" (click)="lookupByReg()">Find</button>
          </div>
        </div>

        @if (vehicles().length === 0) {
          <div class="empty-state"><strong>No vehicles found</strong>Register a vehicle to make it available for driver assignments.</div>
        } @else {
          <div class="table-wrap">
            <table>
              <thead>
                <tr><th>ID</th><th>Plate</th><th>Model</th><th>Year</th><th>Mileage</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                @for (v of vehicles(); track v.id) {
                  <tr>
                    <td class="mono">{{ v.id | slice:0:8 }}</td>
                    <td class="mono"><strong>{{ v.registration }}</strong></td>
                    <td>{{ v.brand }} {{ v.model }}</td>
                    <td class="num">{{ v.year }}</td>
                    <td class="num">{{ v.mileage }} km</td>
                    <td><span class="badge" [class]="vehicleBadge(v.status)">{{ v.status }}</span></td>
                    <td class="actions-cell">
                      <button class="btn btn-sm" (click)="checkReadiness(v)">Readiness</button>
                      <button class="btn btn-sm" (click)="openEditVehicle(v)">Edit</button>
                      <button class="btn btn-sm btn-danger" (click)="deleteVehicle(v)">Delete</button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    }

    @if (ws.activeSection() === 'maintenances') {
      <section class="card">
        <div class="toolbar">
          <select [(ngModel)]="maintStatusFilter" style="width:175px;">
            <option value="">All Statuses</option>
            @for (s of maintenanceStatuses; track s) { <option [value]="s">{{ s }}</option> }
          </select>
          <select [(ngModel)]="maintTypeFilter" style="width:175px;">
            <option value="">All Types</option>
            @for (t of maintenanceTypes; track t) { <option [value]="t">{{ t }}</option> }
          </select>
          <button class="btn btn-sm" (click)="loadMaintenances()">Filter</button>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Vehicle ID</th><th>Type</th><th>Description</th><th>Date</th><th>Cost</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              @for (m of maintenances(); track m.id) {
                <tr>
                  <td class="mono">{{ m.vehicleId | slice:0:8 }}</td>
                  <td><span class="badge badge-teal">{{ m.type }}</span></td>
                  <td>{{ m.description || '—' }}</td>
                  <td>{{ m.maintenanceDate | date:'short' }}</td>
                  <td class="num">{{ m.cost }}</td>
                  <td><span class="badge badge-info">{{ m.status }}</span></td>
                  <td class="actions-cell">
                    <button class="btn btn-sm" (click)="openEditMaint(m)">Edit</button>
                    <button class="btn btn-sm btn-danger" (click)="deleteMaintenance(m)">Delete</button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    }

    @if (ws.activeSection() === 'assignments') {
      <div class="toolbar">
        <button class="btn btn-sm" [class.btn-primary]="assignSubTab() === 'list'" (click)="assignSubTab.set('list')">Assignments ({{ assignments().length }})</button>
        <button class="btn btn-sm" [class.btn-primary]="assignSubTab() === 'drivers'" (click)="assignSubTab.set('drivers')">Driver Profiles ({{ driverUsers().length }})</button>
        <button class="btn btn-sm" [class.btn-primary]="assignSubTab() === 'hiccups'" (click)="assignSubTab.set('hiccups')">Driver Hiccups ({{ hiccups().length }})</button>
      </div>

      @if (assignSubTab() === 'list') {
        <section class="card">
          <div class="toolbar">
            <select [(ngModel)]="assignStatusFilter" style="width:185px;">
              <option value="">All Statuses</option>
              @for (s of assignmentStatuses; track s) { <option [value]="s">{{ s }}</option> }
            </select>
            <button class="btn btn-sm" (click)="loadAssignments()">Filter</button>
          </div>

          <div class="table-wrap">
            <table>
              <thead><tr><th>ID</th><th>Driver UUID</th><th>Vehicle ID</th><th>Window</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                @for (a of assignments(); track a.idDriAss) {
                  <tr>
                    <td class="mono">#{{ a.idDriAss }}</td>
                    <td class="mono">{{ a.idDriver | slice:0:8 }}</td>
                    <td class="mono">{{ a.idVehicle }}</td>
                    <td>{{ a.startDate | date:'short' }} → {{ a.endDate | date:'short' }}</td>
                    <td><span class="badge badge-info">{{ a.status }}</span></td>
                    <td class="actions-cell">
                      @if (a.status === 'Active' || a.status === 'Planned') {
                        <button class="btn btn-sm btn-success" (click)="completeAssignment(a)">Complete</button>
                        <button class="btn btn-sm btn-warning" (click)="cancelAssignment(a)">Cancel</button>
                      }
                      <button class="btn btn-sm btn-danger" (click)="deleteAssignment(a)">Delete</button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }

      @if (assignSubTab() === 'drivers') {
        <section class="card">
          <div class="table-wrap">
            <table>
              <thead><tr><th>Driver</th><th>Email</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                @for (u of driverUsers(); track u.id) {
                  <tr>
                    <td><strong>{{ u.firstName }} {{ u.lastName }}</strong></td>
                    <td>{{ u.email }}</td>
                    <td><span class="badge" [class.badge-success]="u.active" [class.badge-danger]="!u.active">{{ u.active ? 'Active' : 'Inactive' }}</span></td>
                    <td><button class="btn btn-sm btn-primary" (click)="openProfile(u.id)">View Profile</button></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }

      @if (assignSubTab() === 'hiccups') {
        <section class="card">
          <div class="toolbar" style="justify-content:space-between;">
            <strong>Driver Leave & Unavailability</strong>
            <button class="btn btn-sm btn-primary" (click)="openNewHiccup()">Log Hiccup</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>ID</th><th>Driver ID</th><th>Type</th><th>Window</th><th>Reason</th><th>Actions</th></tr></thead>
              <tbody>
                @for (h of hiccups(); track h.idDriHic) {
                  <tr>
                    <td class="mono">#{{ h.idDriHic }}</td>
                    <td class="num">{{ h.idDriver }}</td>
                    <td><span class="badge badge-warning">{{ h.hiccup }}</span></td>
                    <td>{{ h.startDate | date:'short' }} → {{ h.endDate | date:'short' }}</td>
                    <td>{{ h.reason || '—' }}</td>
                    <td class="actions-cell">
                      <button class="btn btn-sm" (click)="openEditHiccup(h)">Edit</button>
                      <button class="btn btn-sm btn-danger" (click)="deleteHiccup(h)">Delete</button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }
    }

    <ff-drawer [open]="vehicleDrawerOpen()" [title]="editingVehicleId() ? 'Edit Vehicle' : 'Register Vehicle'" (close)="vehicleDrawerOpen.set(false)">
      <form (ngSubmit)="submitVehicle()" #vForm="ngForm">
        <div class="form-field mb-1"><label>Registration Plate *</label><input name="vr" [(ngModel)]="vehicleForm.registration" required /></div>
        <div class="form-field mb-1"><label>Brand *</label><input name="vb" [(ngModel)]="vehicleForm.brand" required /></div>
        <div class="form-field mb-1"><label>Model *</label><input name="vm" [(ngModel)]="vehicleForm.model" required /></div>
        <div class="form-field mb-1"><label>Year *</label><input name="vy" type="number" [(ngModel)]="vehicleForm.year" required /></div>
        <div class="form-field mb-1"><label>Mileage (km) *</label><input name="vmi" type="number" [(ngModel)]="vehicleForm.mileage" required /></div>
        <div class="form-field mb-1">
          <label>Status *</label>
          <select name="vs" [(ngModel)]="vehicleForm.status" required>
            @for (s of vehicleStatuses; track s) { <option [value]="s">{{ s }}</option> }
          </select>
        </div>
        <div class="actions-cell mt-1">
          <button type="submit" class="btn btn-primary" [disabled]="vForm.invalid">Save Vehicle</button>
          <button type="button" class="btn" (click)="vehicleDrawerOpen.set(false)">Cancel</button>
        </div>
      </form>
    </ff-drawer>

    <ff-drawer [open]="maintDrawerOpen()" [title]="editingMaintId() ? 'Edit Maintenance' : 'Schedule Maintenance'" (close)="maintDrawerOpen.set(false)">
      <form (ngSubmit)="submitMaintenance()" #mForm="ngForm">
        <div class="form-field mb-1">
          <label>Vehicle *</label>
          <select name="mv" [(ngModel)]="maintForm.vehicleId" required>
            @for (v of vehicles(); track v.id) { <option [value]="v.id">{{ v.registration }} ({{ v.brand }} {{ v.model }})</option> }
          </select>
        </div>
        <div class="form-field mb-1">
          <label>Type *</label>
          <select name="mt" [(ngModel)]="maintForm.type" required>
            @for (t of maintenanceTypes; track t) { <option [value]="t">{{ t }}</option> }
          </select>
        </div>
        <div class="form-field mb-1">
          <label>Status *</label>
          <select name="ms" [(ngModel)]="maintForm.status" required>
            @for (s of maintenanceStatuses; track s) { <option [value]="s">{{ s }}</option> }
          </select>
        </div>
        <div class="form-field mb-1"><label>Date *</label><input name="md" type="datetime-local" [(ngModel)]="maintForm.maintenanceDate" required /></div>
        <div class="form-field mb-1"><label>Cost *</label><input name="mc" type="number" step="0.01" [(ngModel)]="maintForm.cost" required /></div>
        <div class="form-field mb-1"><label>Description</label><input name="mde" [(ngModel)]="maintForm.description" /></div>
        <div class="actions-cell mt-1">
          <button type="submit" class="btn btn-primary" [disabled]="mForm.invalid">Save Maintenance</button>
          <button type="button" class="btn" (click)="maintDrawerOpen.set(false)">Cancel</button>
        </div>
      </form>
    </ff-drawer>

    <ff-drawer
      [open]="assignDrawerOpen()"
      title="Assign Driver to Vehicle"
      subtitle="Validates active DRIVER account and Available vehicle without IN_PROGRESS maintenance; marks vehicle inUse."
      (close)="assignDrawerOpen.set(false)"
    >
      <form (ngSubmit)="submitAssignment()" #aForm="ngForm">
        <div class="form-field mb-1">
          <label>Driver *</label>
          <select name="ad" [(ngModel)]="assignForm.driverId" required>
            @for (u of driverUsers(); track u.id) { <option [value]="u.id">{{ u.firstName }} {{ u.lastName }}</option> }
          </select>
        </div>
        <div class="form-field mb-1">
          <label>Available Vehicle *</label>
          <select name="av" [(ngModel)]="assignForm.vehicleId" required>
            @for (v of availableVehicles(); track v.id) { <option [value]="v.id">{{ v.registration }} · {{ v.brand }} {{ v.model }}</option> }
          </select>
        </div>
        <div class="form-field mb-1"><label>Start Date *</label><input name="as" type="datetime-local" [(ngModel)]="assignForm.startDate" required /></div>
        <div class="form-field mb-1"><label>End Date *</label><input name="ae" type="datetime-local" [(ngModel)]="assignForm.endDate" required /></div>
        <div class="actions-cell mt-1">
          <button type="submit" class="btn btn-primary" [disabled]="aForm.invalid">Assign</button>
          <button type="button" class="btn" (click)="assignDrawerOpen.set(false)">Cancel</button>
        </div>
      </form>
    </ff-drawer>

    <ff-drawer [open]="readiness() !== null" title="Vehicle Readiness Check" (close)="readiness.set(null)">
      @if (readiness()) {
        <div class="notice-box mb-1" [class.notice-box-info]="readiness()!.readyForAssignment" [class.notice-box-warn]="!readiness()!.readyForAssignment">
          <strong>{{ readiness()!.vehicle.registration }}</strong> —
          {{ readiness()!.readyForAssignment ? 'Ready for driver assignment' : 'Not ready for assignment' }}
        </div>
        <p><strong>Vehicle Status:</strong> {{ readiness()!.vehicle.status }}</p>
        <p><strong>Ongoing Maintenance:</strong> {{ readiness()!.hasOngoingMaintenance ? 'Yes' : 'No' }}</p>
        <h4 style="font-size:0.85rem; margin:1rem 0 0.5rem;">Maintenance History ({{ readiness()!.maintenances.length }})</h4>
        @for (m of readiness()!.maintenances; track m.id) {
          <div style="padding:0.45rem 0; border-top:1px solid var(--ff-border);">
            <span class="badge">{{ m.type }}</span> {{ m.status }} — {{ m.maintenanceDate | date:'short' }}
          </div>
        }
      }
    </ff-drawer>

    <ff-drawer [open]="selectedProfile() !== null" title="Driver Profile & History" (close)="selectedProfile.set(null)">
      @if (selectedProfile()) {
        <p><strong>{{ selectedProfile()!.user.firstName }} {{ selectedProfile()!.user.lastName }}</strong></p>
        <p class="mono">{{ selectedProfile()!.user.id }}</p>
        <p>{{ selectedProfile()!.user.email }} · {{ selectedProfile()!.user.phone || 'No phone' }}</p>
        <h4 style="font-size:0.85rem; margin:1rem 0 0.5rem;">Vehicle Assignments ({{ selectedProfile()!.assignments.length }})</h4>
        @for (a of selectedProfile()!.assignments; track a.idDriAss) {
          <div style="padding:0.5rem 0; border-top:1px solid var(--ff-border); display:flex; justify-content:space-between;">
            <span class="mono">{{ a.idVehicle }}</span>
            <span class="badge badge-info">{{ a.status }}</span>
          </div>
        }
      }
    </ff-drawer>

    <ff-drawer [open]="hiccupDrawerOpen()" [title]="editingHiccupId() ? 'Edit Hiccup' : 'Log Driver Hiccup'" (close)="hiccupDrawerOpen.set(false)">
      <form (ngSubmit)="submitHiccup()" #hForm="ngForm">
        <div class="form-field mb-1">
          <label>Type *</label>
          <select name="ht" [(ngModel)]="hiccupForm.hiccup" required>
            @for (t of hiccupTypes; track t) { <option [value]="t">{{ t }}</option> }
          </select>
        </div>
        <div class="form-field mb-1"><label>Driver Numeric ID *</label><input name="hd" type="number" [(ngModel)]="hiccupForm.idDriver" required /></div>
        <div class="form-field mb-1"><label>Start *</label><input name="hs" type="datetime-local" [(ngModel)]="hiccupForm.startDate" required /></div>
        <div class="form-field mb-1"><label>End *</label><input name="he" type="datetime-local" [(ngModel)]="hiccupForm.endDate" required /></div>
        <div class="form-field mb-1"><label>Reason</label><input name="hr" [(ngModel)]="hiccupForm.reason" /></div>
        <div class="actions-cell mt-1">
          <button type="submit" class="btn btn-primary" [disabled]="hForm.invalid">Save</button>
          <button type="button" class="btn" (click)="hiccupDrawerOpen.set(false)">Cancel</button>
        </div>
      </form>
    </ff-drawer>
  `
})
export class FleetWorkspaceComponent implements OnInit {
  readonly ws = inject(WorkspaceService);
  private readonly vehiclesService = inject(VehiclesService);
  private readonly driversService = inject(DriversService);
  private readonly toast = inject(ToastService);

  readonly vehicleStatuses: VehicleStatus[] = ['Available', 'inUse', 'OutOfService', 'UnderMaintenancence'];
  readonly maintenanceTypes: MaintenanceType[] = ['PREVENTIVE', 'CURATIVE', 'INSPECTION'];
  readonly maintenanceStatuses: MaintenanceStatus[] = ['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];
  readonly assignmentStatuses: AssignmentStatus[] = ['Planned', 'Active', 'Completed', 'Cancelled'];
  readonly hiccupTypes: HiccupType[] = ['OnLeave', 'SickLeave', 'Unavailable'];

  readonly vehicles = signal<VehicleDTO[]>([]);
  readonly availableVehicles = signal<VehicleDTO[]>([]);
  readonly maintenances = signal<MaintenanceDTO[]>([]);
  readonly assignments = signal<DriverAssignmentDTO[]>([]);
  readonly driverUsers = signal<UserDTO[]>([]);
  readonly hiccups = signal<DriverHiccupDTO[]>([]);
  readonly readiness = signal<VehicleReadinessDTO | null>(null);
  readonly selectedProfile = signal<DriverProfileDTO | null>(null);

  readonly assignSubTab = signal<'list' | 'drivers' | 'hiccups'>('list');
  readonly vehicleDrawerOpen = signal(false);
  readonly editingVehicleId = signal<string | null>(null);
  readonly maintDrawerOpen = signal(false);
  readonly editingMaintId = signal<string | null>(null);
  readonly assignDrawerOpen = signal(false);
  readonly hiccupDrawerOpen = signal(false);
  readonly editingHiccupId = signal<number | null>(null);

  statusFilter: VehicleStatus | '' = '';
  brandFilter = '';
  regSearch = '';
  maintStatusFilter: MaintenanceStatus | '' = '';
  maintTypeFilter: MaintenanceType | '' = '';
  assignStatusFilter: AssignmentStatus | '' = '';

  vehicleForm: VehicleDTO = { registration: '', brand: '', model: '', year: 2024, mileage: 0, status: 'Available' };
  maintForm: MaintenanceDTO = {
    vehicleId: '', type: 'PREVENTIVE', description: '',
    maintenanceDate: new Date().toISOString().slice(0, 16), cost: 0, status: 'SCHEDULED'
  };
  assignForm = {
    driverId: '', vehicleId: '',
    startDate: new Date().toISOString().slice(0, 16),
    endDate: new Date(Date.now() + 86400000).toISOString().slice(0, 16)
  };
  hiccupForm: DriverHiccupDTO = {
    hiccup: 'OnLeave', idDriver: 1,
    startDate: new Date().toISOString().slice(0, 16),
    endDate: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
    reason: ''
  };

  ngOnInit(): void {
    this.ws.syncRoleFromSlug('fleet');
    this.loadAll();
  }

  loadAll(): void {
    this.loadVehicles();
    this.loadMaintenances();
    this.loadAssignments();
    this.driversService.getDriverUsersAsync(false).subscribe({
      next: (u) => {
        this.driverUsers.set(u);
        if (!this.assignForm.driverId && u.length) this.assignForm.driverId = u[0].id;
      },
      error: () => {}
    });
    this.driversService.getAvailableVehiclesAsync().subscribe({
      next: (v) => {
        this.availableVehicles.set(v);
        if (!this.assignForm.vehicleId && v.length && v[0].id) this.assignForm.vehicleId = v[0].id;
      },
      error: () => {}
    });
    this.driversService.getHiccups().subscribe({ next: (h) => this.hiccups.set(h), error: () => {} });
  }

  countVehicles(status: VehicleStatus): number {
    return this.vehicles().filter((v) => v.status === status).length;
  }
  ongoingMaintenancesCount(): number {
    return this.maintenances().filter((m) => m.status === 'SCHEDULED' || m.status === 'IN_PROGRESS').length;
  }
  activeAssignmentsCount(): number {
    return this.assignments().filter((a) => a.status === 'Active').length;
  }

  loadVehicles(): void {
    this.vehiclesService.getVehicles(this.statusFilter || undefined, this.brandFilter || undefined).subscribe({
      next: (list) => {
        this.vehicles.set(list);
        if (list.length && !this.maintForm.vehicleId && list[0].id) this.maintForm.vehicleId = list[0].id;
      },
      error: (err) => this.toast.error(err, 'Failed to load vehicles')
    });
  }

  lookupByReg(): void {
    if (!this.regSearch.trim()) return;
    this.vehiclesService.getVehicleByRegistration(this.regSearch.trim()).subscribe({
      next: (v) => this.vehicles.set([v]),
      error: (err) => this.toast.error(err, 'Vehicle not found')
    });
  }

  openNewVehicle(): void {
    this.editingVehicleId.set(null);
    this.vehicleForm = { registration: '', brand: '', model: '', year: 2024, mileage: 0, status: 'Available' };
    this.vehicleDrawerOpen.set(true);
  }

  openEditVehicle(v: VehicleDTO): void {
    this.editingVehicleId.set(v.id!);
    this.vehicleForm = { ...v };
    this.vehicleDrawerOpen.set(true);
  }

  submitVehicle(): void {
    const id = this.editingVehicleId();
    const payload = { ...this.vehicleForm, year: Number(this.vehicleForm.year), mileage: Number(this.vehicleForm.mileage) };
    const req$ = id ? this.vehiclesService.updateVehicle(id, payload) : this.vehiclesService.createVehicle(payload);
    req$.subscribe({
      next: () => {
        this.toast.success(id ? 'Vehicle updated' : 'Vehicle registered');
        this.vehicleDrawerOpen.set(false);
        this.loadAll();
      },
      error: (err) => this.toast.error(err, 'Vehicle save failed')
    });
  }

  deleteVehicle(v: VehicleDTO): void {
    if (!confirm(`Delete vehicle ${v.registration}?`)) return;
    this.vehiclesService.deleteVehicle(v.id!).subscribe({
      next: () => {
        this.toast.success('Vehicle deleted');
        this.loadAll();
      },
      error: (err) => this.toast.error(err, 'Failed to delete vehicle')
    });
  }

  checkReadiness(v: VehicleDTO): void {
    this.driversService.getVehicleReadinessAsync(v.id!).subscribe({
      next: (r) => this.readiness.set(r),
      error: (err) => this.toast.error(err, 'Readiness check failed')
    });
  }

  loadMaintenances(): void {
    this.vehiclesService.getMaintenances(this.maintStatusFilter || undefined, this.maintTypeFilter || undefined).subscribe({
      next: (list) => this.maintenances.set(list),
      error: (err) => this.toast.error(err, 'Failed to load maintenances')
    });
  }

  openNewMaint(): void {
    this.editingMaintId.set(null);
    this.maintForm = {
      vehicleId: this.vehicles()[0]?.id ?? '', type: 'PREVENTIVE', description: '',
      maintenanceDate: new Date().toISOString().slice(0, 16), cost: 0, status: 'SCHEDULED'
    };
    this.maintDrawerOpen.set(true);
  }

  openEditMaint(m: MaintenanceDTO): void {
    this.editingMaintId.set(m.id!);
    this.maintForm = { ...m, maintenanceDate: String(m.maintenanceDate).slice(0, 16) };
    this.maintDrawerOpen.set(true);
  }

  submitMaintenance(): void {
    const id = this.editingMaintId();
    const payload: MaintenanceDTO = {
      ...this.maintForm,
      maintenanceDate: new Date(this.maintForm.maintenanceDate).toISOString(),
      cost: Number(this.maintForm.cost)
    };
    const req$ = id ? this.vehiclesService.updateMaintenance(id, payload) : this.vehiclesService.createMaintenance(payload);
    req$.subscribe({
      next: () => {
        this.toast.success(id ? 'Maintenance updated' : 'Maintenance logged');
        this.maintDrawerOpen.set(false);
        this.loadAll();
      },
      error: (err) => this.toast.error(err, 'Maintenance save failed')
    });
  }

  deleteMaintenance(m: MaintenanceDTO): void {
    if (!confirm('Delete maintenance log?')) return;
    this.vehiclesService.deleteMaintenance(m.id!).subscribe({
      next: () => {
        this.toast.success('Maintenance deleted');
        this.loadMaintenances();
      },
      error: (err) => this.toast.error(err, 'Failed to delete maintenance')
    });
  }

  loadAssignments(): void {
    const req$ = this.assignStatusFilter
      ? this.driversService.getAssignmentsByStatus(this.assignStatusFilter)
      : this.driversService.getAssignments();
    req$.subscribe({
      next: (list) => this.assignments.set(list),
      error: (err) => this.toast.error(err, 'Failed to load assignments')
    });
  }

  submitAssignment(): void {
    this.driversService.assignDriverToVehicle(this.assignForm.driverId, this.assignForm.vehicleId, {
      startDate: this.assignForm.startDate,
      endDate: this.assignForm.endDate,
      status: 'Active'
    }).subscribe({
      next: () => {
        this.toast.success('Driver assigned to vehicle');
        this.assignDrawerOpen.set(false);
        this.loadAll();
      },
      error: (err) => this.toast.error(err, 'Assignment validation failed')
    });
  }

  completeAssignment(a: DriverAssignmentDTO): void {
    this.driversService.completeAssignment(a.idDriAss!, 1, 'Completed via Fleet Console').subscribe({
      next: () => {
        this.toast.success('Assignment completed');
        this.loadAll();
      },
      error: (err) => this.toast.error(err, 'Failed to complete assignment')
    });
  }

  cancelAssignment(a: DriverAssignmentDTO): void {
    this.driversService.cancelAssignment(a.idDriAss!, 1, 'Cancelled via Fleet Console').subscribe({
      next: () => {
        this.toast.success('Assignment cancelled');
        this.loadAll();
      },
      error: (err) => this.toast.error(err, 'Failed to cancel assignment')
    });
  }

  deleteAssignment(a: DriverAssignmentDTO): void {
    if (!confirm(`Delete assignment #${a.idDriAss}?`)) return;
    this.driversService.deleteAssignment(a.idDriAss!).subscribe({
      next: () => {
        this.toast.success('Assignment deleted');
        this.loadAssignments();
      },
      error: (err) => this.toast.error(err, 'Failed to delete assignment')
    });
  }

  openProfile(driverId: string): void {
    this.driversService.getDriverProfileAsync(driverId).subscribe({
      next: (p) => this.selectedProfile.set(p),
      error: (err) => this.toast.error(err, 'Failed to load driver profile')
    });
  }

  openNewHiccup(): void {
    this.editingHiccupId.set(null);
    this.hiccupDrawerOpen.set(true);
  }

  openEditHiccup(h: DriverHiccupDTO): void {
    this.editingHiccupId.set(h.idDriHic!);
    this.hiccupForm = { ...h, startDate: String(h.startDate).slice(0, 16), endDate: String(h.endDate).slice(0, 16) };
    this.hiccupDrawerOpen.set(true);
  }

  submitHiccup(): void {
    const id = this.editingHiccupId();
    const payload: DriverHiccupDTO = { ...this.hiccupForm, idDriver: Number(this.hiccupForm.idDriver) };
    const req$ = id !== null ? this.driversService.updateHiccup(id, payload) : this.driversService.createHiccup(payload);
    req$.subscribe({
      next: () => {
        this.toast.success('Hiccup saved');
        this.hiccupDrawerOpen.set(false);
        this.loadAll();
      },
      error: (err) => this.toast.error(err, 'Failed to save hiccup')
    });
  }

  deleteHiccup(h: DriverHiccupDTO): void {
    this.driversService.deleteHiccup(h.idDriHic!).subscribe({
      next: () => {
        this.toast.success('Hiccup deleted');
        this.loadAll();
      },
      error: (err) => this.toast.error(err, 'Failed to delete hiccup')
    });
  }

  vehicleBadge(s: VehicleStatus): string {
    switch (s) {
      case 'Available': return 'badge-success';
      case 'inUse': return 'badge-info';
      case 'UnderMaintenancence': return 'badge-warning';
      default: return 'badge-danger';
    }
  }
}

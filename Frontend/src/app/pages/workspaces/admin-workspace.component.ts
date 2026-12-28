import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { catchError, forkJoin, of } from 'rxjs';
import {
  AssignmentHistoryDTO,
  AuditAction,
  AuditLogDTO,
  Role,
  UserDTO,
  UserRequest
} from '../../core/models/fleetflow.models';
import { DeliveriesService } from '../../core/services/deliveries.service';
import { DriversService } from '../../core/services/drivers.service';
import { OrdersService } from '../../core/services/orders.service';
import { StorageService } from '../../core/services/storage.service';
import { ToastService } from '../../core/services/toast.service';
import { UsersService } from '../../core/services/users.service';
import { VehiclesService } from '../../core/services/vehicles.service';
import { WorkspaceService } from '../../core/services/workspace.service';
import { DrawerComponent } from '../../shared/components/drawer.component';
import { IconComponent } from '../../shared/components/icon.component';

@Component({
  selector: 'app-admin-workspace',
  imports: [CommonModule, FormsModule, DrawerComponent, IconComponent],
  template: `
    <div class="page-header">
      <div>
        <h1>System Administration</h1>
        <p class="page-subtitle">Platform health, user directory governance, storage audit logs, and assignment history</p>
      </div>
      <div class="header-actions">
        <button class="btn" (click)="refreshAll()" [disabled]="loading()">
          <ff-icon name="refresh" [size]="15" />
          {{ loading() ? 'Refreshing...' : 'Refresh' }}
        </button>
        @if (ws.activeSection() === 'users') {
          <button class="btn btn-primary" (click)="openCreateUser()">
            <ff-icon name="plus" [size]="15" />
            New User
          </button>
        }
      </div>
    </div>

    @if (ws.activeSection() === 'overview') {
      <div class="kpi-strip">
        <div class="kpi-cell">
          <div class="kpi-label">Registered Users</div>
          <div class="kpi-value">{{ users().length }}</div>
          <div class="kpi-meta">{{ activeUsersCount() }} active accounts</div>
        </div>
        <div class="kpi-cell">
          <div class="kpi-label">Storage Audit Events</div>
          <div class="kpi-value">{{ auditLogs().length }}</div>
          <div class="kpi-meta">Warehouse & bay trail</div>
        </div>
        <div class="kpi-cell">
          <div class="kpi-label">Assignment Transitions</div>
          <div class="kpi-value">{{ histories().length }}</div>
          <div class="kpi-meta">Driver assignment history</div>
        </div>
        <div class="kpi-cell">
          <div class="kpi-label">Microservices Online</div>
          <div class="kpi-value">{{ onlineServicesCount() }} / 6</div>
          <div class="kpi-meta">Via APIGateway :9000</div>
        </div>
      </div>

      <section class="card mb-1">
        <div class="card-title"><span>Microservice Connectivity</span></div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Service</th><th>Port / Base Path</th><th>Status</th><th>Detail</th></tr>
            </thead>
            <tbody>
              @for (s of serviceHealth(); track s.name) {
                <tr>
                  <td><strong>{{ s.name }}</strong></td>
                  <td class="mono">{{ s.endpoint }}</td>
                  <td>
                    <span class="badge" [class.badge-success]="s.online" [class.badge-danger]="!s.online">
                      {{ s.online ? 'Reachable' : 'Offline' }}
                    </span>
                  </td>
                  <td>{{ s.detail }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    }

    @if (ws.activeSection() === 'users') {
      <section class="card">
        <div class="toolbar" style="justify-content:space-between;">
          <div style="display:flex; align-items:center; gap:0.5rem;">
            <select style="width:210px;" [ngModel]="roleFilter()" (ngModelChange)="onRoleFilter($event)">
              <option value="">All Roles</option>
              @for (r of roles; track r) { <option [value]="r">{{ r }}</option> }
            </select>
            <span class="badge">{{ users().length }} users</span>
          </div>
        </div>

        @if (loading()) {
          <div class="skeleton-line mb-1"></div>
          <div class="skeleton-line" style="width:70%;"></div>
        } @else if (users().length === 0) {
          <div class="empty-state">
            <strong>No users match this filter</strong>
            Create an account or clear the role filter to view existing directory entries.
          </div>
        } @else {
          <div class="table-wrap">
            <table>
              <thead>
                <tr><th>ID</th><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                @for (u of users(); track u.id) {
                  <tr>
                    <td class="mono">{{ u.id | slice:0:8 }}</td>
                    <td><strong>{{ u.firstName }} {{ u.lastName }}</strong></td>
                    <td>{{ u.email }}</td>
                    <td class="num">{{ u.phone || '—' }}</td>
                    <td><span class="badge badge-teal">{{ u.role }}</span></td>
                    <td>
                      <span class="badge" [class.badge-success]="u.active" [class.badge-danger]="!u.active">
                        {{ u.active ? 'Active' : 'Inactive' }}
                      </span>
                    </td>
                    <td class="actions-cell">
                      <button class="btn btn-sm" (click)="openEditUser(u)">Edit</button>
                      <button class="btn btn-sm" (click)="toggleActive(u)">
                        {{ u.active ? 'Deactivate' : 'Activate' }}
                      </button>
                      <button class="btn btn-sm btn-danger" (click)="deleteUser(u)">Delete</button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    }

    @if (ws.activeSection() === 'audit') {
      <section class="card">
        <div class="toolbar">
          <select [(ngModel)]="auditActionFilter" style="width:220px;">
            <option value="">All Audit Actions</option>
            @for (a of auditActions; track a) { <option [value]="a">{{ a }}</option> }
          </select>
          <button class="btn btn-sm" (click)="loadAuditLogs()">Apply</button>
        </div>

        @if (auditLogs().length === 0) {
          <div class="empty-state"><strong>No audit logs recorded</strong>Warehouse mutations will appear here automatically.</div>
        } @else {
          <div class="table-wrap">
            <table>
              <thead>
                <tr><th>Timestamp</th><th>Action</th><th>Entity</th><th>Transition</th><th>Warehouse</th><th>Actor</th><th>Details</th></tr>
              </thead>
              <tbody>
                @for (log of auditLogs(); track log.id) {
                  <tr>
                    <td>{{ log.timestamp | date:'short' }}</td>
                    <td><span class="badge badge-info">{{ log.action }}</span></td>
                    <td>{{ log.entityType }} #{{ log.entityId }}</td>
                    <td>{{ log.previousState || '—' }} → {{ log.newState || '—' }}</td>
                    <td>{{ log.warehouseId || '—' }}</td>
                    <td class="num">{{ log.performedBy }}</td>
                    <td>{{ log.details || '—' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    }

    @if (ws.activeSection() === 'histories') {
      <section class="card">
        <div class="card-title"><span>Driver Assignment Status History ({{ histories().length }})</span></div>
        @if (histories().length === 0) {
          <div class="empty-state"><strong>No assignment history entries</strong>Transitions from Drivers assignments appear here.</div>
        } @else {
          <div class="table-wrap">
            <table>
              <thead>
                <tr><th>ID</th><th>Changed At</th><th>Status Change</th><th>Changed By</th><th>Reason</th><th>Action</th></tr>
              </thead>
              <tbody>
                @for (h of histories(); track h.idAssHis) {
                  <tr>
                    <td class="mono">#{{ h.idAssHis }}</td>
                    <td>{{ h.changeDate | date:'short' }}</td>
                    <td>{{ h.previousStatus }} → <strong>{{ h.newStatus }}</strong></td>
                    <td class="num">{{ h.changedBy }}</td>
                    <td>{{ h.reason || '—' }}</td>
                    <td>
                      <button class="btn btn-sm btn-danger" (click)="deleteHistory(h)">Delete</button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    }

    <ff-drawer
      [open]="userDrawerOpen()"
      [title]="editingUserId() ? 'Edit User Account' : 'Create User Account'"
      subtitle="Note: Drivers with unfinished deliveries cannot be deactivated, deleted, or moved off DRIVER role."
      (close)="userDrawerOpen.set(false)"
    >
      <form (ngSubmit)="submitUser()" #uForm="ngForm">
        <div class="form-field mb-1">
          <label>First Name *</label>
          <input name="ufn" [(ngModel)]="userForm.firstName" required placeholder="Ali" />
        </div>
        <div class="form-field mb-1">
          <label>Last Name *</label>
          <input name="uln" [(ngModel)]="userForm.lastName" required placeholder="Ben Salah" />
        </div>
        <div class="form-field mb-1">
          <label>Email *</label>
          <input name="uem" type="email" [(ngModel)]="userForm.email" required placeholder="ali@fleetflow.tn" />
        </div>
        <div class="form-field mb-1">
          <label>Phone (8-15 digits)</label>
          <input name="uph" [(ngModel)]="userForm.phone" placeholder="+21622111000" />
        </div>
        <div class="form-field mb-1">
          <label>Role *</label>
          <select name="uro" [(ngModel)]="userForm.role" required>
            @for (r of roles; track r) { <option [value]="r">{{ r }}</option> }
          </select>
        </div>
        <div class="actions-cell mt-1">
          <button type="submit" class="btn btn-primary" [disabled]="uForm.invalid">
            {{ editingUserId() ? 'Save Changes' : 'Create User' }}
          </button>
          <button type="button" class="btn" (click)="userDrawerOpen.set(false)">Cancel</button>
        </div>
      </form>
    </ff-drawer>
  `
})
export class AdminWorkspaceComponent implements OnInit {
  readonly ws = inject(WorkspaceService);
  private readonly usersService = inject(UsersService);
  private readonly ordersService = inject(OrdersService);
  private readonly storageService = inject(StorageService);
  private readonly vehiclesService = inject(VehiclesService);
  private readonly driversService = inject(DriversService);
  private readonly deliveriesService = inject(DeliveriesService);
  private readonly toast = inject(ToastService);

  readonly roles: Role[] = ['ADMIN', 'WAREHOUSE_MANAGER', 'FLEET_MANAGER', 'LOGISTICS_MANAGER', 'DRIVER', 'CUSTOMER'];
  readonly auditActions: AuditAction[] = [
    'WAREHOUSE_CREATED', 'WAREHOUSE_UPDATED', 'WAREHOUSE_DELETED',
    'BAY_CREATED', 'BAY_UPDATED', 'BAY_DELETED',
    'PACKAGE_ALLOCATED', 'PACKAGE_RELEASED'
  ];

  readonly loading = signal(false);
  readonly users = signal<UserDTO[]>([]);
  readonly auditLogs = signal<AuditLogDTO[]>([]);
  readonly histories = signal<AssignmentHistoryDTO[]>([]);
  readonly roleFilter = signal<Role | ''>('');
  readonly serviceHealth = signal<Array<{ name: string; endpoint: string; online: boolean; detail: string }>>([]);

  auditActionFilter: AuditAction | '' = '';
  readonly userDrawerOpen = signal(false);
  readonly editingUserId = signal<string | null>(null);
  userForm: UserRequest = { firstName: '', lastName: '', email: '', phone: '', role: 'DRIVER' };

  ngOnInit(): void {
    this.ws.syncRoleFromSlug('admin');
    this.refreshAll();
  }

  refreshAll(): void {
    this.loading.set(true);
    forkJoin({
      users: this.usersService.findAll(this.roleFilter() || undefined).pipe(catchError(() => of(null))),
      orders: this.ordersService.getStatistics().pipe(catchError(() => of(null))),
      storage: this.storageService.checkAllCapacities().pipe(catchError(() => of(null))),
      vehicles: this.vehiclesService.getVehicles().pipe(catchError(() => of(null))),
      drivers: this.driversService.getAssignments().pipe(catchError(() => of(null))),
      deliveries: this.deliveriesService.getRoutes().pipe(catchError(() => of(null))),
      audits: this.storageService.getAuditLogs().pipe(catchError(() => of(null))),
      histories: this.driversService.getHistories().pipe(catchError(() => of(null)))
    }).subscribe((res) => {
      if (res.users) this.users.set(res.users);
      if (res.audits) this.auditLogs.set(res.audits);
      if (res.histories) this.histories.set(res.histories);
      this.serviceHealth.set([
        { name: 'Users', endpoint: '8086 · /api/users', online: res.users !== null, detail: res.users ? `${res.users.length} accounts` : 'Unavailable' },
        { name: 'orders-packages-service', endpoint: '8081 · /api/orders', online: res.orders !== null, detail: res.orders ? `${res.orders.totalOrders} orders` : 'Unavailable' },
        { name: 'Storage', endpoint: '8082 · /api/warehouses', online: res.storage !== null, detail: res.storage ? `${res.storage.length} warehouses` : 'Unavailable' },
        { name: 'Vehicles', endpoint: '8083 · /vmapi/vehicles', online: res.vehicles !== null, detail: res.vehicles ? `${res.vehicles.length} vehicles` : 'Unavailable' },
        { name: 'Drivers', endpoint: '8084 · /api/drivers', online: res.drivers !== null, detail: res.drivers ? `${res.drivers.length} assignments` : 'Unavailable' },
        { name: 'Deliveries', endpoint: '8085 · /api/routes', online: res.deliveries !== null, detail: res.deliveries ? `${res.deliveries.length} routes` : 'Unavailable' }
      ]);
      this.loading.set(false);
    });
  }

  activeUsersCount(): number {
    return this.users().filter((u) => u.active).length;
  }

  onlineServicesCount(): number {
    return this.serviceHealth().filter((s) => s.online).length;
  }

  onRoleFilter(val: Role | ''): void {
    this.roleFilter.set(val);
    this.usersService.findAll(val || undefined).subscribe({
      next: (list) => this.users.set(list),
      error: (err) => this.toast.error(err, 'Failed to filter users')
    });
  }

  openCreateUser(): void {
    this.editingUserId.set(null);
    this.userForm = { firstName: '', lastName: '', email: '', phone: '', role: 'DRIVER' };
    this.userDrawerOpen.set(true);
  }

  openEditUser(u: UserDTO): void {
    this.editingUserId.set(u.id);
    this.userForm = { firstName: u.firstName, lastName: u.lastName, email: u.email, phone: u.phone ?? '', role: u.role };
    this.userDrawerOpen.set(true);
  }

  submitUser(): void {
    const id = this.editingUserId();
    const payload: UserRequest = {
      firstName: this.userForm.firstName.trim(),
      lastName: this.userForm.lastName.trim(),
      email: this.userForm.email.trim(),
      phone: this.userForm.phone?.trim() || undefined,
      role: this.userForm.role
    };
    const req$ = id ? this.usersService.update(id, payload) : this.usersService.create(payload);
    req$.subscribe({
      next: () => {
        this.toast.success(id ? 'User updated' : 'User created');
        this.userDrawerOpen.set(false);
        this.ws.refreshDriversList();
        this.refreshAll();
      },
      error: (err) => this.toast.error(err, 'User operation failed')
    });
  }

  toggleActive(u: UserDTO): void {
    const req$ = u.active ? this.usersService.deactivate(u.id) : this.usersService.activate(u.id);
    req$.subscribe({
      next: () => {
        this.toast.success(u.active ? 'User deactivated' : 'User activated');
        this.ws.refreshDriversList();
        this.refreshAll();
      },
      error: (err) => this.toast.error(err, 'Status change blocked')
    });
  }

  deleteUser(u: UserDTO): void {
    if (!confirm(`Delete user ${u.firstName} ${u.lastName}?`)) return;
    this.usersService.delete(u.id).subscribe({
      next: () => {
        this.toast.success('User deleted');
        this.ws.refreshDriversList();
        this.refreshAll();
      },
      error: (err) => this.toast.error(err, 'Cannot delete user')
    });
  }

  loadAuditLogs(): void {
    const req$ = this.auditActionFilter
      ? this.storageService.getAuditLogsByAction(this.auditActionFilter)
      : this.storageService.getAuditLogs();
    req$.subscribe({
      next: (logs) => this.auditLogs.set(logs),
      error: (err) => this.toast.error(err, 'Failed to load audit logs')
    });
  }

  deleteHistory(h: AssignmentHistoryDTO): void {
    this.driversService.deleteHistory(h.idAssHis!).subscribe({
      next: () => {
        this.toast.success('History entry deleted');
        this.refreshAll();
      },
      error: (err) => this.toast.error(err, 'Failed to delete history entry')
    });
  }
}

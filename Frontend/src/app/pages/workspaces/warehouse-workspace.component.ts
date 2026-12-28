import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AllocatePackageRequest,
  AuditAction,
  AuditLogDTO,
  BayStatus,
  CapacityCheckDTO,
  StorageAllocationDTO,
  StorageBayDTO,
  WarehouseDTO,
  WarehouseStatus
} from '../../core/models/fleetflow.models';
import { StorageService } from '../../core/services/storage.service';
import { ToastService } from '../../core/services/toast.service';
import { WorkspaceService } from '../../core/services/workspace.service';
import { DrawerComponent } from '../../shared/components/drawer.component';
import { IconComponent } from '../../shared/components/icon.component';

@Component({
  selector: 'app-warehouse-workspace',
  imports: [CommonModule, FormsModule, DrawerComponent, IconComponent],
  template: `
    <div class="page-header">
      <div>
        <h1>Warehouse & Storage Operations</h1>
        <p class="page-subtitle">Monitor facility capacity, configure storage bays, allocate packages, and review audit logs</p>
      </div>
      <div class="header-actions">
        <button class="btn" (click)="loadAll()">
          <ff-icon name="refresh" [size]="15" />
          Refresh
        </button>
        @if (ws.activeSection() === 'warehouses') {
          <button class="btn btn-primary" (click)="openNewWarehouse()">
            <ff-icon name="plus" [size]="15" />
            New Warehouse
          </button>
        }
        @if (ws.activeSection() === 'bays') {
          <button class="btn btn-primary" (click)="openNewBay()">
            <ff-icon name="plus" [size]="15" />
            New Storage Bay
          </button>
        }
        @if (ws.activeSection() === 'allocations') {
          <button class="btn btn-primary" (click)="allocDrawerOpen.set(true)">
            <ff-icon name="plus" [size]="15" />
            Allocate Package
          </button>
        }
      </div>
    </div>

    @if (ws.activeSection() === 'overview') {
      <div class="kpi-strip">
        <div class="kpi-cell">
          <div class="kpi-label">Warehouses</div>
          <div class="kpi-value">{{ warehouses().length }}</div>
          <div class="kpi-meta">{{ activeWarehousesCount() }} active</div>
        </div>
        <div class="kpi-cell">
          <div class="kpi-label">Storage Bays</div>
          <div class="kpi-value">{{ bays().length }}</div>
          <div class="kpi-meta">{{ availableBaysCount() }} available</div>
        </div>
        <div class="kpi-cell">
          <div class="kpi-label">Active Allocations</div>
          <div class="kpi-value">{{ activeAllocationsCount() }}</div>
          <div class="kpi-meta">Packages currently in bays</div>
        </div>
        <div class="kpi-cell">
          <div class="kpi-label">Audit Events</div>
          <div class="kpi-value">{{ auditLogs().length }}</div>
          <div class="kpi-meta">Tracked actions</div>
        </div>
      </div>

      <section class="card">
        <div class="card-title"><span>Facility Capacity Breakdown</span></div>
        @if (capacities().length === 0) {
          <div class="empty-state"><strong>No warehouses configured</strong>Switch to Warehouses to register your first facility.</div>
        } @else {
          <div class="table-wrap">
            <table>
              <thead>
                <tr><th>Warehouse</th><th>Status</th><th>Occupied / Total</th><th>Utilization</th><th>Bays (Avail / Total)</th></tr>
              </thead>
              <tbody>
                @for (c of capacities(); track c.warehouseId) {
                  <tr>
                    <td><strong>{{ c.warehouseName }}</strong></td>
                    <td><span class="badge badge-teal">{{ c.warehouseStatus }}</span></td>
                    <td class="num">{{ c.occupiedCapacity }} / {{ c.totalCapacity }}</td>
                    <td style="min-width:170px;">
                      <div style="display:flex; align-items:center; gap:0.5rem;">
                        <div class="progress-bar"><div class="progress-fill" [style.width.%]="c.occupancyRatePercent"></div></div>
                        <span class="num">{{ c.occupancyRatePercent }}%</span>
                      </div>
                    </td>
                    <td class="num">{{ c.availableBays }} / {{ c.totalBays }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    }

    @if (ws.activeSection() === 'warehouses') {
      <section class="card">
        <div class="toolbar">
          <input [(ngModel)]="cityFilter" placeholder="Filter by city" style="width:190px;" />
          <select [(ngModel)]="statusFilter" style="width:165px;">
            <option value="">All Statuses</option>
            @for (s of warehouseStatuses; track s) { <option [value]="s">{{ s }}</option> }
          </select>
          <button class="btn btn-sm" (click)="loadWarehouses()">Apply</button>
        </div>

        @if (warehouses().length === 0) {
          <div class="empty-state"><strong>No warehouses found</strong>Click New Warehouse to add a storage facility.</div>
        } @else {
          <div class="table-wrap">
            <table>
              <thead>
                <tr><th>ID</th><th>Name</th><th>City</th><th>Address</th><th>Capacity</th><th>Occupied / Available</th><th>Bays</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                @for (w of warehouses(); track w.id) {
                  <tr>
                    <td class="mono">#{{ w.id }}</td>
                    <td><strong>{{ w.name }}</strong></td>
                    <td>{{ w.city }}</td>
                    <td>{{ w.address }}</td>
                    <td class="num">{{ w.capacity }}</td>
                    <td class="num">{{ w.occupiedCapacity || 0 }} / {{ w.availableCapacity ?? w.capacity }}</td>
                    <td class="num">{{ w.bayCount || 0 }}</td>
                    <td><span class="badge badge-info">{{ w.status }}</span></td>
                    <td class="actions-cell">
                      <button class="btn btn-sm" (click)="openEditWarehouse(w)">Edit</button>
                      <button class="btn btn-sm btn-danger" (click)="deleteWarehouse(w)">Delete</button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    }

    @if (ws.activeSection() === 'bays') {
      <section class="card">
        <div class="toolbar">
          <select [(ngModel)]="bayWarehouseFilter" style="width:230px;">
            <option value="">All Warehouses</option>
            @for (w of warehouses(); track w.id) { <option [value]="w.id">{{ w.name }} (#{{ w.id }})</option> }
          </select>
          <button class="btn btn-sm" (click)="loadBays()">Filter</button>
        </div>

        @if (bays().length === 0) {
          <div class="empty-state"><strong>No storage bays found</strong>Create a bay inside an active warehouse.</div>
        } @else {
          <div class="table-wrap">
            <table>
              <thead>
                <tr><th>ID</th><th>Bay Code</th><th>Warehouse</th><th>Capacity</th><th>Occupied</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                @for (b of bays(); track b.id) {
                  <tr>
                    <td class="mono">#{{ b.id }}</td>
                    <td><strong>{{ b.bayCode }}</strong></td>
                    <td>{{ b.warehouseName || ('#' + b.warehouseId) }}</td>
                    <td class="num">{{ b.capacity }}</td>
                    <td class="num">{{ b.occupiedCapacity || 0 }}</td>
                    <td><span class="badge badge-info">{{ b.status }}</span></td>
                    <td class="actions-cell">
                      <button class="btn btn-sm" (click)="openEditBay(b)">Edit</button>
                      @if (b.status !== 'Unavailable') {
                        <button class="btn btn-sm btn-warning" (click)="changeBayStatus(b, 'Unavailable')">Disable</button>
                      } @else {
                        <button class="btn btn-sm btn-success" (click)="changeBayStatus(b, 'Available')">Restore</button>
                      }
                      <button class="btn btn-sm btn-danger" (click)="deleteBay(b)">Delete</button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    }

    @if (ws.activeSection() === 'allocations') {
      <section class="card">
        <div class="toolbar" style="justify-content:space-between;">
          <div style="display:flex; gap:0.45rem;">
            <button class="btn btn-sm" [class.btn-primary]="activeAllocationsOnly()" (click)="toggleActiveAllocations(true)">Active Only</button>
            <button class="btn btn-sm" [class.btn-primary]="!activeAllocationsOnly()" (click)="toggleActiveAllocations(false)">All History</button>
          </div>
          <div style="display:flex; gap:0.45rem; align-items:center;">
            <input [(ngModel)]="releasePkgId" type="number" placeholder="Release by Package ID" style="width:185px;" />
            <button class="btn btn-sm btn-warning" (click)="releaseByPackage()">Release</button>
          </div>
        </div>

        @if (allocations().length === 0) {
          <div class="empty-state"><strong>No allocations recorded</strong>Use Allocate Package to place an incoming parcel into a bay.</div>
        } @else {
          <div class="table-wrap">
            <table>
              <thead>
                <tr><th>ID</th><th>Package</th><th>Bay</th><th>Warehouse</th><th>Volume</th><th>Allocated</th><th>State</th><th>Action</th></tr>
              </thead>
              <tbody>
                @for (a of allocations(); track a.id) {
                  <tr>
                    <td class="mono">#{{ a.id }}</td>
                    <td>#{{ a.idPackage }} <span class="mono">{{ a.packageBarcode || '' }}</span></td>
                    <td>{{ a.bayCode || ('#' + a.storageBayId) }}</td>
                    <td>{{ a.warehouseName || ('#' + a.warehouseId) }}</td>
                    <td class="num">{{ a.occupiedVolume }}</td>
                    <td>{{ a.allocatedAt | date:'short' }}</td>
                    <td>
                      <span class="badge" [class.badge-success]="a.active" [class.badge-teal]="!a.active">
                        {{ a.active ? 'Active' : 'Released' }}
                      </span>
                    </td>
                    <td>
                      @if (a.active) {
                        <button class="btn btn-sm btn-warning" (click)="releaseAllocation(a.id)">Release</button>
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

    @if (ws.activeSection() === 'audit') {
      <section class="card">
        <div class="toolbar">
          <select [(ngModel)]="auditWarehouseFilter" style="width:210px;">
            <option value="">All Warehouses</option>
            @for (w of warehouses(); track w.id) { <option [value]="w.id">{{ w.name }}</option> }
          </select>
          <select [(ngModel)]="auditActionFilter" style="width:210px;">
            <option value="">All Actions</option>
            @for (act of auditActions; track act) { <option [value]="act">{{ act }}</option> }
          </select>
          <button class="btn btn-sm" (click)="loadAuditLogs()">Filter</button>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Time</th><th>Action</th><th>Entity</th><th>State Change</th><th>Warehouse</th><th>Actor</th><th>Details</th></tr>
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
      </section>
    }

    <ff-drawer
      [open]="warehouseDrawerOpen()"
      [title]="editingWarehouseId() ? 'Edit Warehouse' : 'New Warehouse'"
      (close)="warehouseDrawerOpen.set(false)"
    >
      <form (ngSubmit)="submitWarehouse()" #whForm="ngForm">
        <div class="form-field mb-1"><label>Name *</label><input name="wn" [(ngModel)]="warehouseForm.name" required /></div>
        <div class="form-field mb-1"><label>Address *</label><input name="wa" [(ngModel)]="warehouseForm.address" required /></div>
        <div class="form-field mb-1"><label>City *</label><input name="wc" [(ngModel)]="warehouseForm.city" required /></div>
        <div class="form-field mb-1"><label>Capacity *</label><input name="wcap" type="number" step="0.01" min="0.01" [(ngModel)]="warehouseForm.capacity" required /></div>
        <div class="form-field mb-1">
          <label>Status</label>
          <select name="ws" [(ngModel)]="warehouseForm.status">
            @for (s of warehouseStatuses; track s) { <option [value]="s">{{ s }}</option> }
          </select>
        </div>
        <div class="form-field mb-1"><label>Performed By (Numeric ID)</label><input name="wb" type="number" [(ngModel)]="warehouseForm.performedBy" /></div>
        <div class="actions-cell mt-1">
          <button type="submit" class="btn btn-primary" [disabled]="whForm.invalid">Save Warehouse</button>
          <button type="button" class="btn" (click)="warehouseDrawerOpen.set(false)">Cancel</button>
        </div>
      </form>
    </ff-drawer>

    <ff-drawer
      [open]="bayDrawerOpen()"
      [title]="editingBayId() ? 'Edit Storage Bay' : 'New Storage Bay'"
      (close)="bayDrawerOpen.set(false)"
    >
      <form (ngSubmit)="submitBay()" #bForm="ngForm">
        <div class="form-field mb-1"><label>Bay Code *</label><input name="bc" [(ngModel)]="bayForm.bayCode" required placeholder="BAY-A1" /></div>
        <div class="form-field mb-1"><label>Capacity *</label><input name="bcap" type="number" step="0.01" min="0.01" [(ngModel)]="bayForm.capacity" required /></div>
        <div class="form-field mb-1">
          <label>Warehouse *</label>
          <select name="bwh" [(ngModel)]="bayForm.warehouseId" required>
            @for (w of warehouses(); track w.id) { <option [value]="w.id">{{ w.name }} (#{{ w.id }})</option> }
          </select>
        </div>
        <div class="form-field mb-1"><label>Performed By (Numeric ID)</label><input name="bb" type="number" [(ngModel)]="bayForm.performedBy" /></div>
        <div class="actions-cell mt-1">
          <button type="submit" class="btn btn-primary" [disabled]="bForm.invalid">Save Bay</button>
          <button type="button" class="btn" (click)="bayDrawerOpen.set(false)">Cancel</button>
        </div>
      </form>
    </ff-drawer>

    <ff-drawer
      [open]="allocDrawerOpen()"
      title="Allocate Package to Storage Bay"
      subtitle="Requires an active warehouse bay with sufficient available volume."
      (close)="allocDrawerOpen.set(false)"
    >
      <form (ngSubmit)="allocatePackage()" #alForm="ngForm">
        <div class="form-field mb-1"><label>Package ID *</label><input name="apid" type="number" [(ngModel)]="allocForm.idPackage" required /></div>
        <div class="form-field mb-1"><label>Package Barcode</label><input name="apbc" [(ngModel)]="allocForm.packageBarcode" placeholder="PKG-..." /></div>
        <div class="form-field mb-1">
          <label>Storage Bay *</label>
          <select name="apbay" [(ngModel)]="allocForm.storageBayId" required>
            @for (b of bays(); track b.id) {
              <option [value]="b.id">{{ b.bayCode }} ({{ b.warehouseName }} · avail {{ b.availableCapacity ?? b.capacity }})</option>
            }
          </select>
        </div>
        <div class="form-field mb-1"><label>Occupied Volume *</label><input name="apv" type="number" step="0.01" min="0.01" [(ngModel)]="allocForm.occupiedVolume" required /></div>
        <div class="form-field mb-1"><label>Performed By (Numeric ID)</label><input name="apb" type="number" [(ngModel)]="allocForm.performedBy" /></div>
        <div class="actions-cell mt-1">
          <button type="submit" class="btn btn-primary" [disabled]="alForm.invalid">Allocate</button>
          <button type="button" class="btn" (click)="allocDrawerOpen.set(false)">Cancel</button>
        </div>
      </form>
    </ff-drawer>
  `
})
export class WarehouseWorkspaceComponent implements OnInit {
  readonly ws = inject(WorkspaceService);
  private readonly storageService = inject(StorageService);
  private readonly toast = inject(ToastService);

  readonly warehouseStatuses: WarehouseStatus[] = ['Active', 'Inactive', 'Full'];
  readonly auditActions: AuditAction[] = [
    'WAREHOUSE_CREATED', 'WAREHOUSE_UPDATED', 'WAREHOUSE_DELETED',
    'BAY_CREATED', 'BAY_UPDATED', 'BAY_DELETED',
    'PACKAGE_ALLOCATED', 'PACKAGE_RELEASED'
  ];

  readonly warehouses = signal<WarehouseDTO[]>([]);
  readonly capacities = signal<CapacityCheckDTO[]>([]);
  readonly bays = signal<StorageBayDTO[]>([]);
  readonly allocations = signal<StorageAllocationDTO[]>([]);
  readonly auditLogs = signal<AuditLogDTO[]>([]);
  readonly activeAllocationsOnly = signal(true);

  readonly warehouseDrawerOpen = signal(false);
  readonly editingWarehouseId = signal<number | null>(null);
  readonly bayDrawerOpen = signal(false);
  readonly editingBayId = signal<number | null>(null);
  readonly allocDrawerOpen = signal(false);

  cityFilter = '';
  statusFilter: WarehouseStatus | '' = '';
  bayWarehouseFilter = '';
  auditWarehouseFilter = '';
  auditActionFilter: AuditAction | '' = '';
  releasePkgId = '';

  warehouseForm: WarehouseDTO = { name: '', address: '', city: '', capacity: 1000, status: 'Active', performedBy: 1 };
  bayForm: StorageBayDTO = { bayCode: '', capacity: 100, warehouseId: 1, performedBy: 1 };
  allocForm: AllocatePackageRequest = { idPackage: 1, packageBarcode: '', storageBayId: 1, occupiedVolume: 10, performedBy: 1 };

  ngOnInit(): void {
    this.ws.syncRoleFromSlug('warehouse');
    this.loadAll();
  }

  loadAll(): void {
    this.loadWarehouses();
    this.loadBays();
    this.loadAllocations();
    this.loadAuditLogs();
  }

  activeWarehousesCount(): number {
    return this.warehouses().filter((w) => w.status === 'Active').length;
  }
  availableBaysCount(): number {
    return this.bays().filter((b) => b.status === 'Available').length;
  }
  activeAllocationsCount(): number {
    return this.allocations().filter((a) => a.active).length;
  }

  loadWarehouses(): void {
    const req$ = this.cityFilter.trim()
      ? this.storageService.getWarehousesByCity(this.cityFilter.trim())
      : this.statusFilter
        ? this.storageService.getWarehousesByStatus(this.statusFilter)
        : this.storageService.getWarehouses();
    req$.subscribe({
      next: (list) => {
        this.warehouses.set(list);
        if (list.length && !this.bayForm.warehouseId) this.bayForm.warehouseId = list[0].id!;
      },
      error: (err) => this.toast.error(err, 'Failed to load warehouses')
    });
    this.storageService.checkAllCapacities().subscribe({
      next: (caps) => this.capacities.set(caps),
      error: () => {}
    });
  }

  openNewWarehouse(): void {
    this.editingWarehouseId.set(null);
    this.warehouseForm = { name: '', address: '', city: '', capacity: 1000, status: 'Active', performedBy: 1 };
    this.warehouseDrawerOpen.set(true);
  }

  openEditWarehouse(w: WarehouseDTO): void {
    this.editingWarehouseId.set(w.id!);
    this.warehouseForm = { ...w, performedBy: 1 };
    this.warehouseDrawerOpen.set(true);
  }

  submitWarehouse(): void {
    const id = this.editingWarehouseId();
    const payload: WarehouseDTO = {
      ...this.warehouseForm,
      capacity: Number(this.warehouseForm.capacity),
      performedBy: this.warehouseForm.performedBy ? Number(this.warehouseForm.performedBy) : undefined
    };
    const req$ = id !== null ? this.storageService.updateWarehouse(id, payload) : this.storageService.createWarehouse(payload);
    req$.subscribe({
      next: () => {
        this.toast.success(id !== null ? 'Warehouse updated' : 'Warehouse created');
        this.warehouseDrawerOpen.set(false);
        this.loadAll();
      },
      error: (err) => this.toast.error(err, 'Warehouse save failed')
    });
  }

  deleteWarehouse(w: WarehouseDTO): void {
    if (!confirm(`Delete warehouse "${w.name}"?`)) return;
    this.storageService.deleteWarehouse(w.id!).subscribe({
      next: () => {
        this.toast.success('Warehouse deleted');
        this.loadAll();
      },
      error: (err) => this.toast.error(err, 'Failed to delete warehouse')
    });
  }

  loadBays(): void {
    const wid = this.bayWarehouseFilter ? Number(this.bayWarehouseFilter) : null;
    const req$ = wid ? this.storageService.getBaysByWarehouse(wid) : this.storageService.getBays();
    req$.subscribe({
      next: (list) => {
        this.bays.set(list);
        if (list.length && !this.allocForm.storageBayId) this.allocForm.storageBayId = list[0].id!;
      },
      error: (err) => this.toast.error(err, 'Failed to load bays')
    });
  }

  openNewBay(): void {
    this.editingBayId.set(null);
    this.bayForm = { bayCode: '', capacity: 100, warehouseId: this.warehouses()[0]?.id ?? 1, performedBy: 1 };
    this.bayDrawerOpen.set(true);
  }

  openEditBay(b: StorageBayDTO): void {
    this.editingBayId.set(b.id!);
    this.bayForm = { ...b, performedBy: 1 };
    this.bayDrawerOpen.set(true);
  }

  submitBay(): void {
    const id = this.editingBayId();
    const payload: StorageBayDTO = {
      ...this.bayForm,
      capacity: Number(this.bayForm.capacity),
      warehouseId: Number(this.bayForm.warehouseId),
      performedBy: this.bayForm.performedBy ? Number(this.bayForm.performedBy) : undefined
    };
    const req$ = id !== null ? this.storageService.updateBay(id, payload) : this.storageService.createBay(payload);
    req$.subscribe({
      next: () => {
        this.toast.success(id !== null ? 'Bay updated' : 'Bay created');
        this.bayDrawerOpen.set(false);
        this.loadAll();
      },
      error: (err) => this.toast.error(err, 'Bay save failed')
    });
  }

  changeBayStatus(b: StorageBayDTO, status: BayStatus): void {
    this.storageService.updateBayStatus(b.id!, status, 1).subscribe({
      next: () => {
        this.toast.success(`Bay ${b.bayCode} set to ${status}`);
        this.loadAll();
      },
      error: (err) => this.toast.error(err, 'Failed to change bay status')
    });
  }

  deleteBay(b: StorageBayDTO): void {
    if (!confirm(`Delete bay ${b.bayCode}?`)) return;
    this.storageService.deleteBay(b.id!).subscribe({
      next: () => {
        this.toast.success('Bay deleted');
        this.loadAll();
      },
      error: (err) => this.toast.error(err, 'Failed to delete bay')
    });
  }

  toggleActiveAllocations(val: boolean): void {
    this.activeAllocationsOnly.set(val);
    this.loadAllocations();
  }

  loadAllocations(): void {
    const req$ = this.activeAllocationsOnly()
      ? this.storageService.getActiveAllocations()
      : this.storageService.getAllocations();
    req$.subscribe({
      next: (list) => this.allocations.set(list),
      error: (err) => this.toast.error(err, 'Failed to load allocations')
    });
  }

  allocatePackage(): void {
    this.storageService.allocatePackage({
      idPackage: Number(this.allocForm.idPackage),
      packageBarcode: this.allocForm.packageBarcode?.trim() || undefined,
      storageBayId: Number(this.allocForm.storageBayId),
      occupiedVolume: Number(this.allocForm.occupiedVolume),
      performedBy: this.allocForm.performedBy ? Number(this.allocForm.performedBy) : undefined
    }).subscribe({
      next: () => {
        this.toast.success('Package allocated');
        this.allocDrawerOpen.set(false);
        this.loadAll();
      },
      error: (err) => this.toast.error(err, 'Allocation failed')
    });
  }

  releaseAllocation(id: number): void {
    this.storageService.releaseAllocation(id, 1).subscribe({
      next: () => {
        this.toast.success('Allocation released');
        this.loadAll();
      },
      error: (err) => this.toast.error(err, 'Release failed')
    });
  }

  releaseByPackage(): void {
    if (!this.releasePkgId.trim()) return;
    this.storageService.releaseByPackageId(Number(this.releasePkgId.trim()), 1).subscribe({
      next: () => {
        this.toast.success(`Package #${this.releasePkgId} released`);
        this.releasePkgId = '';
        this.loadAll();
      },
      error: (err) => this.toast.error(err, 'Release failed')
    });
  }

  loadAuditLogs(): void {
    const req$ = this.auditWarehouseFilter
      ? this.storageService.getAuditLogsByWarehouse(Number(this.auditWarehouseFilter))
      : this.auditActionFilter
        ? this.storageService.getAuditLogsByAction(this.auditActionFilter)
        : this.storageService.getAuditLogs();
    req$.subscribe({
      next: (logs) => this.auditLogs.set(logs),
      error: () => {}
    });
  }
}

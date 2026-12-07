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

@Component({
  selector: 'app-storage-page',
  imports: [CommonModule, FormsModule],
  templateUrl: './storage.component.html'
})
export class StorageComponent implements OnInit {
  private readonly storageService = inject(StorageService);
  private readonly toast = inject(ToastService);

  readonly tab = signal<'warehouses' | 'bays' | 'allocations' | 'audit'>('warehouses');

  readonly warehouses = signal<WarehouseDTO[]>([]);
  readonly capacities = signal<CapacityCheckDTO[]>([]);
  readonly bays = signal<StorageBayDTO[]>([]);
  readonly allocations = signal<StorageAllocationDTO[]>([]);
  readonly auditLogs = signal<AuditLogDTO[]>([]);

  readonly warehouseStatuses: WarehouseStatus[] = ['Active', 'Inactive', 'Full'];
  readonly bayStatuses: BayStatus[] = ['Available', 'Occupied', 'Full', 'Unavailable'];
  readonly auditActions: AuditAction[] = [
    'WAREHOUSE_CREATED',
    'WAREHOUSE_UPDATED',
    'WAREHOUSE_DELETED',
    'BAY_CREATED',
    'BAY_UPDATED',
    'BAY_DELETED',
    'PACKAGE_ALLOCATED',
    'PACKAGE_RELEASED'
  ];

  // Filters
  cityFilter = '';
  statusFilter: WarehouseStatus | '' = '';
  bayWarehouseFilter = '';
  readonly activeAllocationsOnly = signal(true);
  auditWarehouseFilter = '';
  auditActionFilter: AuditAction | '' = '';

  // Forms
  editingWarehouseId = signal<number | null>(null);
  warehouseForm: WarehouseDTO = { name: '', address: '', city: '', capacity: 1000, status: 'Active', performedBy: 1 };

  editingBayId = signal<number | null>(null);
  bayForm: StorageBayDTO = { bayCode: '', capacity: 100, warehouseId: 1, performedBy: 1 };

  allocForm: AllocatePackageRequest = {
    idPackage: 1,
    packageBarcode: '',
    storageBayId: 1,
    occupiedVolume: 10,
    performedBy: 1
  };
  releasePkgId = '';

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.loadWarehouses();
    this.loadBays();
    this.loadAllocations();
    this.loadAuditLogs();
  }

  loadWarehouses(): void {
    const req$ = this.cityFilter.trim()
      ? this.storageService.getWarehousesByCity(this.cityFilter.trim())
      : this.statusFilter
        ? this.storageService.getWarehousesByStatus(this.statusFilter)
        : this.storageService.getWarehouses();

    req$.subscribe({
      next: (list) => this.warehouses.set(list),
      error: (err) => this.toast.error(err, 'Failed to load warehouses')
    });
    this.storageService.checkAllCapacities().subscribe({
      next: (caps) => this.capacities.set(caps),
      error: () => {}
    });
  }

  submitWarehouse(): void {
    const id = this.editingWarehouseId();
    const payload: WarehouseDTO = {
      ...this.warehouseForm,
      capacity: Number(this.warehouseForm.capacity),
      performedBy: this.warehouseForm.performedBy ? Number(this.warehouseForm.performedBy) : undefined
    };

    if (id !== null) {
      this.storageService.updateWarehouse(id, payload).subscribe({
        next: () => {
          this.toast.success('Warehouse updated');
          this.cancelWarehouseEdit();
          this.loadWarehouses();
        },
        error: (err) => this.toast.error(err, 'Failed to update warehouse')
      });
    } else {
      this.storageService.createWarehouse(payload).subscribe({
        next: () => {
          this.toast.success('Warehouse created');
          this.warehouseForm = { name: '', address: '', city: '', capacity: 1000, status: 'Active', performedBy: 1 };
          this.loadWarehouses();
        },
        error: (err) => this.toast.error(err, 'Failed to create warehouse')
      });
    }
  }

  editWarehouse(w: WarehouseDTO): void {
    this.editingWarehouseId.set(w.id!);
    this.warehouseForm = { ...w, performedBy: 1 };
  }

  cancelWarehouseEdit(): void {
    this.editingWarehouseId.set(null);
    this.warehouseForm = { name: '', address: '', city: '', capacity: 1000, status: 'Active', performedBy: 1 };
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
      next: (list) => this.bays.set(list),
      error: (err) => this.toast.error(err, 'Failed to load storage bays')
    });
  }

  submitBay(): void {
    const id = this.editingBayId();
    const payload: StorageBayDTO = {
      ...this.bayForm,
      capacity: Number(this.bayForm.capacity),
      warehouseId: Number(this.bayForm.warehouseId),
      performedBy: this.bayForm.performedBy ? Number(this.bayForm.performedBy) : undefined
    };

    if (id !== null) {
      this.storageService.updateBay(id, payload).subscribe({
        next: () => {
          this.toast.success('Storage bay updated');
          this.cancelBayEdit();
          this.loadBays();
          this.loadWarehouses();
        },
        error: (err) => this.toast.error(err, 'Failed to update bay')
      });
    } else {
      this.storageService.createBay(payload).subscribe({
        next: () => {
          this.toast.success('Storage bay created');
          this.bayForm = { bayCode: '', capacity: 100, warehouseId: payload.warehouseId, performedBy: 1 };
          this.loadBays();
          this.loadWarehouses();
        },
        error: (err) => this.toast.error(err, 'Failed to create bay')
      });
    }
  }

  editBay(b: StorageBayDTO): void {
    this.editingBayId.set(b.id!);
    this.bayForm = { ...b, performedBy: 1 };
  }

  cancelBayEdit(): void {
    this.editingBayId.set(null);
    this.bayForm = { bayCode: '', capacity: 100, warehouseId: 1, performedBy: 1 };
  }

  changeBayStatus(b: StorageBayDTO, status: BayStatus): void {
    this.storageService.updateBayStatus(b.id!, status, 1).subscribe({
      next: () => {
        this.toast.success(`Bay ${b.bayCode} set to ${status}`);
        this.loadBays();
      },
      error: (err) => this.toast.error(err, 'Failed to update bay status')
    });
  }

  deleteBay(b: StorageBayDTO): void {
    if (!confirm(`Delete bay ${b.bayCode}?`)) return;
    this.storageService.deleteBay(b.id!).subscribe({
      next: () => {
        this.toast.success('Bay deleted');
        this.loadBays();
        this.loadWarehouses();
      },
      error: (err) => this.toast.error(err, 'Failed to delete bay')
    });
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

  toggleActiveAllocations(val: boolean): void {
    this.activeAllocationsOnly.set(val);
    this.loadAllocations();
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
        this.toast.success('Package allocated to bay');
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
      error: (err) => this.toast.error(err, 'Failed to load audit logs')
    });
  }
}

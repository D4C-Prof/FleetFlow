import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  DriverAssignmentDTO,
  MaintenanceDTO,
  MaintenanceStatus,
  MaintenanceType,
  VehicleDTO,
  VehicleReadinessDTO,
  VehicleStatus
} from '../../core/models/fleetflow.models';
import { DriversService } from '../../core/services/drivers.service';
import { ToastService } from '../../core/services/toast.service';
import { VehiclesService } from '../../core/services/vehicles.service';

@Component({
  selector: 'app-vehicles-page',
  imports: [CommonModule, FormsModule],
  templateUrl: './vehicles.component.html'
})
export class VehiclesComponent implements OnInit {
  private readonly vehiclesService = inject(VehiclesService);
  private readonly driversService = inject(DriversService);
  private readonly toast = inject(ToastService);

  readonly tab = signal<'vehicles' | 'maintenances' | 'assignments'>('vehicles');

  readonly vehicleStatuses: VehicleStatus[] = ['Available', 'inUse', 'OutOfService', 'UnderMaintenancence'];
  readonly maintenanceTypes: MaintenanceType[] = ['PREVENTIVE', 'CURATIVE', 'INSPECTION'];
  readonly maintenanceStatuses: MaintenanceStatus[] = ['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];

  readonly vehicles = signal<VehicleDTO[]>([]);
  readonly maintenances = signal<MaintenanceDTO[]>([]);
  readonly readiness = signal<VehicleReadinessDTO | null>(null);
  readonly driverAssignments = signal<DriverAssignmentDTO[]>([]);

  // Filters
  statusFilter: VehicleStatus | '' = '';
  brandFilter = '';
  regSearch = '';
  maintStatusFilter: MaintenanceStatus | '' = '';
  maintTypeFilter: MaintenanceType | '' = '';

  // Forms
  editingVehicleId = signal<string | null>(null);
  vehicleForm: VehicleDTO = {
    registration: '',
    brand: '',
    model: '',
    year: 2024,
    mileage: 0,
    status: 'Available'
  };

  editingMaintId = signal<string | null>(null);
  maintForm: MaintenanceDTO = {
    vehicleId: '',
    type: 'PREVENTIVE',
    description: '',
    maintenanceDate: new Date().toISOString().slice(0, 16),
    cost: 0,
    status: 'SCHEDULED'
  };

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.loadVehicles();
    this.loadMaintenances();
  }

  loadVehicles(): void {
    this.vehiclesService
      .getVehicles(this.statusFilter || undefined, this.brandFilter || undefined)
      .subscribe({
        next: (list) => this.vehicles.set(list),
        error: (err) => this.toast.error(err, 'Failed to load vehicles')
      });
  }

  lookupByReg(): void {
    const reg = this.regSearch.trim();
    if (!reg) return;
    this.vehiclesService.getVehicleByRegistration(reg).subscribe({
      next: (v) => {
        this.vehicles.set([v]);
        this.toast.success(`Found vehicle ${v.registration}`);
      },
      error: (err) => this.toast.error(err, 'Vehicle not found')
    });
  }

  submitVehicle(): void {
    const id = this.editingVehicleId();
    const payload: VehicleDTO = {
      ...this.vehicleForm,
      year: Number(this.vehicleForm.year),
      mileage: Number(this.vehicleForm.mileage)
    };

    if (id) {
      this.vehiclesService.updateVehicle(id, payload).subscribe({
        next: () => {
          this.toast.success('Vehicle updated');
          this.cancelVehicleEdit();
          this.loadVehicles();
        },
        error: (err) => this.toast.error(err, 'Failed to update vehicle')
      });
    } else {
      this.vehiclesService.createVehicle(payload).subscribe({
        next: () => {
          this.toast.success('Vehicle created');
          this.vehicleForm = { registration: '', brand: '', model: '', year: 2024, mileage: 0, status: 'Available' };
          this.loadVehicles();
        },
        error: (err) => this.toast.error(err, 'Failed to create vehicle')
      });
    }
  }

  editVehicle(v: VehicleDTO): void {
    this.editingVehicleId.set(v.id!);
    this.vehicleForm = { ...v };
  }

  cancelVehicleEdit(): void {
    this.editingVehicleId.set(null);
    this.vehicleForm = { registration: '', brand: '', model: '', year: 2024, mileage: 0, status: 'Available' };
  }

  deleteVehicle(v: VehicleDTO): void {
    if (!confirm(`Delete vehicle ${v.registration}?`)) return;
    this.vehiclesService.deleteVehicle(v.id!).subscribe({
      next: () => {
        this.toast.success('Vehicle deleted');
        this.loadVehicles();
      },
      error: (err) => this.toast.error(err, 'Failed to delete vehicle')
    });
  }

  checkReadiness(v: VehicleDTO): void {
    this.driversService.getVehicleReadinessAsync(v.id!).subscribe({
      next: (r) => this.readiness.set(r),
      error: (err) => this.toast.error(err, 'Failed to check vehicle readiness via Drivers service')
    });
  }

  loadMaintenances(): void {
    this.vehiclesService
      .getMaintenances(this.maintStatusFilter || undefined, this.maintTypeFilter || undefined)
      .subscribe({
        next: (list) => this.maintenances.set(list),
        error: (err) => this.toast.error(err, 'Failed to load maintenances')
      });
  }

  submitMaintenance(): void {
    const id = this.editingMaintId();
    const payload: MaintenanceDTO = {
      ...this.maintForm,
      maintenanceDate: new Date(this.maintForm.maintenanceDate).toISOString(),
      cost: Number(this.maintForm.cost)
    };

    if (id) {
      this.vehiclesService.updateMaintenance(id, payload).subscribe({
        next: () => {
          this.toast.success('Maintenance updated');
          this.cancelMaintEdit();
          this.loadMaintenances();
        },
        error: (err) => this.toast.error(err, 'Failed to update maintenance')
      });
    } else {
      this.vehiclesService.createMaintenance(payload).subscribe({
        next: () => {
          this.toast.success('Maintenance logged');
          this.maintForm = {
            vehicleId: '',
            type: 'PREVENTIVE',
            description: '',
            maintenanceDate: new Date().toISOString().slice(0, 16),
            cost: 0,
            status: 'SCHEDULED'
          };
          this.loadMaintenances();
        },
        error: (err) => this.toast.error(err, 'Failed to log maintenance')
      });
    }
  }

  editMaintenance(m: MaintenanceDTO): void {
    this.editingMaintId.set(m.id!);
    this.maintForm = {
      ...m,
      maintenanceDate: m.maintenanceDate ? String(m.maintenanceDate).slice(0, 16) : new Date().toISOString().slice(0, 16)
    };
  }

  cancelMaintEdit(): void {
    this.editingMaintId.set(null);
    this.maintForm = {
      vehicleId: '',
      type: 'PREVENTIVE',
      description: '',
      maintenanceDate: new Date().toISOString().slice(0, 16),
      cost: 0,
      status: 'SCHEDULED'
    };
  }

  deleteMaintenance(m: MaintenanceDTO): void {
    if (!confirm('Delete this maintenance record?')) return;
    this.vehiclesService.deleteMaintenance(m.id!).subscribe({
      next: () => {
        this.toast.success('Maintenance deleted');
        this.loadMaintenances();
      },
      error: (err) => this.toast.error(err, 'Failed to delete maintenance')
    });
  }

  loadAsyncDriverAssignments(): void {
    this.vehiclesService.getDriverAssignmentsAsync().subscribe({
      next: (list) => this.driverAssignments.set(list),
      error: (err) => this.toast.error(err, 'Failed to fetch driver assignments via Vehicles service')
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

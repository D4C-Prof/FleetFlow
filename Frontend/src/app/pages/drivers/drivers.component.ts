import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AssignmentHistoryDTO,
  AssignmentStatus,
  DriverAssignmentDTO,
  DriverHiccupDTO,
  DriverProfileDTO,
  HiccupType,
  UserDTO,
  VehicleDTO
} from '../../core/models/fleetflow.models';
import { DriversService } from '../../core/services/drivers.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-drivers-page',
  imports: [CommonModule, FormsModule],
  templateUrl: './drivers.component.html'
})
export class DriversComponent implements OnInit {
  private readonly driversService = inject(DriversService);
  private readonly toast = inject(ToastService);

  readonly tab = signal<'assignments' | 'profiles' | 'hiccups' | 'histories'>('assignments');

  readonly assignmentStatuses: AssignmentStatus[] = ['Planned', 'Active', 'Completed', 'Cancelled'];
  readonly hiccupTypes: HiccupType[] = ['OnLeave', 'SickLeave', 'Unavailable'];

  readonly assignments = signal<DriverAssignmentDTO[]>([]);
  readonly driverUsers = signal<UserDTO[]>([]);
  readonly availableVehicles = signal<VehicleDTO[]>([]);
  readonly selectedProfile = signal<DriverProfileDTO | null>(null);
  readonly hiccups = signal<DriverHiccupDTO[]>([]);
  readonly histories = signal<AssignmentHistoryDTO[]>([]);

  statusFilter: AssignmentStatus | '' = '';

  assignForm = {
    driverId: '',
    vehicleId: '',
    startDate: new Date().toISOString().slice(0, 16),
    endDate: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
    status: 'Active' as AssignmentStatus
  };

  editingHiccupId = signal<number | null>(null);
  hiccupForm: DriverHiccupDTO = {
    hiccup: 'OnLeave',
    idDriver: 1,
    startDate: new Date().toISOString().slice(0, 16),
    endDate: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
    reason: ''
  };

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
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
    this.loadHiccups();
    this.loadHistories();
  }

  loadAssignments(): void {
    const req$ = this.statusFilter
      ? this.driversService.getAssignmentsByStatus(this.statusFilter)
      : this.driversService.getAssignments();
    req$.subscribe({
      next: (list) => this.assignments.set(list),
      error: (err) => this.toast.error(err, 'Failed to load assignments')
    });
  }

  assignValidated(): void {
    if (!this.assignForm.driverId || !this.assignForm.vehicleId) return;
    this.driversService
      .assignDriverToVehicle(this.assignForm.driverId, this.assignForm.vehicleId, {
        startDate: this.assignForm.startDate,
        endDate: this.assignForm.endDate,
        status: this.assignForm.status
      })
      .subscribe({
        next: () => {
          this.toast.success('Driver assigned to vehicle');
          this.loadAll();
        },
        error: (err) => this.toast.error(err, 'Assignment validation failed')
      });
  }

  completeAssignment(a: DriverAssignmentDTO): void {
    this.driversService.completeAssignment(a.idDriAss!, 1, 'Completed via console').subscribe({
      next: () => {
        this.toast.success('Assignment completed & vehicle released');
        this.loadAll();
      },
      error: (err) => this.toast.error(err, 'Failed to complete assignment')
    });
  }

  cancelAssignment(a: DriverAssignmentDTO): void {
    this.driversService.cancelAssignment(a.idDriAss!, 1, 'Cancelled via console').subscribe({
      next: () => {
        this.toast.success('Assignment cancelled & vehicle released');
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

  viewProfile(driverId: string): void {
    this.driversService.getDriverProfileAsync(driverId).subscribe({
      next: (p) => this.selectedProfile.set(p),
      error: (err) => this.toast.error(err, 'Failed to fetch driver profile')
    });
  }

  loadHiccups(): void {
    this.driversService.getHiccups().subscribe({
      next: (list) => this.hiccups.set(list),
      error: (err) => this.toast.error(err, 'Failed to load hiccups')
    });
  }

  submitHiccup(): void {
    const id = this.editingHiccupId();
    const payload: DriverHiccupDTO = { ...this.hiccupForm, idDriver: Number(this.hiccupForm.idDriver) };

    if (id !== null) {
      this.driversService.updateHiccup(id, payload).subscribe({
        next: () => {
          this.toast.success('Hiccup updated');
          this.cancelHiccupEdit();
          this.loadHiccups();
        },
        error: (err) => this.toast.error(err, 'Failed to update hiccup')
      });
    } else {
      this.driversService.createHiccup(payload).subscribe({
        next: () => {
          this.toast.success('Hiccup recorded');
          this.hiccupForm = {
            hiccup: 'OnLeave',
            idDriver: 1,
            startDate: new Date().toISOString().slice(0, 16),
            endDate: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
            reason: ''
          };
          this.loadHiccups();
        },
        error: (err) => this.toast.error(err, 'Failed to record hiccup')
      });
    }
  }

  editHiccup(h: DriverHiccupDTO): void {
    this.editingHiccupId.set(h.idDriHic!);
    this.hiccupForm = {
      ...h,
      startDate: String(h.startDate).slice(0, 16),
      endDate: String(h.endDate).slice(0, 16)
    };
  }

  cancelHiccupEdit(): void {
    this.editingHiccupId.set(null);
  }

  deleteHiccup(h: DriverHiccupDTO): void {
    if (!confirm(`Delete hiccup #${h.idDriHic}?`)) return;
    this.driversService.deleteHiccup(h.idDriHic!).subscribe({
      next: () => {
        this.toast.success('Hiccup deleted');
        this.loadHiccups();
      },
      error: (err) => this.toast.error(err, 'Failed to delete hiccup')
    });
  }

  loadHistories(): void {
    this.driversService.getHistories().subscribe({
      next: (list) => this.histories.set(list),
      error: () => {}
    });
  }

  deleteHistory(h: AssignmentHistoryDTO): void {
    this.driversService.deleteHistory(h.idAssHis!).subscribe({
      next: () => {
        this.toast.success('History entry deleted');
        this.loadHistories();
      },
      error: (err) => this.toast.error(err, 'Failed to delete history')
    });
  }
}

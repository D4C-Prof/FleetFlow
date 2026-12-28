import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import {
  CapacityCheckDTO,
  DriverAssignmentDTO,
  MaintenanceDTO,
  OrderStatisticsDTO,
  RouteDTO,
  UserDTO,
  VehicleDTO
} from '../../core/models/fleetflow.models';
import { DeliveriesService } from '../../core/services/deliveries.service';
import { DriversService } from '../../core/services/drivers.service';
import { OrdersService } from '../../core/services/orders.service';
import { StorageService } from '../../core/services/storage.service';
import { UsersService } from '../../core/services/users.service';
import { VehiclesService } from '../../core/services/vehicles.service';

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.component.html'
})
export class DashboardComponent implements OnInit {
  private readonly usersService = inject(UsersService);
  private readonly ordersService = inject(OrdersService);
  private readonly storageService = inject(StorageService);
  private readonly vehiclesService = inject(VehiclesService);
  private readonly driversService = inject(DriversService);
  private readonly deliveriesService = inject(DeliveriesService);

  readonly loading = signal(true);
  readonly users = signal<UserDTO[] | null>(null);
  readonly orderStats = signal<OrderStatisticsDTO | null>(null);
  readonly capacities = signal<CapacityCheckDTO[] | null>(null);
  readonly vehicles = signal<VehicleDTO[] | null>(null);
  readonly maintenances = signal<MaintenanceDTO[] | null>(null);
  readonly assignments = signal<DriverAssignmentDTO[] | null>(null);
  readonly routes = signal<RouteDTO[] | null>(null);

  ngOnInit(): void {
    this.refresh();
  }

  refresh(): void {
    this.loading.set(true);
    forkJoin({
      users: this.usersService.findAll().pipe(catchError(() => of(null))),
      orderStats: this.ordersService.getStatistics().pipe(catchError(() => of(null))),
      capacities: this.storageService.checkAllCapacities().pipe(catchError(() => of(null))),
      vehicles: this.vehiclesService.getVehicles().pipe(catchError(() => of(null))),
      maintenances: this.vehiclesService.getMaintenances().pipe(catchError(() => of(null))),
      assignments: this.driversService.getAssignments().pipe(catchError(() => of(null))),
      routes: this.deliveriesService.getRoutes().pipe(catchError(() => of(null)))
    }).subscribe((res) => {
      this.users.set(res.users);
      this.orderStats.set(res.orderStats);
      this.capacities.set(res.capacities);
      this.vehicles.set(res.vehicles);
      this.maintenances.set(res.maintenances);
      this.assignments.set(res.assignments);
      this.routes.set(res.routes);
      this.loading.set(false);
    });
  }

  activeDriversCount(): number {
    return (this.users() ?? []).filter((u) => u.role === 'DRIVER' && u.active).length;
  }

  availableVehiclesCount(): number {
    return (this.vehicles() ?? []).filter((v) => v.status === 'Available').length;
  }

  activeAssignmentsCount(): number {
    return (this.assignments() ?? []).filter((a) => a.status === 'Active').length;
  }

  activeRoutesCount(): number {
    return (this.routes() ?? []).filter((r) => r.status === 'IN_PROGRESS').length;
  }

  ongoingMaintenancesCount(): number {
    return (this.maintenances() ?? []).filter(
      (m) => m.status === 'SCHEDULED' || m.status === 'IN_PROGRESS'
    ).length;
  }

  orderStatusEntries(): Array<{ status: string; count: number }> {
    const map = this.orderStats()?.ordersByStatus ?? {};
    return Object.entries(map).map(([status, count]) => ({ status, count }));
  }
}

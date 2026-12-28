import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AddDeliveryRequest,
  DeliveryDTO,
  DeliveryStatus,
  DriverDeliveryDashboardDTO,
  IncidentDTO,
  IncidentType,
  RouteDTO,
  RouteProgressDTO,
  ShipmentOrderDTO,
  UserDTO,
  VehicleDTO
} from '../../core/models/fleetflow.models';
import { DeliveriesService } from '../../core/services/deliveries.service';
import { DriversService } from '../../core/services/drivers.service';
import { OrdersService } from '../../core/services/orders.service';
import { ToastService } from '../../core/services/toast.service';
import { UsersService } from '../../core/services/users.service';
import { VehiclesService } from '../../core/services/vehicles.service';

@Component({
  selector: 'app-deliveries-page',
  imports: [CommonModule, FormsModule],
  templateUrl: './deliveries.component.html'
})
export class DeliveriesComponent implements OnInit {
  private readonly deliveriesService = inject(DeliveriesService);
  private readonly driversService = inject(DriversService);
  private readonly usersService = inject(UsersService);
  private readonly vehiclesService = inject(VehiclesService);
  private readonly ordersService = inject(OrdersService);
  private readonly toast = inject(ToastService);

  readonly tab = signal<'planner' | 'driver'>('planner');

  readonly routes = signal<RouteDTO[]>([]);
  readonly selectedRoute = signal<RouteDTO | null>(null);
  readonly routeProgress = signal<RouteProgressDTO | null>(null);
  readonly drivers = signal<UserDTO[]>([]);
  readonly vehicles = signal<VehicleDTO[]>([]);
  readonly orders = signal<ShipmentOrderDTO[]>([]);

  // Driver Execution Tab
  selectedDriverId = '';
  readonly driverDashboard = signal<DriverDeliveryDashboardDTO | null>(null);
  readonly selectedDeliveryIncidents = signal<{ deliveryId: string; list: IncidentDTO[] } | null>(null);

  readonly incidentTypes: IncidentType[] = [
    'DELAY',
    'CUSTOMER_ABSENT',
    'ADDRESS_NOT_FOUND',
    'VEHICLE_ISSUE',
    'OTHER'
  ];

  routeForm: RouteDTO = {
    origin: { street: 'Av. Habib Bourguiba', city: 'Tunis', postalCode: '1000', latitude: 36.8065, longitude: 10.1815 },
    scheduledDate: new Date(Date.now() + 3600000).toISOString().slice(0, 16)
  };
  editingRouteId = signal<string | null>(null);

  addDeliveryForm: AddDeliveryRequest = {
    orderId: 1,
    deliveryAddress: { street: 'Rue de la République', city: 'Sfax', postalCode: '3000', latitude: 34.7406, longitude: 10.7603 }
  };

  assignForm = { driverId: '', vehicleId: '' };

  incidentForm = { deliveryId: '', type: 'DELAY' as IncidentType, description: '' };

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.loadRoutes();
    this.usersService.findAll('DRIVER').subscribe({
      next: (list) => {
        this.drivers.set(list);
        if (!this.assignForm.driverId && list.length) this.assignForm.driverId = list[0].id;
        if (!this.selectedDriverId && list.length) this.selectedDriverId = list[0].id;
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
    this.ordersService.getAll().subscribe({
      next: (list) => {
        this.orders.set(list);
        if (list.length) this.addDeliveryForm.orderId = list[0].id;
      },
      error: () => {}
    });
  }

  loadRoutes(): void {
    this.deliveriesService.getRoutes().subscribe({
      next: (list) => {
        this.routes.set(list);
        const cur = this.selectedRoute();
        if (cur?.id) {
          const refreshed = list.find((r) => r.id === cur.id) ?? null;
          this.selectedRoute.set(refreshed);
          if (refreshed?.id) this.refreshProgress(refreshed.id);
        }
      },
      error: (err) => this.toast.error(err, 'Failed to load routes')
    });
  }

  selectRoute(r: RouteDTO): void {
    this.selectedRoute.set(r);
    if (r.id) this.refreshProgress(r.id);
  }

  refreshProgress(routeId: string): void {
    this.deliveriesService.getRouteProgress(routeId).subscribe({
      next: (p) => this.routeProgress.set(p),
      error: () => this.routeProgress.set(null)
    });
  }

  submitRoute(): void {
    const id = this.editingRouteId();
    const payload: RouteDTO = {
      origin: {
        ...this.routeForm.origin,
        latitude: Number(this.routeForm.origin.latitude),
        longitude: Number(this.routeForm.origin.longitude)
      },
      scheduledDate: this.routeForm.scheduledDate
    };

    if (id) {
      this.deliveriesService.updateRoute(id, payload).subscribe({
        next: () => {
          this.toast.success('Route updated');
          this.editingRouteId.set(null);
          this.loadRoutes();
        },
        error: (err) => this.toast.error(err, 'Failed to update route')
      });
    } else {
      this.deliveriesService.createRoute(payload).subscribe({
        next: (created) => {
          this.toast.success('Route created');
          this.selectedRoute.set(created);
          this.loadRoutes();
        },
        error: (err) => this.toast.error(err, 'Failed to create route')
      });
    }
  }

  editRoute(r: RouteDTO): void {
    this.editingRouteId.set(r.id!);
    this.routeForm = {
      origin: { ...r.origin },
      scheduledDate: String(r.scheduledDate).slice(0, 16)
    };
  }

  deleteRoute(r: RouteDTO): void {
    if (!confirm('Delete this PLANNED route?')) return;
    this.deliveriesService.deleteRoute(r.id!).subscribe({
      next: () => {
        this.toast.success('Route deleted');
        if (this.selectedRoute()?.id === r.id) this.selectedRoute.set(null);
        this.loadRoutes();
      },
      error: (err) => this.toast.error(err, 'Failed to delete route')
    });
  }

  addDeliveryToRoute(): void {
    const route = this.selectedRoute();
    if (!route?.id) return;
    this.deliveriesService.addDelivery(route.id, {
      orderId: Number(this.addDeliveryForm.orderId),
      deliveryAddress: {
        ...this.addDeliveryForm.deliveryAddress,
        latitude: Number(this.addDeliveryForm.deliveryAddress.latitude),
        longitude: Number(this.addDeliveryForm.deliveryAddress.longitude)
      }
    }).subscribe({
      next: () => {
        this.toast.success('Delivery added to route');
        this.loadRoutes();
      },
      error: (err) => this.toast.error(err, 'Failed to add delivery')
    });
  }

  removeDelivery(deliveryId: string): void {
    const route = this.selectedRoute();
    if (!route?.id) return;
    this.deliveriesService.removeDelivery(route.id, deliveryId).subscribe({
      next: () => {
        this.toast.success('Delivery removed');
        this.loadRoutes();
      },
      error: (err) => this.toast.error(err, 'Failed to remove delivery')
    });
  }

  optimizeSelected(): void {
    const route = this.selectedRoute();
    if (!route?.id) return;
    this.deliveriesService.optimizeRoute(route.id).subscribe({
      next: (updated) => {
        this.toast.success('Route stops optimized (nearest-neighbor)');
        this.selectedRoute.set(updated);
        this.loadRoutes();
      },
      error: (err) => this.toast.error(err, 'Failed to optimize route')
    });
  }

  assignSelected(): void {
    const route = this.selectedRoute();
    if (!route?.id || !this.assignForm.driverId || !this.assignForm.vehicleId) return;
    this.deliveriesService.assignRoute(route.id, this.assignForm).subscribe({
      next: (updated) => {
        this.toast.success('Driver & vehicle assigned to route');
        this.selectedRoute.set(updated);
        this.loadRoutes();
      },
      error: (err) => this.toast.error(err, 'Route assignment failed')
    });
  }

  startSelected(): void {
    const route = this.selectedRoute();
    if (!route?.id) return;
    this.deliveriesService.startRoute(route.id).subscribe({
      next: (updated) => {
        this.toast.success('Route started');
        this.selectedRoute.set(updated);
        this.loadRoutes();
      },
      error: (err) => this.toast.error(err, 'Cannot start route')
    });
  }

  cancelSelected(): void {
    const route = this.selectedRoute();
    if (!route?.id) return;
    this.deliveriesService.cancelRoute(route.id).subscribe({
      next: (updated) => {
        this.toast.success('Route cancelled');
        this.selectedRoute.set(updated);
        this.loadRoutes();
      },
      error: (err) => this.toast.error(err, 'Cannot cancel route')
    });
  }

  // Driver Execution Tab
  loadDriverDashboard(): void {
    if (!this.selectedDriverId) return;
    this.driversService.getDriverDashboardAsync(this.selectedDriverId).subscribe({
      next: (dash) => this.driverDashboard.set(dash),
      error: (err) => this.toast.error(err, 'Failed to load driver dashboard')
    });
  }

  advanceDelivery(d: DeliveryDTO, nextStatus: DeliveryStatus): void {
    if (!this.selectedDriverId) return;
    this.deliveriesService.updateDeliveryStatus(d.id, this.selectedDriverId, nextStatus).subscribe({
      next: () => {
        this.toast.success(`Delivery moved to ${nextStatus}`);
        this.loadDriverDashboard();
        this.loadRoutes();
      },
      error: (err) => this.toast.error(err, 'Status update failed')
    });
  }

  openIncidentBox(deliveryId: string): void {
    this.incidentForm = { deliveryId, type: 'DELAY', description: '' };
    this.deliveriesService.getDeliveryIncidents(deliveryId).subscribe({
      next: (list) => this.selectedDeliveryIncidents.set({ deliveryId, list }),
      error: () => {}
    });
  }

  submitIncident(): void {
    if (!this.selectedDriverId || !this.incidentForm.deliveryId) return;
    this.deliveriesService
      .reportIncident(
        this.incidentForm.deliveryId,
        this.selectedDriverId,
        this.incidentForm.type,
        this.incidentForm.description
      )
      .subscribe({
        next: () => {
          this.toast.success('Incident reported');
          this.openIncidentBox(this.incidentForm.deliveryId);
          this.loadDriverDashboard();
        },
        error: (err) => this.toast.error(err, 'Failed to report incident')
      });
  }
}

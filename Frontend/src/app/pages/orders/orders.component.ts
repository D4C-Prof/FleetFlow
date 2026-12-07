import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  OrderRequest,
  OrderStatisticsDTO,
  OrderTrackingDTO,
  PackageDTO,
  PackageRequest,
  ShipmentOrderDTO
} from '../../core/models/fleetflow.models';
import { OrdersService } from '../../core/services/orders.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-orders-page',
  imports: [CommonModule, FormsModule],
  templateUrl: './orders.component.html'
})
export class OrdersComponent implements OnInit {
  private readonly ordersService = inject(OrdersService);
  private readonly toast = inject(ToastService);

  readonly orders = signal<ShipmentOrderDTO[]>([]);
  readonly stats = signal<OrderStatisticsDTO | null>(null);
  readonly tracking = signal<OrderTrackingDTO | null>(null);
  readonly foundPackage = signal<PackageDTO | null>(null);
  readonly loading = signal(false);

  customerIdFilter = '';
  barcodeSearch = '';

  editingOrderId = signal<number | null>(null);
  orderForm: { customerId: number; origin: string; destination: string } = {
    customerId: 1,
    origin: '',
    destination: ''
  };
  newPackages: PackageRequest[] = [{ weight: 2.5, length: 30, width: 20, height: 15 }];

  selectedOrderForPkg = signal<number | null>(null);
  extraPackage: PackageRequest = { weight: 1, length: 20, width: 15, height: 10 };

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.loading.set(true);
    const cid = this.customerIdFilter.trim() ? Number(this.customerIdFilter.trim()) : undefined;
    this.ordersService.getAll(cid).subscribe({
      next: (list) => {
        this.orders.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.error(err, 'Failed to load orders');
      }
    });
    this.ordersService.getStatistics().subscribe({
      next: (s) => this.stats.set(s),
      error: () => {}
    });
  }

  addPackageRow(): void {
    this.newPackages.push({ weight: 1, length: 20, width: 15, height: 10 });
  }

  removePackageRow(index: number): void {
    if (this.newPackages.length > 1) {
      this.newPackages.splice(index, 1);
    }
  }

  submitOrder(): void {
    const id = this.editingOrderId();
    const payload: OrderRequest = {
      customerId: Number(this.orderForm.customerId),
      origin: this.orderForm.origin.trim(),
      destination: this.orderForm.destination.trim(),
      packages: this.newPackages.map((p) => ({
        weight: Number(p.weight),
        length: Number(p.length),
        width: Number(p.width),
        height: Number(p.height)
      }))
    };

    if (id !== null) {
      this.ordersService.update(id, payload).subscribe({
        next: () => {
          this.toast.success(`Order #${id} updated`);
          this.cancelEdit();
          this.loadAll();
        },
        error: (err) => this.toast.error(err, 'Failed to update order')
      });
    } else {
      this.ordersService.create(payload).subscribe({
        next: (created) => {
          this.toast.success(`Order #${created.id} created`);
          this.orderForm = { customerId: 1, origin: '', destination: '' };
          this.newPackages = [{ weight: 2.5, length: 30, width: 20, height: 15 }];
          this.loadAll();
        },
        error: (err) => this.toast.error(err, 'Failed to create order')
      });
    }
  }

  startEdit(order: ShipmentOrderDTO): void {
    this.editingOrderId.set(order.id);
    this.orderForm = {
      customerId: order.customerId,
      origin: order.origin,
      destination: order.destination
    };
  }

  cancelEdit(): void {
    this.editingOrderId.set(null);
    this.orderForm = { customerId: 1, origin: '', destination: '' };
  }

  cancelOrder(order: ShipmentOrderDTO): void {
    if (!confirm(`Cancel order #${order.id}?`)) return;
    this.ordersService.cancel(order.id).subscribe({
      next: () => {
        this.toast.success(`Order #${order.id} cancelled`);
        this.loadAll();
      },
      error: (err) => this.toast.error(err, 'Failed to cancel order')
    });
  }

  openAddPackage(orderId: number): void {
    this.selectedOrderForPkg.set(orderId);
    this.extraPackage = { weight: 1, length: 20, width: 15, height: 10 };
  }

  submitExtraPackage(): void {
    const orderId = this.selectedOrderForPkg();
    if (!orderId) return;
    this.ordersService.addPackage(orderId, this.extraPackage).subscribe({
      next: (pkg) => {
        this.toast.success(`Package ${pkg.barcode} added to Order #${orderId}`);
        this.selectedOrderForPkg.set(null);
        this.loadAll();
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
    const code = this.barcodeSearch.trim();
    if (!code) return;
    this.ordersService.getPackageByBarcode(code).subscribe({
      next: (pkg) => this.foundPackage.set(pkg),
      error: (err) => {
        this.foundPackage.set(null);
        this.toast.error(err, 'Package not found');
      }
    });
  }

  statusBadge(status: string): string {
    switch (status) {
      case 'DELIVERED':
        return 'badge-success';
      case 'CANCELLED':
        return 'badge-danger';
      case 'IN_TRANSIT':
        return 'badge-info';
      case 'CONFIRMED':
        return 'badge-purple';
      default:
        return 'badge-warning';
    }
  }
}

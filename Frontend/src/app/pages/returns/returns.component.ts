import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import {
  CreateReturnRequest,
  InspectReturnRequest,
  ItemCondition,
  RefundStatus,
  ReturnDisposition,
  ReturnEventLog,
  ReturnItemRequest,
  ReturnReason,
  ReturnRequestDTO,
  ReturnStatisticsDTO,
  ReturnStatus,
  ReturnType,
  SchedulePickupRequest,
  UserDTO
} from '../../core/models/fleetflow.models';
import { ReturnsService } from '../../core/services/returns.service';
import { ToastService } from '../../core/services/toast.service';
import { UsersService } from '../../core/services/users.service';
import { DrawerComponent } from '../../shared/components/drawer.component';
import { IconComponent } from '../../shared/components/icon.component';
import { ChainStage, ManifestChainComponent } from '../../shared/components/manifest-chain.component';

const RETURN_STATUSES: ReturnStatus[] = [
  'REQUESTED',
  'APPROVED',
  'REJECTED',
  'PICKUP_SCHEDULED',
  'IN_TRANSIT_BACK',
  'RECEIVED_AT_WAREHOUSE',
  'INSPECTED',
  'RESTOCKED',
  'REFUNDED',
  'CLOSED',
  'CANCELLED'
];

const RETURN_TYPES: ReturnType[] = ['CLIENT_RETURN', 'UNSOLD_RETURN', 'FAILED_DELIVERY_RETURN'];

const RETURN_REASONS: ReturnReason[] = [
  'DEFECTIVE',
  'DAMAGED_IN_TRANSIT',
  'WRONG_ITEM',
  'UNSOLD',
  'CUSTOMER_ABSENT_OR_REFUSED',
  'EXPIRED',
  'OTHER'
];

const ITEM_CONDITIONS: ItemCondition[] = ['INTACT', 'OPENED', 'DAMAGED', 'DEFECTIVE', 'UNSELLABLE'];

const DISPOSITIONS: ReturnDisposition[] = ['PENDING', 'RESTOCK', 'REPAIR', 'QUARANTINE', 'DISPOSE', 'SUPPLIER_RETURN'];

const REFUND_STATUSES: RefundStatus[] = ['NOT_APPLICABLE', 'PENDING', 'APPROVED', 'REFUNDED', 'REJECTED'];

const NEXT_STATUS: Record<ReturnStatus, ReturnStatus[]> = {
  REQUESTED: ['APPROVED', 'REJECTED', 'CANCELLED'],
  APPROVED: ['PICKUP_SCHEDULED', 'RECEIVED_AT_WAREHOUSE', 'CANCELLED'],
  PICKUP_SCHEDULED: ['IN_TRANSIT_BACK', 'RECEIVED_AT_WAREHOUSE', 'CANCELLED'],
  IN_TRANSIT_BACK: ['RECEIVED_AT_WAREHOUSE'],
  RECEIVED_AT_WAREHOUSE: ['INSPECTED'],
  INSPECTED: ['RESTOCKED', 'REFUNDED', 'CLOSED'],
  RESTOCKED: ['REFUNDED', 'CLOSED'],
  REFUNDED: ['CLOSED'],
  REJECTED: [],
  CANCELLED: [],
  CLOSED: []
};

interface ReturnItemForm {
  productSku: string;
  productName: string;
  quantity: number | null;
  unitPrice: number | null;
  occupiedVolume: number | null;
  itemCondition: ItemCondition;
  problemDetails: string;
}

interface ReturnForm {
  orderId: number | null;
  packageId: number | null;
  packageBarcode: string;
  customerId: string;
  deliveryId: string;
  targetWarehouseId: number | null;
  targetStorageBayId: number | null;
  returnType: ReturnType;
  reason: ReturnReason;
  description: string;
  items: ReturnItemForm[];
}

interface PickupForm {
  driverId: string;
  targetWarehouseId: number | null;
  targetStorageBayId: number | null;
}

interface InspectForm {
  inspectedBy: string;
  disposition: ReturnDisposition;
  refundStatus: RefundStatus;
  refundAmount: number | null;
  targetStorageBayId: number | null;
  inspectionNotes: string;
}

@Component({
  selector: 'app-returns-page',
  imports: [CommonModule, FormsModule, DrawerComponent, IconComponent, ManifestChainComponent],
  templateUrl: './returns.component.html'
})
export class ReturnsComponent implements OnInit {
  private readonly returnsService = inject(ReturnsService);
  private readonly usersService = inject(UsersService);
  private readonly toast = inject(ToastService);

  readonly returnStatuses = RETURN_STATUSES;
  readonly returnTypes = RETURN_TYPES;
  readonly returnReasons = RETURN_REASONS;
  readonly itemConditions = ITEM_CONDITIONS;
  readonly dispositions = DISPOSITIONS;
  readonly refundStatuses = REFUND_STATUSES;

  readonly tab = signal<'returns' | 'statistics' | 'events'>('returns');
  readonly returns = signal<ReturnRequestDTO[]>([]);
  readonly stats = signal<ReturnStatisticsDTO | null>(null);
  readonly events = signal<ReturnEventLog[]>([]);
  readonly drivers = signal<UserDTO[]>([]);
  readonly loading = signal(false);

  readonly detail = signal<ReturnRequestDTO | null>(null);
  readonly detailEvents = signal<ReturnEventLog[]>([]);
  readonly newReturnOpen = signal(false);
  readonly submitting = signal(false);
  readonly acting = signal(false);
  readonly formError = signal<string | null>(null);
  readonly actionError = signal<string | null>(null);

  readonly searchText = signal('');
  readonly filteredReturns = computed(() => {
    const query = this.searchText().trim().toLowerCase();
    const list = this.returns();
    if (!query) {
      return list;
    }
    return list.filter((r) => {
      const haystack = [
        r.rmaNumber,
        r.customerId,
        r.orderId !== null ? String(r.orderId) : '',
        r.packageBarcode,
        r.packageId !== null ? String(r.packageId) : '',
        r.description,
        ...r.items.map((item) => `${item.productSku} ${item.productName}`)
      ]
        .filter((part): part is string => !!part)
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  });

  statusFilter: ReturnStatus | '' = '';
  returnTypeFilter: ReturnType | '' = '';
  customerIdFilter = '';
  orderIdFilter = '';
  rmaLookup = '';

  returnForm: ReturnForm = this.emptyReturnForm();
  rejectNotes = '';
  pickupForm: PickupForm = { driverId: '', targetWarehouseId: null, targetStorageBayId: null };
  inspectionForm: InspectForm = {
    inspectedBy: '',
    disposition: 'RESTOCK',
    refundStatus: 'PENDING',
    refundAmount: null,
    targetStorageBayId: null,
    inspectionNotes: ''
  };
  manualNextStatus: ReturnStatus | '' = '';

  ngOnInit(): void {
    this.loadAll();
    this.usersService.findAll('DRIVER').subscribe({
      next: (list) => this.drivers.set(list),
      error: () => {}
    });
  }

  loadAll(): void {
    this.loadReturns();
    this.loadStats();
    this.loadEvents();
  }

  loadReturns(): void {
    this.loading.set(true);
    const orderId = this.orderIdFilter.trim() ? Number(this.orderIdFilter.trim()) : undefined;
    this.returnsService
      .getAll({
        status: this.statusFilter || undefined,
        returnType: this.returnTypeFilter || undefined,
        customerId: this.customerIdFilter.trim() || undefined,
        orderId: orderId !== undefined && Number.isFinite(orderId) ? orderId : undefined
      })
      .subscribe({
        next: (list) => {
          this.returns.set(list);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.toast.show('error', this.extractError(err, 'Failed to load return requests'));
        }
      });
  }

  clearFilters(): void {
    this.statusFilter = '';
    this.returnTypeFilter = '';
    this.customerIdFilter = '';
    this.orderIdFilter = '';
    this.searchText.set('');
    this.loadReturns();
  }

  loadStats(): void {
    this.returnsService.getStatistics().subscribe({
      next: (s) => this.stats.set(s),
      error: () => {}
    });
  }

  loadEvents(): void {
    this.returnsService.getEvents().subscribe({
      next: (list) => this.events.set(list),
      error: () => {}
    });
  }

  selectTab(tab: 'returns' | 'statistics' | 'events'): void {
    this.tab.set(tab);
    if (tab === 'events') {
      this.loadEvents();
    }
    if (tab === 'statistics') {
      this.loadStats();
    }
  }

  lookupRma(): void {
    const rma = this.rmaLookup.trim();
    if (!rma) {
      return;
    }
    this.returnsService.getByRma(rma).subscribe({
      next: (found) => {
        this.rmaLookup = '';
        this.openDetails(found);
      },
      error: (err) => this.toast.show('error', this.extractError(err, 'RMA not found'))
    });
  }

  openNewReturn(): void {
    this.returnForm = this.emptyReturnForm();
    this.formError.set(null);
    this.newReturnOpen.set(true);
  }

  addReturnItem(): void {
    this.returnForm.items.push({
      productSku: '',
      productName: '',
      quantity: 1,
      unitPrice: 0,
      occupiedVolume: 1,
      itemCondition: 'INTACT',
      problemDetails: ''
    });
  }

  removeReturnItem(index: number): void {
    if (this.returnForm.items.length > 1) {
      this.returnForm.items.splice(index, 1);
    }
  }

  submitReturn(): void {
    if (this.submitting()) {
      return;
    }
    const validationError = this.validateReturnForm();
    if (validationError) {
      this.formError.set(validationError);
      return;
    }
    this.submitting.set(true);
    this.formError.set(null);
    this.returnsService.create(this.buildCreatePayload()).subscribe({
      next: (created) => {
        this.submitting.set(false);
        this.newReturnOpen.set(false);
        this.toast.success(`Return ${created.rmaNumber} created`);
        this.loadAll();
      },
      error: (err) => {
        this.submitting.set(false);
        this.formError.set(this.extractError(err, 'Failed to create return'));
        this.toast.show('error', this.formError() ?? 'Failed to create return');
      }
    });
  }

  openDetails(r: ReturnRequestDTO): void {
    this.detail.set(r);
    this.actionError.set(null);
    this.rejectNotes = '';
    this.manualNextStatus = '';
    this.pickupForm = {
      driverId: r.assignedDriverId ?? '',
      targetWarehouseId: r.targetWarehouseId,
      targetStorageBayId: r.targetStorageBayId
    };
    this.inspectionForm = {
      inspectedBy: '',
      disposition: 'RESTOCK',
      refundStatus: r.refundStatus === 'PENDING' ? 'APPROVED' : r.refundStatus,
      refundAmount: r.refundAmount,
      targetStorageBayId: r.targetStorageBayId,
      inspectionNotes: ''
    };
    this.detailEvents.set([]);
    this.loadDetailEvents(r.id);
  }

  closeDetail(): void {
    this.detail.set(null);
    this.actionError.set(null);
  }

  approveSelected(r: ReturnRequestDTO): void {
    if (!confirm(`Approve return ${r.rmaNumber}?`)) {
      return;
    }
    this.runAction(this.returnsService.approve(r.id), `Return ${r.rmaNumber} approved`);
  }

  rejectSelected(r: ReturnRequestDTO): void {
    this.runAction(this.returnsService.reject(r.id, this.rejectNotes), `Return ${r.rmaNumber} rejected`);
  }

  schedulePickupSelected(r: ReturnRequestDTO): void {
    if (!this.pickupForm.driverId.trim()) {
      this.actionError.set('Driver ID is required to schedule a pickup.');
      return;
    }
    const req: SchedulePickupRequest = {
      driverId: this.pickupForm.driverId.trim(),
      targetWarehouseId: this.pickupForm.targetWarehouseId ?? undefined,
      targetStorageBayId: this.pickupForm.targetStorageBayId ?? undefined
    };
    this.runAction(this.returnsService.schedulePickup(r.id, req), `Pickup scheduled for ${r.rmaNumber}`);
  }

  receiveSelected(r: ReturnRequestDTO): void {
    if (!confirm(`Mark return ${r.rmaNumber} as received at warehouse?`)) {
      return;
    }
    this.runAction(this.returnsService.receive(r.id), `Return ${r.rmaNumber} received at warehouse`);
  }

  markInTransit(r: ReturnRequestDTO): void {
    this.runAction(this.returnsService.updateStatus(r.id, 'IN_TRANSIT_BACK'), `Return ${r.rmaNumber} is in transit back`);
  }

  inspectSelected(r: ReturnRequestDTO): void {
    const form = this.inspectionForm;
    if (!form.inspectedBy.trim()) {
      this.actionError.set('Inspected by is required.');
      return;
    }
    if (form.refundAmount !== null && form.refundAmount !== undefined && form.refundAmount < 0) {
      this.actionError.set('Refund amount must be >= 0.');
      return;
    }
    const req: InspectReturnRequest = {
      inspectedBy: form.inspectedBy.trim(),
      disposition: form.disposition,
      refundStatus: form.refundStatus,
      refundAmount: form.refundAmount ?? undefined,
      targetStorageBayId: form.targetStorageBayId ?? undefined,
      inspectionNotes: form.inspectionNotes.trim() || undefined
    };
    this.runAction(this.returnsService.inspect(r.id, req), `Inspection saved for ${r.rmaNumber}`);
  }

  refundSelected(r: ReturnRequestDTO): void {
    if (!confirm(`Mark return ${r.rmaNumber} as refunded?`)) {
      return;
    }
    this.runAction(this.returnsService.refund(r.id), `Return ${r.rmaNumber} refunded`);
  }

  cancelSelected(r: ReturnRequestDTO): void {
    if (!confirm(`Cancel return ${r.rmaNumber}?`)) {
      return;
    }
    this.runAction(this.returnsService.cancel(r.id), `Return ${r.rmaNumber} cancelled`);
  }

  applyManualStatus(r: ReturnRequestDTO): void {
    if (!this.manualNextStatus) {
      this.actionError.set('Choose a target status first.');
      return;
    }
    const next = this.manualNextStatus;
    this.manualNextStatus = '';
    this.runAction(this.returnsService.updateStatus(r.id, next), `Return ${r.rmaNumber} set to ${next}`);
  }

  nextStatuses(status: ReturnStatus): ReturnStatus[] {
    return NEXT_STATUS[status] ?? [];
  }

  canCancel(status: ReturnStatus): boolean {
    return NEXT_STATUS[status].includes('CANCELLED');
  }

  canRefund(r: ReturnRequestDTO): boolean {
    return r.refundStatus !== 'NOT_APPLICABLE' && (r.status === 'INSPECTED' || r.status === 'RESTOCKED');
  }

  statusCount(status: ReturnStatus): number {
    return this.stats()?.byStatus?.[status] ?? 0;
  }

  statEntries(map: Record<string, number> | undefined): { key: string; count: number }[] {
    return map ? Object.entries(map).map(([key, count]) => ({ key, count })) : [];
  }

  itemCount(r: ReturnRequestDTO): number {
    return r.items.reduce((sum, item) => sum + (item.quantity ?? 0), 0);
  }

  totalValue(r: ReturnRequestDTO): number {
    return r.items.reduce((sum, item) => sum + (item.unitPrice ?? 0) * (item.quantity ?? 0), 0);
  }

  totalVolume(r: ReturnRequestDTO): number {
    return r.items.reduce((sum, item) => sum + (item.occupiedVolume ?? 1), 0);
  }

  statusBadge(status: string): string {
    switch (status) {
      case 'RESTOCKED':
      case 'REFUNDED':
        return 'badge-success';
      case 'REQUESTED':
        return 'badge-warning';
      case 'APPROVED':
      case 'PICKUP_SCHEDULED':
      case 'IN_TRANSIT_BACK':
        return 'badge-info';
      case 'RECEIVED_AT_WAREHOUSE':
      case 'INSPECTED':
        return 'badge-teal';
      case 'REJECTED':
      case 'CANCELLED':
        return 'badge-danger';
      default:
        return 'badge';
    }
  }

  dispositionBadge(disposition: string): string {
    switch (disposition) {
      case 'RESTOCK':
        return 'badge-success';
      case 'REPAIR':
      case 'SUPPLIER_RETURN':
        return 'badge-info';
      case 'QUARANTINE':
        return 'badge-warning';
      case 'DISPOSE':
        return 'badge-danger';
      default:
        return 'badge';
    }
  }

  refundBadge(status: string): string {
    switch (status) {
      case 'REFUNDED':
        return 'badge-success';
      case 'APPROVED':
        return 'badge-info';
      case 'PENDING':
        return 'badge-warning';
      case 'REJECTED':
        return 'badge-danger';
      default:
        return 'badge';
    }
  }

  conditionBadge(condition: string): string {
    switch (condition) {
      case 'INTACT':
        return 'badge-success';
      case 'OPENED':
        return 'badge-info';
      case 'DAMAGED':
        return 'badge-warning';
      case 'DEFECTIVE':
      case 'UNSELLABLE':
        return 'badge-danger';
      default:
        return 'badge';
    }
  }

  returnChain(r: ReturnRequestDTO): ChainStage[] {
    const ranks: Record<ReturnStatus, number> = {
      REQUESTED: 0,
      APPROVED: 1,
      PICKUP_SCHEDULED: 2,
      IN_TRANSIT_BACK: 2,
      RECEIVED_AT_WAREHOUSE: 3,
      INSPECTED: 4,
      RESTOCKED: 5,
      REFUNDED: 5,
      CLOSED: 6,
      REJECTED: -1,
      CANCELLED: -1
    };
    const rank = ranks[r.status];
    const failed = rank < 0;
    const stateFor = (index: number): ChainStage['state'] => {
      if (failed) {
        if (index === 0) return 'done';
        if (index === 1) return 'blocked';
        return 'pending';
      }
      if (index < rank) return 'done';
      if (index === rank) return 'active';
      return 'pending';
    };
    return [
      { label: 'Requested', detail: this.fmtDate(r.requestedAt), state: stateFor(0) },
      {
        label: 'Approved',
        detail: failed ? (r.status === 'REJECTED' ? 'Rejected' : 'Cancelled') : rank >= 1 ? 'Approved' : 'Awaiting review',
        state: stateFor(1)
      },
      {
        label: 'Reverse Pickup',
        detail: r.assignedDriverId
          ? `Driver ${this.shortId(r.assignedDriverId)}`
          : r.status === 'IN_TRANSIT_BACK'
            ? 'In transit back'
            : 'Not scheduled',
        state: stateFor(2)
      },
      { label: 'At Warehouse', detail: r.receivedAt ? this.fmtDate(r.receivedAt) : 'Not received', state: stateFor(3) },
      {
        label: 'Inspected',
        detail: r.inspectedBy ? `${r.inspectedBy} · ${r.disposition}` : 'Not inspected',
        state: stateFor(4)
      },
      { label: 'Settled', detail: this.settlementDetail(r), state: stateFor(5) }
    ];
  }

  private settlementDetail(r: ReturnRequestDTO): string {
    switch (r.status) {
      case 'RESTOCKED':
        return 'Restocked to bay';
      case 'REFUNDED':
        return r.refundAmount !== null ? `Refunded ${r.refundAmount.toFixed(2)}` : 'Refunded';
      case 'CLOSED':
        return 'Closed';
      case 'REJECTED':
      case 'CANCELLED':
        return r.status;
      default:
        return 'Pending';
    }
  }

  private loadDetailEvents(id: string): void {
    this.returnsService.getReturnEvents(id).subscribe({
      next: (list) => this.detailEvents.set(list),
      error: () => this.detailEvents.set([])
    });
  }

  private runAction(
    request$: Observable<ReturnRequestDTO>,
    message: string | ((r: ReturnRequestDTO) => string)
  ): void {
    if (this.acting()) {
      return;
    }
    this.acting.set(true);
    this.actionError.set(null);
    request$.subscribe({
      next: (updated) => {
        this.acting.set(false);
        this.detail.set(updated);
        this.manualNextStatus = '';
        this.toast.success(typeof message === 'function' ? message(updated) : message);
        this.loadReturns();
        this.loadStats();
        this.loadDetailEvents(updated.id);
      },
      error: (err) => {
        this.acting.set(false);
        const text = this.extractError(err, 'Return action failed');
        this.actionError.set(text);
        this.toast.show('error', text);
      }
    });
  }

  private emptyReturnForm(): ReturnForm {
    return {
      orderId: null,
      packageId: null,
      packageBarcode: '',
      customerId: '',
      deliveryId: '',
      targetWarehouseId: null,
      targetStorageBayId: null,
      returnType: 'CLIENT_RETURN',
      reason: 'DEFECTIVE',
      description: '',
      items: [
        {
          productSku: '',
          productName: '',
          quantity: 1,
          unitPrice: 0,
          occupiedVolume: 1,
          itemCondition: 'INTACT',
          problemDetails: ''
        }
      ]
    };
  }

  private validateReturnForm(): string | null {
    const form = this.returnForm;
    if (!form.returnType) {
      return 'Return type is required.';
    }
    if (!form.reason) {
      return 'Return reason is required.';
    }
    if (form.returnType === 'CLIENT_RETURN' && (form.orderId === null || form.orderId === undefined)) {
      return 'Order ID is required for a CLIENT_RETURN.';
    }
    if (form.orderId !== null && form.orderId !== undefined && form.orderId <= 0) {
      return 'Order ID must be positive.';
    }
    if (form.packageId !== null && form.packageId !== undefined && form.packageId <= 0) {
      return 'Package ID must be positive.';
    }
    if (form.targetWarehouseId !== null && form.targetWarehouseId !== undefined && form.targetWarehouseId <= 0) {
      return 'Target warehouse ID must be positive.';
    }
    if (form.targetStorageBayId !== null && form.targetStorageBayId !== undefined && form.targetStorageBayId <= 0) {
      return 'Target storage bay ID must be positive.';
    }
    if (!form.items.length) {
      return 'At least one returned item is required.';
    }
    for (let index = 0; index < form.items.length; index++) {
      const item = form.items[index];
      const label = `Item ${index + 1}`;
      if (!item.productSku.trim()) {
        return `${label}: productSku is required.`;
      }
      if (!item.productName.trim()) {
        return `${label}: productName is required.`;
      }
      if (!item.quantity || item.quantity <= 0) {
        return `${label}: quantity must be > 0.`;
      }
      if (item.unitPrice !== null && item.unitPrice !== undefined && item.unitPrice < 0) {
        return `${label}: unitPrice must be >= 0.`;
      }
      if (item.occupiedVolume !== null && item.occupiedVolume !== undefined && item.occupiedVolume < 0) {
        return `${label}: occupiedVolume must be >= 0.`;
      }
    }
    return null;
  }

  private buildCreatePayload(): CreateReturnRequest {
    const form = this.returnForm;
    const items: ReturnItemRequest[] = form.items.map((item) => ({
      productSku: item.productSku.trim(),
      productName: item.productName.trim(),
      quantity: Number(item.quantity),
      unitPrice: item.unitPrice === null || item.unitPrice === undefined ? undefined : Number(item.unitPrice),
      occupiedVolume:
        item.occupiedVolume === null || item.occupiedVolume === undefined ? undefined : Number(item.occupiedVolume),
      itemCondition: item.itemCondition,
      problemDetails: item.problemDetails.trim() || undefined
    }));
    return {
      orderId: form.orderId ?? undefined,
      packageId: form.packageId ?? undefined,
      packageBarcode: form.packageBarcode.trim() || undefined,
      customerId: form.customerId.trim() || undefined,
      deliveryId: form.deliveryId.trim() || undefined,
      targetWarehouseId: form.targetWarehouseId ?? undefined,
      targetStorageBayId: form.targetStorageBayId ?? undefined,
      returnType: form.returnType,
      reason: form.reason,
      description: form.description.trim() || undefined,
      items
    };
  }

  private shortId(id: string | null): string {
    return id ? id.slice(0, 8) : '—';
  }

  private fmtDate(value: string | null | undefined): string {
    return value ? new Date(value).toLocaleString() : '—';
  }

  private extractError(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 0) {
        return 'Cannot reach API Gateway (http://localhost:9000). Make sure Eureka, APIGateway, and the Returns service are running.';
      }
      const body = err.error;
      if (body && typeof body === 'object') {
        const payload = body as {
          detail?: string;
          message?: string;
          errors?: Record<string, string> | string[];
        };
        if (payload.errors && !Array.isArray(payload.errors)) {
          const parts = Object.entries(payload.errors).map(([field, msg]) => `${field}: ${msg}`);
          if (parts.length) {
            return parts.join(' · ');
          }
        }
        if (Array.isArray(payload.errors) && payload.errors.length) {
          return payload.errors.join(', ');
        }
        if (typeof payload.detail === 'string' && payload.detail) {
          return payload.detail;
        }
        if (typeof payload.message === 'string' && payload.message) {
          return payload.message;
        }
      }
      if (typeof body === 'string' && body.trim()) {
        return body;
      }
      return `${fallback} (HTTP ${err.status})`;
    }
    if (typeof err === 'string') {
      return err;
    }
    return fallback;
  }
}

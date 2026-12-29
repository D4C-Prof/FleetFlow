import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Role, UserDTO } from '../models/fleetflow.models';
import { AuthService } from './auth.service';
import { UsersService } from './users.service';

export type IconName =
  | 'overview'
  | 'users'
  | 'orders'
  | 'storage'
  | 'vehicles'
  | 'drivers'
  | 'routes'
  | 'audit'
  | 'wrench'
  | 'box'
  | 'alert'
  | 'check'
  | 'refresh'
  | 'plus'
  | 'close'
  | 'bell'
  | 'trash';

export interface NavItem {
  id: string;
  label: string;
  icon: IconName;
  hint: string;
}

export interface RoleWorkspaceMeta {
  role: Role;
  slug: string;
  label: string;
  shortLabel: string;
  description: string;
  navItems: NavItem[];
}

export const ROLE_WORKSPACES: RoleWorkspaceMeta[] = [
  {
    role: 'ADMIN',
    slug: 'admin',
    label: 'System Admin',
    shortLabel: 'Admin',
    description: 'Directory governance, service health & audit logs',
    navItems: [
      { id: 'overview', label: 'Platform Health', icon: 'overview', hint: 'All 6 microservices' },
      { id: 'users', label: 'Users & Roles', icon: 'users', hint: 'Accounts & access' },
      { id: 'audit', label: 'Storage Audits', icon: 'audit', hint: 'Warehouse logs' },
      { id: 'histories', label: 'Assignment History', icon: 'drivers', hint: 'Driver status trail' }
    ]
  },
  {
    role: 'LOGISTICS_MANAGER',
    slug: 'logistics',
    label: 'Logistics Manager',
    shortLabel: 'Logistics',
    description: 'Order intake, route planning, stop optimization & dispatch',
    navItems: [
      { id: 'overview', label: 'Dispatch Overview', icon: 'overview', hint: 'Orders & routes' },
      { id: 'orders', label: 'Orders & Packages', icon: 'orders', hint: 'Barcodes & tracking' },
      { id: 'routes', label: 'Route Planner', icon: 'routes', hint: 'Stops, assign & start' }
    ]
  },
  {
    role: 'WAREHOUSE_MANAGER',
    slug: 'warehouse',
    label: 'Warehouse Manager',
    shortLabel: 'Warehouse',
    description: 'Warehouses, storage bays, capacity & package allocations',
    navItems: [
      { id: 'overview', label: 'Capacity Monitor', icon: 'overview', hint: 'Bay utilization' },
      { id: 'warehouses', label: 'Warehouses', icon: 'storage', hint: 'Facilities' },
      { id: 'bays', label: 'Storage Bays', icon: 'box', hint: 'Availability & status' },
      { id: 'allocations', label: 'Allocations', icon: 'check', hint: 'Allocate & release' },
      { id: 'audit', label: 'Audit Logs', icon: 'audit', hint: 'Storage trail' }
    ]
  },
  {
    role: 'FLEET_MANAGER',
    slug: 'fleet',
    label: 'Fleet Manager',
    shortLabel: 'Fleet',
    description: 'Vehicles, maintenance schedules, readiness & driver assignments',
    navItems: [
      { id: 'overview', label: 'Fleet Readiness', icon: 'overview', hint: 'Availability & alerts' },
      { id: 'vehicles', label: 'Vehicles', icon: 'vehicles', hint: 'Registry & plates' },
      { id: 'maintenances', label: 'Maintenances', icon: 'wrench', hint: 'Service logs' },
      { id: 'assignments', label: 'Driver Assignments', icon: 'drivers', hint: 'Assign & hiccups' }
    ]
  },
  {
    role: 'DRIVER',
    slug: 'driver',
    label: 'Driver Console',
    shortLabel: 'Driver',
    description: 'Assigned routes, delivery stops, incidents & vehicle checks',
    navItems: [
      { id: 'dispatch', label: 'My Dispatch', icon: 'routes', hint: 'Stops & incidents' },
      { id: 'vehicle', label: 'Fleet & Maintenance', icon: 'wrench', hint: 'Report vehicle issue' },
      { id: 'lookup', label: 'Barcode Lookup', icon: 'orders', hint: 'Order & package info' }
    ]
  },
  {
    role: 'CUSTOMER',
    slug: 'customer',
    label: 'Customer Portal',
    shortLabel: 'Customer',
    description: 'Place shipment orders and track packages end-to-end',
    navItems: [
      { id: 'orders', label: 'My Orders', icon: 'orders', hint: 'Create & manage' },
      { id: 'tracking', label: 'Track Shipment', icon: 'box', hint: 'Order & barcode' }
    ]
  }
];

@Injectable({ providedIn: 'root' })
export class WorkspaceService {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly usersService = inject(UsersService);

  private readonly ROLE_KEY = 'fleetflow.activeRole';
  private readonly DRIVER_KEY = 'fleetflow.actingDriverId';
  private readonly CUSTOMER_KEY = 'fleetflow.customerId';

  readonly activeRole = signal<Role>(this.loadStoredRole());
  readonly activeSection = signal<string>(this.defaultSectionFor(this.loadStoredRole()));
  readonly actingDriverId = signal<string>(localStorage.getItem(this.DRIVER_KEY) ?? '');
  readonly customerId = signal<string>(localStorage.getItem(this.CUSTOMER_KEY) ?? '');
  readonly driverUsers = signal<UserDTO[]>([]);
  readonly customerUsers = signal<UserDTO[]>([]);

  readonly currentMeta = computed(
    () => ROLE_WORKSPACES.find((w) => w.role === this.activeRole()) ?? ROLE_WORKSPACES[1]
  );

  constructor() {
    effect(() => {
      if (this.auth.isAuthenticated()) {
        this.refreshDriversList();
        this.refreshCustomersList();
      }
    });
  }

  refreshDriversList(): void {
    this.usersService.findAll('DRIVER').subscribe({
      next: (list) => {
        this.driverUsers.set(list);
        if (!this.actingDriverId() && list.length) {
          this.setActingDriver(list[0].id);
        }
      },
      error: () => {}
    });
  }

  refreshCustomersList(): void {
    this.usersService.findAll('CUSTOMER').subscribe({
      next: (list) => {
        this.customerUsers.set(list);
        if (!this.customerId() && list.length) {
          this.setCustomerId(list[0].id);
        }
      },
      error: () => {}
    });
  }

  switchRole(role: Role): void {
    const meta = ROLE_WORKSPACES.find((w) => w.role === role);
    if (!meta) return;
    this.activeRole.set(role);
    this.activeSection.set(meta.navItems[0].id);
    localStorage.setItem(this.ROLE_KEY, role);
    this.router.navigate(['/workspace', meta.slug]);
  }

  syncRoleFromSlug(slug: string): void {
    const meta = ROLE_WORKSPACES.find((w) => w.slug === slug);
    if (!meta) return;
    if (this.activeRole() !== meta.role) {
      this.activeRole.set(meta.role);
      this.activeSection.set(meta.navItems[0].id);
      localStorage.setItem(this.ROLE_KEY, meta.role);
    }
  }

  setSection(sectionId: string): void {
    this.activeSection.set(sectionId);
  }

  setActingDriver(driverId: string): void {
    this.actingDriverId.set(driverId);
    localStorage.setItem(this.DRIVER_KEY, driverId);
  }

  setCustomerId(id: string): void {
    const safe = id.trim();
    this.customerId.set(safe);
    localStorage.setItem(this.CUSTOMER_KEY, safe);
  }

  private loadStoredRole(): Role {
    const raw = localStorage.getItem(this.ROLE_KEY) as Role | null;
    if (raw && ROLE_WORKSPACES.some((w) => w.role === raw)) {
      return raw;
    }
    return 'LOGISTICS_MANAGER';
  }

  private defaultSectionFor(role: Role): string {
    return ROLE_WORKSPACES.find((w) => w.role === role)?.navItems[0].id ?? 'overview';
  }
}

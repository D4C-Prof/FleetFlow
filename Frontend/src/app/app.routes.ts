import { Routes } from '@angular/router';
import { ReturnsComponent } from './pages/returns/returns.component';
import { AdminWorkspaceComponent } from './pages/workspaces/admin-workspace.component';
import { CustomerWorkspaceComponent } from './pages/workspaces/customer-workspace.component';
import { DriverWorkspaceComponent } from './pages/workspaces/driver-workspace.component';
import { FleetWorkspaceComponent } from './pages/workspaces/fleet-workspace.component';
import { LogisticsWorkspaceComponent } from './pages/workspaces/logistics-workspace.component';
import { WarehouseWorkspaceComponent } from './pages/workspaces/warehouse-workspace.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'workspace/logistics' },
  { path: 'workspace/admin', component: AdminWorkspaceComponent },
  { path: 'workspace/logistics', component: LogisticsWorkspaceComponent },
  { path: 'workspace/warehouse', component: WarehouseWorkspaceComponent },
  { path: 'workspace/fleet', component: FleetWorkspaceComponent },
  { path: 'workspace/driver', component: DriverWorkspaceComponent },
  { path: 'workspace/customer', component: CustomerWorkspaceComponent },
  { path: 'returns', component: ReturnsComponent },
  { path: 'dashboard', redirectTo: 'workspace/admin' },
  { path: 'users', redirectTo: 'workspace/admin' },
  { path: 'orders', redirectTo: 'workspace/logistics' },
  { path: 'deliveries', redirectTo: 'workspace/logistics' },
  { path: 'storage', redirectTo: 'workspace/warehouse' },
  { path: 'vehicles', redirectTo: 'workspace/fleet' },
  { path: 'drivers', redirectTo: 'workspace/fleet' },
  { path: '**', redirectTo: 'workspace/logistics' }
];

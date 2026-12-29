import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterOutlet } from '@angular/router';
import { API_GATEWAY_URL } from './core/api.config';
import { Role } from './core/models/fleetflow.models';
import { ToastService } from './core/services/toast.service';
import { ROLE_WORKSPACES, WorkspaceService } from './core/services/workspace.service';
import { IconComponent } from './shared/components/icon.component';
import { NotificationCenterComponent } from './shared/components/notification-center.component';

@Component({
  selector: 'app-root',
  imports: [CommonModule, FormsModule, RouterOutlet, IconComponent, NotificationCenterComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  readonly ws = inject(WorkspaceService);
  readonly toast = inject(ToastService);
  readonly gatewayUrl = API_GATEWAY_URL;
  readonly roleWorkspaces = ROLE_WORKSPACES;

  onRoleSelect(role: Role): void {
    this.ws.switchRole(role);
  }

  onDriverSelect(driverId: string): void {
    this.ws.setActingDriver(driverId);
  }

  onCustomerChange(value: number): void {
    this.ws.setCustomerId(Number(value));
  }
}

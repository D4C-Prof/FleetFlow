import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterOutlet } from '@angular/router';
import { API_GATEWAY_URL, KEYCLOAK_CONFIG } from './core/api.config';
import { Role } from './core/models/fleetflow.models';
import { AuthService } from './core/services/auth.service';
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
  readonly auth = inject(AuthService);
  readonly ws = inject(WorkspaceService);
  readonly toast = inject(ToastService);
  readonly gatewayUrl = API_GATEWAY_URL;
  readonly keycloakConfig = KEYCLOAK_CONFIG;
  readonly roleWorkspaces = ROLE_WORKSPACES;

  readonly showTokenInput = signal(false);
  manualToken = '';

  onRoleSelect(role: Role): void {
    this.ws.switchRole(role);
  }

  onDriverSelect(driverId: string): void {
    this.ws.setActingDriver(driverId);
  }

  onCustomerChange(value: string): void {
    this.ws.setCustomerId(value);
  }

  signIn(): void {
    void this.auth.login();
  }

  signOut(): void {
    this.auth.logout();
  }

  applyManualToken(): void {
    if (this.auth.setManualToken(this.manualToken)) {
      this.manualToken = '';
      this.showTokenInput.set(false);
      this.toast.success('Bearer token loaded');
    }
  }
}

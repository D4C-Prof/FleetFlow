import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterOutlet } from '@angular/router';
import { API_GATEWAY_URL } from './core/api.config';
import { Role } from './core/models/fleetflow.models';
import { ToastService } from './core/services/toast.service';
import { NavItem, ROLE_WORKSPACES, WorkspaceService } from './core/services/workspace.service';
import { IconComponent } from './shared/components/icon.component';

@Component({
  selector: 'app-root',
  imports: [CommonModule, FormsModule, RouterOutlet, IconComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  private readonly router = inject(Router);
  readonly ws = inject(WorkspaceService);
  readonly toast = inject(ToastService);
  readonly gatewayUrl = API_GATEWAY_URL;
  readonly roleWorkspaces = ROLE_WORKSPACES;

  isNavActive(item: NavItem): boolean {
    if (item.route) {
      return this.router.url.startsWith(item.route);
    }
    return !this.router.url.startsWith('/returns') && this.ws.activeSection() === item.id;
  }

  onNavClick(item: NavItem): void {
    if (item.route) {
      this.router.navigateByUrl(item.route);
      return;
    }
    this.ws.setSection(item.id);
    if (this.router.url.startsWith('/returns')) {
      this.router.navigate(['/workspace', this.ws.currentMeta().slug]);
    }
  }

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

import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Role, UserDTO, UserRequest } from '../../core/models/fleetflow.models';
import { ToastService } from '../../core/services/toast.service';
import { UsersService } from '../../core/services/users.service';

@Component({
  selector: 'app-users-page',
  imports: [CommonModule, FormsModule],
  templateUrl: './users.component.html'
})
export class UsersComponent implements OnInit {
  private readonly usersService = inject(UsersService);
  private readonly toast = inject(ToastService);

  readonly roles: Role[] = [
    'ADMIN',
    'WAREHOUSE_MANAGER',
    'FLEET_MANAGER',
    'LOGISTICS_MANAGER',
    'DRIVER',
    'CUSTOMER'
  ];

  readonly users = signal<UserDTO[]>([]);
  readonly loading = signal(false);
  readonly roleFilter = signal<Role | ''>('');
  readonly editingId = signal<string | null>(null);

  form: UserRequest = this.emptyForm();

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    const role = this.roleFilter() || undefined;
    this.usersService.findAll(role).subscribe({
      next: (list) => {
        this.users.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.error(err, 'Failed to load users');
      }
    });
  }

  onFilterChange(val: Role | ''): void {
    this.roleFilter.set(val);
    this.load();
  }

  submit(): void {
    const id = this.editingId();
    const payload: UserRequest = {
      firstName: this.form.firstName.trim(),
      lastName: this.form.lastName.trim(),
      email: this.form.email.trim(),
      phone: this.form.phone?.trim() || undefined,
      role: this.form.role
    };

    if (id) {
      this.usersService.update(id, payload).subscribe({
        next: () => {
          this.toast.success('User updated');
          this.cancelEdit();
          this.load();
        },
        error: (err) => this.toast.error(err, 'Failed to update user')
      });
    } else {
      this.usersService.create(payload).subscribe({
        next: () => {
          this.toast.success('User created');
          this.form = this.emptyForm();
          this.load();
        },
        error: (err) => this.toast.error(err, 'Failed to create user')
      });
    }
  }

  startEdit(u: UserDTO): void {
    this.editingId.set(u.id);
    this.form = {
      firstName: u.firstName,
      lastName: u.lastName,
      email: u.email,
      phone: u.phone ?? '',
      role: u.role
    };
  }

  cancelEdit(): void {
    this.editingId.set(null);
    this.form = this.emptyForm();
  }

  toggleActive(u: UserDTO): void {
    const req$ = u.active ? this.usersService.deactivate(u.id) : this.usersService.activate(u.id);
    req$.subscribe({
      next: () => {
        this.toast.success(u.active ? 'User deactivated' : 'User activated');
        this.load();
      },
      error: (err) => this.toast.error(err, 'Failed to toggle user status')
    });
  }

  remove(u: UserDTO): void {
    if (!confirm(`Delete user ${u.firstName} ${u.lastName}?`)) return;
    this.usersService.delete(u.id).subscribe({
      next: () => {
        this.toast.success('User deleted');
        this.load();
      },
      error: (err) => this.toast.error(err, 'Failed to delete user')
    });
  }

  private emptyForm(): UserRequest {
    return { firstName: '', lastName: '', email: '', phone: '', role: 'DRIVER' };
  }
}

import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_GATEWAY_URL } from '../api.config';
import { Role, UserDTO, UserRequest } from '../models/fleetflow.models';

@Injectable({ providedIn: 'root' })
export class UsersService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_GATEWAY_URL}/api/users`;

  findAll(role?: Role): Observable<UserDTO[]> {
    let params = new HttpParams();
    if (role) params = params.set('role', role);
    return this.http.get<UserDTO[]>(this.base, { params });
  }

  findById(id: string): Observable<UserDTO> {
    return this.http.get<UserDTO>(`${this.base}/${id}`);
  }

  create(req: UserRequest): Observable<UserDTO> {
    return this.http.post<UserDTO>(this.base, req);
  }

  update(id: string, req: UserRequest): Observable<UserDTO> {
    return this.http.put<UserDTO>(`${this.base}/${id}`, req);
  }

  activate(id: string): Observable<UserDTO> {
    return this.http.patch<UserDTO>(`${this.base}/${id}/activate`, {});
  }

  deactivate(id: string): Observable<UserDTO> {
    return this.http.patch<UserDTO>(`${this.base}/${id}/deactivate`, {});
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}

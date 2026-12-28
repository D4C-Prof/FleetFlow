import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_GATEWAY_URL } from '../api.config';
import {
  DriverAssignmentDTO,
  MaintenanceDTO,
  MaintenanceStatus,
  MaintenanceType,
  VehicleDTO,
  VehicleStatus
} from '../models/fleetflow.models';

@Injectable({ providedIn: 'root' })
export class VehiclesService {
  private readonly http = inject(HttpClient);
  private readonly vehiclesUrl = `${API_GATEWAY_URL}/vmapi/vehicles`;
  private readonly maintenancesUrl = `${API_GATEWAY_URL}/vmapi/maintenances`;

  // Vehicles
  getVehicles(status?: VehicleStatus, brand?: string): Observable<VehicleDTO[]> {
    let params = new HttpParams();
    if (status) params = params.set('status', status);
    if (brand && brand.trim()) params = params.set('brand', brand.trim());
    return this.http.get<VehicleDTO[]>(this.vehiclesUrl, { params });
  }

  getVehicleById(id: string): Observable<VehicleDTO> {
    return this.http.get<VehicleDTO>(`${this.vehiclesUrl}/${id}`);
  }

  getVehicleByRegistration(registration: string): Observable<VehicleDTO> {
    return this.http.get<VehicleDTO>(`${this.vehiclesUrl}/registration/${encodeURIComponent(registration)}`);
  }

  createVehicle(dto: VehicleDTO): Observable<VehicleDTO> {
    return this.http.post<VehicleDTO>(this.vehiclesUrl, dto);
  }

  updateVehicle(id: string, dto: VehicleDTO): Observable<VehicleDTO> {
    return this.http.put<VehicleDTO>(`${this.vehiclesUrl}/${id}`, dto);
  }

  deleteVehicle(id: string): Observable<void> {
    return this.http.delete<void>(`${this.vehiclesUrl}/${id}`);
  }

  // Maintenances
  getMaintenances(status?: MaintenanceStatus, type?: MaintenanceType): Observable<MaintenanceDTO[]> {
    let params = new HttpParams();
    if (status) params = params.set('status', status);
    if (type) params = params.set('type', type);
    return this.http.get<MaintenanceDTO[]>(this.maintenancesUrl, { params });
  }

  getMaintenancesByVehicle(vehicleId: string): Observable<MaintenanceDTO[]> {
    return this.http.get<MaintenanceDTO[]>(`${this.maintenancesUrl}/vehicle/${vehicleId}`);
  }

  createMaintenance(dto: MaintenanceDTO): Observable<MaintenanceDTO> {
    return this.http.post<MaintenanceDTO>(this.maintenancesUrl, dto);
  }

  updateMaintenance(id: string, dto: MaintenanceDTO): Observable<MaintenanceDTO> {
    return this.http.put<MaintenanceDTO>(`${this.maintenancesUrl}/${id}`, dto);
  }

  deleteMaintenance(id: string): Observable<void> {
    return this.http.delete<void>(`${this.maintenancesUrl}/${id}`);
  }

  // Vehicles -> Drivers async integration
  getDriverAssignmentsAsync(): Observable<DriverAssignmentDTO[]> {
    return this.http.get<DriverAssignmentDTO[]>(`${this.vehiclesUrl}/drivers/assignments/async`);
  }
}

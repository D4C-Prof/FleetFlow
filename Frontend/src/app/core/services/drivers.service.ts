import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_GATEWAY_URL } from '../api.config';
import {
  AssignmentHistoryDTO,
  AssignmentStatus,
  DeliveryDTO,
  DeliveryStatisticsDTO,
  DeliveryStatus,
  DriverAssignmentDTO,
  DriverDeliveryDashboardDTO,
  DriverHiccupDTO,
  DriverProfileDTO,
  IncidentDTO,
  IncidentType,
  MaintenanceDTO,
  OrderTrackingDTO,
  PackageDTO,
  RouteDTO,
  UserDTO,
  VehicleDTO,
  VehicleReadinessDTO
} from '../models/fleetflow.models';

@Injectable({ providedIn: 'root' })
export class DriversService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_GATEWAY_URL}/api/drivers`;

  // Assignments
  getAssignments(): Observable<DriverAssignmentDTO[]> {
    return this.http.get<DriverAssignmentDTO[]>(`${this.base}/Assignments`);
  }
  getAssignmentsByDriver(driverId: string): Observable<DriverAssignmentDTO[]> {
    return this.http.get<DriverAssignmentDTO[]>(`${this.base}/Assignments/driver/${driverId}`);
  }
  getAssignmentsByVehicle(vehicleId: string): Observable<DriverAssignmentDTO[]> {
    return this.http.get<DriverAssignmentDTO[]>(`${this.base}/Assignments/vehicle/${vehicleId}`);
  }
  getAssignmentsByStatus(status: AssignmentStatus): Observable<DriverAssignmentDTO[]> {
    return this.http.get<DriverAssignmentDTO[]>(`${this.base}/Assignments/status/${status}`);
  }
  createAssignment(dto: DriverAssignmentDTO): Observable<DriverAssignmentDTO> {
    return this.http.post<DriverAssignmentDTO>(`${this.base}/Assignments/add`, dto);
  }
  assignDriverToVehicle(driverId: string, vehicleId: string, details?: Partial<DriverAssignmentDTO>): Observable<DriverAssignmentDTO> {
    return this.http.post<DriverAssignmentDTO>(
      `${this.base}/Assignments/assign/${driverId}/${vehicleId}`,
      details ?? null
    );
  }
  completeAssignment(id: number, changedBy?: number, reason?: string): Observable<DriverAssignmentDTO> {
    let params = new HttpParams();
    if (changedBy !== undefined && changedBy !== null) params = params.set('changedBy', String(changedBy));
    if (reason) params = params.set('reason', reason);
    return this.http.patch<DriverAssignmentDTO>(`${this.base}/Assignments/${id}/complete`, {}, { params });
  }
  cancelAssignment(id: number, changedBy?: number, reason?: string): Observable<DriverAssignmentDTO> {
    let params = new HttpParams();
    if (changedBy !== undefined && changedBy !== null) params = params.set('changedBy', String(changedBy));
    if (reason) params = params.set('reason', reason);
    return this.http.patch<DriverAssignmentDTO>(`${this.base}/Assignments/${id}/cancel`, {}, { params });
  }
  updateAssignment(id: number, dto: DriverAssignmentDTO): Observable<DriverAssignmentDTO> {
    return this.http.put<DriverAssignmentDTO>(`${this.base}/Assignments/update/${id}`, dto);
  }
  deleteAssignment(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/Assignments/delete/${id}`);
  }

  // Hiccups
  getHiccups(): Observable<DriverHiccupDTO[]> {
    return this.http.get<DriverHiccupDTO[]>(`${this.base}/hiccups`);
  }
  createHiccup(dto: DriverHiccupDTO): Observable<DriverHiccupDTO> {
    return this.http.post<DriverHiccupDTO>(`${this.base}/hiccups/add`, dto);
  }
  updateHiccup(id: number, dto: DriverHiccupDTO): Observable<DriverHiccupDTO> {
    return this.http.put<DriverHiccupDTO>(`${this.base}/hiccups/update/${id}`, dto);
  }
  deleteHiccup(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/hiccups/delete/${id}`);
  }

  // Histories
  getHistories(): Observable<AssignmentHistoryDTO[]> {
    return this.http.get<AssignmentHistoryDTO[]>(`${this.base}/Histories`);
  }
  createHistory(dto: AssignmentHistoryDTO): Observable<AssignmentHistoryDTO> {
    return this.http.post<AssignmentHistoryDTO>(`${this.base}/Histories/add`, dto);
  }
  deleteHistory(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/Histories/delete/${id}`);
  }

  // Integration endpoints (Users, Vehicles, Deliveries)
  getDriverUsersAsync(activeOnly = false): Observable<UserDTO[]> {
    return this.http.get<UserDTO[]>(`${this.base}/users/async`, {
      params: new HttpParams().set('activeOnly', String(activeOnly))
    });
  }
  getDriverProfileAsync(driverId: string): Observable<DriverProfileDTO> {
    return this.http.get<DriverProfileDTO>(`${this.base}/users/${driverId}/profile/async`);
  }
  getAvailableVehiclesAsync(): Observable<VehicleDTO[]> {
    return this.http.get<VehicleDTO[]>(`${this.base}/vehicles/available/async`);
  }
  getVehicleReadinessAsync(vehicleId: string): Observable<VehicleReadinessDTO> {
    return this.http.get<VehicleReadinessDTO>(`${this.base}/vehicles/${vehicleId}/readiness/async`);
  }
  getDriverDashboardAsync(driverId: string): Observable<DriverDeliveryDashboardDTO> {
    return this.http.get<DriverDeliveryDashboardDTO>(`${this.base}/deliveries/driver/${driverId}/dashboard/async`);
  }
  getDriverStatisticsAsync(driverId: string): Observable<DeliveryStatisticsDTO> {
    return this.http.get<DeliveryStatisticsDTO>(`${this.base}/deliveries/driver/${driverId}/statistics/async`);
  }
  getDriverRoutesAsync(driverId: string): Observable<RouteDTO[]> {
    return this.http.get<RouteDTO[]>(`${this.base}/routes/driver/${driverId}/async`);
  }
  updateDeliveryStatusAsDriver(deliveryId: string, driverId: string, status: DeliveryStatus): Observable<DeliveryDTO> {
    return this.http.put<DeliveryDTO>(
      `${this.base}/deliveries/${deliveryId}/status`,
      { status },
      { headers: new HttpHeaders({ 'X-User-Id': driverId }) }
    );
  }
  reportIncidentAsDriver(deliveryId: string, driverId: string, type: IncidentType, description: string): Observable<IncidentDTO> {
    return this.http.post<IncidentDTO>(
      `${this.base}/deliveries/${deliveryId}/incidents`,
      { type, description },
      { headers: new HttpHeaders({ 'X-User-Id': driverId }) }
    );
  }
  startDriverRoute(routeId: string): Observable<RouteDTO> {
    return this.http.post<RouteDTO>(`${this.base}/routes/${routeId}/start`, {});
  }
  reportVehicleMaintenance(vehicleId: string, dto: MaintenanceDTO): Observable<MaintenanceDTO> {
    return this.http.post<MaintenanceDTO>(`${this.base}/vehicles/${vehicleId}/maintenances`, dto);
  }
  trackOrderForDriver(orderId: number): Observable<OrderTrackingDTO> {
    return this.http.get<OrderTrackingDTO>(`${this.base}/orders/${orderId}/tracking`);
  }
  lookupPackageForDriver(barcode: string): Observable<PackageDTO> {
    return this.http.get<PackageDTO>(`${this.base}/orders/packages/${encodeURIComponent(barcode)}`);
  }
}

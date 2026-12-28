import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_GATEWAY_URL } from '../api.config';
import {
  AllocatePackageRequest,
  AuditAction,
  AuditLogDTO,
  BayStatus,
  CapacityCheckDTO,
  StorageAllocationDTO,
  StorageBayDTO,
  WarehouseDTO,
  WarehouseStatus
} from '../models/fleetflow.models';

@Injectable({ providedIn: 'root' })
export class StorageService {
  private readonly http = inject(HttpClient);
  private readonly warehousesUrl = `${API_GATEWAY_URL}/api/warehouses`;
  private readonly baysUrl = `${API_GATEWAY_URL}/api/bays`;
  private readonly allocationsUrl = `${API_GATEWAY_URL}/api/allocations`;
  private readonly auditUrl = `${API_GATEWAY_URL}/api/audit-logs`;

  // Warehouses
  getWarehouses(): Observable<WarehouseDTO[]> {
    return this.http.get<WarehouseDTO[]>(this.warehousesUrl);
  }
  getWarehousesByCity(city: string): Observable<WarehouseDTO[]> {
    return this.http.get<WarehouseDTO[]>(`${this.warehousesUrl}/city/${encodeURIComponent(city)}`);
  }
  getWarehousesByStatus(status: WarehouseStatus): Observable<WarehouseDTO[]> {
    return this.http.get<WarehouseDTO[]>(`${this.warehousesUrl}/status/${status}`);
  }
  createWarehouse(dto: WarehouseDTO): Observable<WarehouseDTO> {
    return this.http.post<WarehouseDTO>(`${this.warehousesUrl}/add`, dto);
  }
  updateWarehouse(id: number, dto: WarehouseDTO): Observable<WarehouseDTO> {
    return this.http.put<WarehouseDTO>(`${this.warehousesUrl}/update/${id}`, dto);
  }
  deleteWarehouse(id: number): Observable<void> {
    return this.http.delete<void>(`${this.warehousesUrl}/delete/${id}`);
  }
  checkAllCapacities(): Observable<CapacityCheckDTO[]> {
    return this.http.get<CapacityCheckDTO[]>(`${this.warehousesUrl}/capacity`);
  }
  checkCapacity(id: number): Observable<CapacityCheckDTO> {
    return this.http.get<CapacityCheckDTO>(`${this.warehousesUrl}/${id}/capacity`);
  }

  // Storage Bays
  getBays(): Observable<StorageBayDTO[]> {
    return this.http.get<StorageBayDTO[]>(this.baysUrl);
  }
  getBaysByWarehouse(warehouseId: number): Observable<StorageBayDTO[]> {
    return this.http.get<StorageBayDTO[]>(`${this.baysUrl}/warehouse/${warehouseId}`);
  }
  getAvailableBays(warehouseId: number): Observable<StorageBayDTO[]> {
    return this.http.get<StorageBayDTO[]>(`${this.baysUrl}/warehouse/${warehouseId}/available`);
  }
  createBay(dto: StorageBayDTO): Observable<StorageBayDTO> {
    return this.http.post<StorageBayDTO>(`${this.baysUrl}/add`, dto);
  }
  updateBay(id: number, dto: StorageBayDTO): Observable<StorageBayDTO> {
    return this.http.put<StorageBayDTO>(`${this.baysUrl}/update/${id}`, dto);
  }
  updateBayStatus(id: number, status: BayStatus, performedBy?: number): Observable<StorageBayDTO> {
    let params = new HttpParams().set('status', status);
    if (performedBy !== undefined && performedBy !== null) {
      params = params.set('performedBy', String(performedBy));
    }
    return this.http.patch<StorageBayDTO>(`${this.baysUrl}/${id}/status`, {}, { params });
  }
  deleteBay(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baysUrl}/delete/${id}`);
  }

  // Allocations
  getAllocations(): Observable<StorageAllocationDTO[]> {
    return this.http.get<StorageAllocationDTO[]>(this.allocationsUrl);
  }
  getActiveAllocations(): Observable<StorageAllocationDTO[]> {
    return this.http.get<StorageAllocationDTO[]>(`${this.allocationsUrl}/active`);
  }
  allocatePackage(req: AllocatePackageRequest): Observable<StorageAllocationDTO> {
    return this.http.post<StorageAllocationDTO>(`${this.allocationsUrl}/allocate`, req);
  }
  releaseAllocation(id: number, performedBy?: number): Observable<StorageAllocationDTO> {
    let params = new HttpParams();
    if (performedBy !== undefined && performedBy !== null) {
      params = params.set('performedBy', String(performedBy));
    }
    return this.http.post<StorageAllocationDTO>(`${this.allocationsUrl}/release/${id}`, {}, { params });
  }
  releaseByPackageId(idPackage: number, performedBy?: number): Observable<StorageAllocationDTO> {
    let params = new HttpParams();
    if (performedBy !== undefined && performedBy !== null) {
      params = params.set('performedBy', String(performedBy));
    }
    return this.http.post<StorageAllocationDTO>(`${this.allocationsUrl}/release/package/${idPackage}`, {}, { params });
  }

  // Audit Logs
  getAuditLogs(): Observable<AuditLogDTO[]> {
    return this.http.get<AuditLogDTO[]>(this.auditUrl);
  }
  getAuditLogsByWarehouse(warehouseId: number): Observable<AuditLogDTO[]> {
    return this.http.get<AuditLogDTO[]>(`${this.auditUrl}/warehouse/${warehouseId}`);
  }
  getAuditLogsByAction(action: AuditAction): Observable<AuditLogDTO[]> {
    return this.http.get<AuditLogDTO[]>(`${this.auditUrl}/action/${action}`);
  }
}

import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_GATEWAY_URL } from '../api.config';
import {
  OrderRequest,
  OrderStatisticsDTO,
  OrderTrackingDTO,
  PackageDTO,
  PackageRequest,
  ShipmentOrderDTO
} from '../models/fleetflow.models';

@Injectable({ providedIn: 'root' })
export class OrdersService {
  private readonly http = inject(HttpClient);
  private readonly ordersBase = `${API_GATEWAY_URL}/api/orders`;
  private readonly packagesBase = `${API_GATEWAY_URL}/api/packages`;

  getAll(customerId?: string): Observable<ShipmentOrderDTO[]> {
    let params = new HttpParams();
    if (customerId !== undefined && customerId !== null && customerId.trim() !== '') {
      params = params.set('customerId', customerId.trim());
    }
    return this.http.get<ShipmentOrderDTO[]>(this.ordersBase, { params });
  }

  getById(id: number): Observable<ShipmentOrderDTO> {
    return this.http.get<ShipmentOrderDTO>(`${this.ordersBase}/${id}`);
  }

  create(req: OrderRequest): Observable<ShipmentOrderDTO> {
    return this.http.post<ShipmentOrderDTO>(this.ordersBase, req);
  }

  update(id: number, req: OrderRequest): Observable<ShipmentOrderDTO> {
    return this.http.put<ShipmentOrderDTO>(`${this.ordersBase}/${id}`, req);
  }

  cancel(id: number): Observable<ShipmentOrderDTO> {
    return this.http.patch<ShipmentOrderDTO>(`${this.ordersBase}/${id}/cancel`, {});
  }

  addPackage(orderId: number, req: PackageRequest): Observable<PackageDTO> {
    return this.http.post<PackageDTO>(`${this.ordersBase}/${orderId}/packages`, req);
  }

  track(id: number): Observable<OrderTrackingDTO> {
    return this.http.get<OrderTrackingDTO>(`${this.ordersBase}/${id}/tracking`);
  }

  getStatistics(): Observable<OrderStatisticsDTO> {
    return this.http.get<OrderStatisticsDTO>(`${this.ordersBase}/statistics`);
  }

  getPackageByBarcode(barcode: string): Observable<PackageDTO> {
    return this.http.get<PackageDTO>(`${this.packagesBase}/${encodeURIComponent(barcode)}`);
  }
}

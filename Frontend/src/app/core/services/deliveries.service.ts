import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_GATEWAY_URL } from '../api.config';
import {
  AddDeliveryRequest,
  AssignRequest,
  DeliveryDTO,
  DeliveryStatisticsDTO,
  DeliveryStatus,
  IncidentDTO,
  IncidentType,
  RouteDTO,
  RouteProgressDTO
} from '../models/fleetflow.models';

@Injectable({ providedIn: 'root' })
export class DeliveriesService {
  private readonly http = inject(HttpClient);
  private readonly routesUrl = `${API_GATEWAY_URL}/api/routes`;
  private readonly deliveriesUrl = `${API_GATEWAY_URL}/api/deliveries`;

  // Routes
  getRoutes(): Observable<RouteDTO[]> {
    return this.http.get<RouteDTO[]>(this.routesUrl);
  }
  getRoute(id: string): Observable<RouteDTO> {
    return this.http.get<RouteDTO>(`${this.routesUrl}/${id}`);
  }
  createRoute(dto: RouteDTO): Observable<RouteDTO> {
    return this.http.post<RouteDTO>(this.routesUrl, dto);
  }
  updateRoute(id: string, dto: RouteDTO): Observable<RouteDTO> {
    return this.http.put<RouteDTO>(`${this.routesUrl}/${id}`, dto);
  }
  deleteRoute(id: string): Observable<void> {
    return this.http.delete<void>(`${this.routesUrl}/${id}`);
  }
  getRouteDeliveries(routeId: string): Observable<DeliveryDTO[]> {
    return this.http.get<DeliveryDTO[]>(`${this.routesUrl}/${routeId}/deliveries`);
  }
  addDelivery(routeId: string, req: AddDeliveryRequest): Observable<DeliveryDTO> {
    return this.http.post<DeliveryDTO>(`${this.routesUrl}/${routeId}/deliveries`, req);
  }
  removeDelivery(routeId: string, deliveryId: string): Observable<void> {
    return this.http.delete<void>(`${this.routesUrl}/${routeId}/deliveries/${deliveryId}`);
  }
  optimizeRoute(routeId: string): Observable<RouteDTO> {
    return this.http.post<RouteDTO>(`${this.routesUrl}/${routeId}/optimize`, {});
  }
  assignRoute(routeId: string, req: AssignRequest): Observable<RouteDTO> {
    return this.http.put<RouteDTO>(`${this.routesUrl}/${routeId}/assign`, req);
  }
  startRoute(routeId: string): Observable<RouteDTO> {
    return this.http.post<RouteDTO>(`${this.routesUrl}/${routeId}/start`, {});
  }
  cancelRoute(routeId: string): Observable<RouteDTO> {
    return this.http.post<RouteDTO>(`${this.routesUrl}/${routeId}/cancel`, {});
  }
  getRouteProgress(routeId: string): Observable<RouteProgressDTO> {
    return this.http.get<RouteProgressDTO>(`${this.routesUrl}/${routeId}/progress`);
  }

  // Deliveries
  getDriverDeliveries(driverId: string): Observable<DeliveryDTO[]> {
    return this.http.get<DeliveryDTO[]>(`${this.deliveriesUrl}/driver/${driverId}`);
  }
  getDriverStatistics(driverId: string): Observable<DeliveryStatisticsDTO> {
    return this.http.get<DeliveryStatisticsDTO>(`${this.deliveriesUrl}/statistics`, {
      params: new HttpParams().set('driverId', driverId)
    });
  }
  updateDeliveryStatus(deliveryId: string, driverId: string, status: DeliveryStatus): Observable<DeliveryDTO> {
    return this.http.put<DeliveryDTO>(
      `${this.deliveriesUrl}/${deliveryId}/status`,
      { status },
      { headers: new HttpHeaders({ 'X-User-Id': driverId }) }
    );
  }
  reportIncident(deliveryId: string, driverId: string, type: IncidentType, description: string): Observable<IncidentDTO> {
    return this.http.post<IncidentDTO>(
      `${this.deliveriesUrl}/${deliveryId}/incidents`,
      { type, description },
      { headers: new HttpHeaders({ 'X-User-Id': driverId }) }
    );
  }
  getDeliveryIncidents(deliveryId: string): Observable<IncidentDTO[]> {
    return this.http.get<IncidentDTO[]>(`${this.deliveriesUrl}/${deliveryId}/incidents`);
  }
  getDeliveryProgress(deliveryId: string): Observable<RouteProgressDTO> {
    return this.http.get<RouteProgressDTO>(`${this.deliveriesUrl}/${deliveryId}/progress`);
  }
}

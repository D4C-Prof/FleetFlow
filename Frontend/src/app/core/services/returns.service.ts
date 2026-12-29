import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_GATEWAY_URL } from '../api.config';
import {
  CreateReturnRequest,
  InspectReturnRequest,
  ReturnEventLog,
  ReturnRequestDTO,
  ReturnStatisticsDTO,
  ReturnStatus,
  ReturnType,
  SchedulePickupRequest,
  StatusUpdateRequest
} from '../models/fleetflow.models';

export interface ReturnQuery {
  status?: ReturnStatus;
  returnType?: ReturnType;
  customerId?: string;
  orderId?: number;
}

@Injectable({ providedIn: 'root' })
export class ReturnsService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_GATEWAY_URL}/api/returns`;

  getAll(filters: ReturnQuery = {}): Observable<ReturnRequestDTO[]> {
    let params = new HttpParams();
    if (filters.status) {
      params = params.set('status', filters.status);
    }
    if (filters.returnType) {
      params = params.set('returnType', filters.returnType);
    }
    if (filters.customerId) {
      params = params.set('customerId', filters.customerId);
    }
    if (filters.orderId !== undefined && filters.orderId !== null) {
      params = params.set('orderId', String(filters.orderId));
    }
    return this.http.get<ReturnRequestDTO[]>(this.base, { params });
  }

  getById(id: string): Observable<ReturnRequestDTO> {
    return this.http.get<ReturnRequestDTO>(`${this.base}/${encodeURIComponent(id)}`);
  }

  getByRma(rmaNumber: string): Observable<ReturnRequestDTO> {
    return this.http.get<ReturnRequestDTO>(`${this.base}/rma/${encodeURIComponent(rmaNumber)}`);
  }

  create(req: CreateReturnRequest): Observable<ReturnRequestDTO> {
    return this.http.post<ReturnRequestDTO>(this.base, req);
  }

  approve(id: string): Observable<ReturnRequestDTO> {
    return this.http.post<ReturnRequestDTO>(`${this.base}/${encodeURIComponent(id)}/approve`, {});
  }

  reject(id: string, notes?: string): Observable<ReturnRequestDTO> {
    let params = new HttpParams();
    if (notes && notes.trim()) {
      params = params.set('notes', notes.trim());
    }
    return this.http.post<ReturnRequestDTO>(`${this.base}/${encodeURIComponent(id)}/reject`, {}, { params });
  }

  schedulePickup(id: string, req: SchedulePickupRequest): Observable<ReturnRequestDTO> {
    return this.http.post<ReturnRequestDTO>(`${this.base}/${encodeURIComponent(id)}/schedule-pickup`, req);
  }

  receive(id: string): Observable<ReturnRequestDTO> {
    return this.http.post<ReturnRequestDTO>(`${this.base}/${encodeURIComponent(id)}/receive`, {});
  }

  inspect(id: string, req: InspectReturnRequest): Observable<ReturnRequestDTO> {
    return this.http.post<ReturnRequestDTO>(`${this.base}/${encodeURIComponent(id)}/inspect`, req);
  }

  refund(id: string): Observable<ReturnRequestDTO> {
    return this.http.post<ReturnRequestDTO>(`${this.base}/${encodeURIComponent(id)}/refund`, {});
  }

  updateStatus(id: string, status: ReturnStatus): Observable<ReturnRequestDTO> {
    const req: StatusUpdateRequest = { status };
    return this.http.patch<ReturnRequestDTO>(`${this.base}/${encodeURIComponent(id)}/status`, req);
  }

  cancel(id: string): Observable<ReturnRequestDTO> {
    return this.http.post<ReturnRequestDTO>(`${this.base}/${encodeURIComponent(id)}/cancel`, {});
  }

  getStatistics(): Observable<ReturnStatisticsDTO> {
    return this.http.get<ReturnStatisticsDTO>(`${this.base}/statistics`);
  }

  getEvents(): Observable<ReturnEventLog[]> {
    return this.http.get<ReturnEventLog[]>(`${this.base}/events`);
  }

  getReturnEvents(id: string): Observable<ReturnEventLog[]> {
    return this.http.get<ReturnEventLog[]>(`${this.base}/${encodeURIComponent(id)}/events`);
  }
}

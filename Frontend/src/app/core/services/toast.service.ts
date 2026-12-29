import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';

export interface ToastMessage {
  id: number;
  kind: 'success' | 'error' | 'info';
  text: string;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private counter = 0;
  readonly messages = signal<ToastMessage[]>([]);

  show(kind: ToastMessage['kind'], text: string): void {
    const id = ++this.counter;
    this.messages.update((list) => [...list, { id, kind, text }]);
    setTimeout(() => this.dismiss(id), 4500);
  }

  success(text: string): void {
    this.show('success', text);
  }

  info(text: string): void {
    this.show('info', text);
  }

  error(err: unknown, fallback = 'Operation failed'): void {
    this.show('error', this.extractError(err, fallback));
  }

  dismiss(id: number): void {
    this.messages.update((list) => list.filter((m) => m.id !== id));
  }

  private extractError(err: unknown, fallback: string): string {
    if (typeof err === 'string') return err;
    if (err instanceof HttpErrorResponse) {
      if (err.status === 0) {
        return 'Cannot reach API Gateway (http://localhost:9000) or the request was blocked by CORS/auth. Check Eureka, APIGateway, target service, and Keycloak token.';
      }
      const body = err.error;
      if (typeof body === 'string' && body.trim()) return body;
      if (body && typeof body === 'object') {
        if (typeof body.message === 'string' && body.message) return body.message;
        if (typeof body.detail === 'string' && body.detail) return body.detail;
        if (typeof body.error === 'string' && body.error) return `${body.error} (${err.status})`;
        if (Array.isArray(body.errors) && body.errors.length) return body.errors.join(', ');
      }
      return `${fallback} (HTTP ${err.status})`;
    }
    return fallback;
  }
}

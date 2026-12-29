import { Injectable, computed, signal } from '@angular/core';
import { KEYCLOAK_CONFIG } from '../api.config';

interface TokenPayload {
  exp?: number;
  preferred_username?: string;
  email?: string;
  name?: string;
  resource_access?: Record<string, { roles?: string[] }>;
}

interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
}

const STORAGE_ACCESS = 'fleetflow.kc.access_token';
const STORAGE_REFRESH = 'fleetflow.kc.refresh_token';
const STORAGE_VERIFIER = 'fleetflow.kc.pkce_verifier';
const STORAGE_STATE = 'fleetflow.kc.oauth_state';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly accessToken = signal<string | null>(sessionStorage.getItem(STORAGE_ACCESS));
  readonly authError = signal<string | null>(null);
  readonly busy = signal<boolean>(false);

  private readonly payload = computed<TokenPayload | null>(() => {
    const token = this.accessToken();
    return token ? this.decodePayload(token) : null;
  });

  readonly isAuthenticated = computed<boolean>(() => {
    const token = this.accessToken();
    const p = this.payload();
    if (!token || !p) return false;
    if (!p.exp) return true;
    return p.exp * 1000 > Date.now() + 10_000;
  });

  readonly displayName = computed<string>(() => {
    const p = this.payload();
    return p?.name || p?.preferred_username || p?.email || 'Authenticated User';
  });

  readonly apiRoles = computed<string[]>(() => {
    const roles = this.payload()?.resource_access?.['apiGateway']?.roles;
    return Array.isArray(roles) ? roles : [];
  });

  private readonly baseUrl = `${KEYCLOAK_CONFIG.url}/realms/${KEYCLOAK_CONFIG.realm}/protocol/openid-connect`;
  private readonly redirectUri = `${window.location.origin}/`;
  private refreshPromise: Promise<string | null> | null = null;

  async init(): Promise<void> {
    const params = new URLSearchParams(window.location.search);
    const error = params.get('error');
    const code = params.get('code');
    const state = params.get('state');

    if (error) {
      this.authError.set(params.get('error_description') || `Keycloak error: ${error}`);
      this.cleanQueryParams();
      return;
    }

    if (code) {
      await this.exchangeCodeForToken(code, state);
      this.cleanQueryParams();
      return;
    }

    // Drop expired tokens automatically unless a refresh token can renew them
    if (this.accessToken() && !this.isAuthenticated()) {
      const refreshed = await this.refreshAccessToken();
      if (!refreshed) {
        this.clearTokens();
      }
    }
  }

  async login(): Promise<void> {
    this.authError.set(null);
    this.busy.set(true);
    try {
      const verifier = this.randomUrlSafeString(64);
      const challenge = await this.pkceChallenge(verifier);
      const state = this.randomUrlSafeString(24);

      sessionStorage.setItem(STORAGE_VERIFIER, verifier);
      sessionStorage.setItem(STORAGE_STATE, state);

      const authUrl = new URL(`${this.baseUrl}/auth`);
      authUrl.searchParams.set('client_id', KEYCLOAK_CONFIG.clientId);
      authUrl.searchParams.set('redirect_uri', this.redirectUri);
      authUrl.searchParams.set('response_type', 'code');
      authUrl.searchParams.set('scope', 'openid profile email');
      authUrl.searchParams.set('state', state);
      authUrl.searchParams.set('code_challenge', challenge);
      authUrl.searchParams.set('code_challenge_method', 'S256');

      window.location.assign(authUrl.toString());
    } catch {
      this.busy.set(false);
      this.authError.set('Could not start Keycloak login. Check that Web Crypto is available.');
    }
  }

  setManualToken(rawToken: string): boolean {
    const cleaned = rawToken.trim().replace(/^Bearer\s+/i, '');
    const decoded = this.decodePayload(cleaned);
    if (!decoded) {
      this.authError.set('Invalid JWT token format.');
      return false;
    }
    if (decoded.exp && decoded.exp * 1000 <= Date.now()) {
      this.authError.set('That JWT token is already expired.');
      return false;
    }
    this.authError.set(null);
    sessionStorage.setItem(STORAGE_ACCESS, cleaned);
    sessionStorage.removeItem(STORAGE_REFRESH);
    this.accessToken.set(cleaned);
    return true;
  }

  logout(): void {
    const hasRefresh = Boolean(sessionStorage.getItem(STORAGE_REFRESH));
    this.clearTokens();
    if (hasRefresh) {
      const logoutUrl = new URL(`${this.baseUrl}/logout`);
      logoutUrl.searchParams.set('client_id', KEYCLOAK_CONFIG.clientId);
      logoutUrl.searchParams.set('post_logout_redirect_uri', this.redirectUri);
      window.location.assign(logoutUrl.toString());
    }
  }

  clearTokens(): void {
    sessionStorage.removeItem(STORAGE_ACCESS);
    sessionStorage.removeItem(STORAGE_REFRESH);
    sessionStorage.removeItem(STORAGE_VERIFIER);
    sessionStorage.removeItem(STORAGE_STATE);
    this.accessToken.set(null);
  }

  async getValidToken(): Promise<string | null> {
    if (this.isAuthenticated()) {
      return this.accessToken();
    }
    return this.refreshAccessToken();
  }

  private async exchangeCodeForToken(code: string, state: string | null): Promise<void> {
    const expectedState = sessionStorage.getItem(STORAGE_STATE);
    const verifier = sessionStorage.getItem(STORAGE_VERIFIER);
    sessionStorage.removeItem(STORAGE_STATE);
    sessionStorage.removeItem(STORAGE_VERIFIER);

    if (!verifier || !expectedState || state !== expectedState) {
      this.authError.set('Invalid OAuth state. Please sign in again.');
      return;
    }

    this.busy.set(true);
    try {
      const body = new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: KEYCLOAK_CONFIG.clientId,
        code,
        redirect_uri: this.redirectUri,
        code_verifier: verifier
      });

      const res = await fetch(`${this.baseUrl}/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body
      });

      if (!res.ok) {
        const text = await res.text();
        this.authError.set(`Token exchange failed (HTTP ${res.status}): ${text}`);
        return;
      }

      const tokens = (await res.json()) as TokenResponse;
      this.saveTokens(tokens);
      this.authError.set(null);
    } catch {
      this.authError.set(`Cannot reach Keycloak at ${KEYCLOAK_CONFIG.url}. Make sure it is running on port 8180.`);
    } finally {
      this.busy.set(false);
    }
  }

  private async refreshAccessToken(): Promise<string | null> {
    const refreshToken = sessionStorage.getItem(STORAGE_REFRESH);
    if (!refreshToken) return null;

    if (!this.refreshPromise) {
      this.refreshPromise = (async () => {
        try {
          const body = new URLSearchParams({
            grant_type: 'refresh_token',
            client_id: KEYCLOAK_CONFIG.clientId,
            refresh_token: refreshToken
          });
          const res = await fetch(`${this.baseUrl}/token`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body
          });
          if (!res.ok) return null;
          const tokens = (await res.json()) as TokenResponse;
          this.saveTokens(tokens);
          return tokens.access_token;
        } catch {
          return null;
        } finally {
          this.refreshPromise = null;
        }
      })();
    }

    return this.refreshPromise;
  }

  private saveTokens(tokens: TokenResponse): void {
    sessionStorage.setItem(STORAGE_ACCESS, tokens.access_token);
    if (tokens.refresh_token) {
      sessionStorage.setItem(STORAGE_REFRESH, tokens.refresh_token);
    }
    this.accessToken.set(tokens.access_token);
  }

  private decodePayload(token: string): TokenPayload | null {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    try {
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
      return JSON.parse(atob(padded)) as TokenPayload;
    } catch {
      return null;
    }
  }

  private randomUrlSafeString(bytes: number): string {
    const buf = new Uint8Array(bytes);
    crypto.getRandomValues(buf);
    return this.toBase64Url(buf);
  }

  private async pkceChallenge(verifier: string): Promise<string> {
    const data = new TextEncoder().encode(verifier);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return this.toBase64Url(new Uint8Array(digest));
  }

  private toBase64Url(bytes: Uint8Array): string {
    let bin = '';
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  private cleanQueryParams(): void {
    const url = new URL(window.location.href);
    url.searchParams.delete('code');
    url.searchParams.delete('state');
    url.searchParams.delete('session_state');
    url.searchParams.delete('iss');
    url.searchParams.delete('error');
    url.searchParams.delete('error_description');
    window.history.replaceState({}, document.title, url.pathname + url.search + url.hash);
  }
}

import { ENV } from "@/config/env";

export interface ApiError {
  status: number;
  message: string;
  details?: unknown;
}

export class HttpApiError extends Error implements ApiError {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = "HttpApiError";
    this.status = status;
    this.details = details;
  }
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

type RequestOptions = Omit<RequestInit, "body"> & {
  params?: Record<string, string | number | boolean | undefined | null>;
  body?: unknown;
  token?: string;
};

/**
 * Unified HTTP Client for connecting to AddressGuru India API (`ENV.API_URL`).
 * Automatically attaches Bearer token, serializes query strings, handles FormData
 * vs JSON payloads, and normalizes API errors.
 */
class HttpClient {
  private lastExpiredDispatchAt = 0;

  private isPublicAuthEndpoint(endpoint: string): boolean {
    return /^\/auth\/(login|register|verify-email-otp|resend-otp|forgot-password|reset-password|google)/i.test(
      endpoint.startsWith("/") ? endpoint : `/${endpoint}`
    );
  }

  hasAuthToken(): boolean {
    return Boolean(this.getAuthToken());
  }

  clearStoredAuth(): void {
    if (typeof window === "undefined") return;
    sessionStorage.removeItem("impersonationToken");
    sessionStorage.removeItem("impersonationExpiresAt");
    localStorage.removeItem("ag_token");
    localStorage.removeItem("authToken");
    localStorage.removeItem("token");
    localStorage.removeItem("ag_refresh_token");
    localStorage.removeItem("ag_india_auth_user");
    if (typeof document !== "undefined") {
      document.cookie = "accessToken=; Path=/; SameSite=Lax; Max-Age=0";
    }
  }

  private getAuthToken(explicitToken?: string): string | null {
    if (explicitToken) return explicitToken;
    if (typeof window !== "undefined") {
      const impToken = sessionStorage.getItem("impersonationToken");
      const impExpires = Number(sessionStorage.getItem("impersonationExpiresAt") || 0);
      if (impToken) {
        if (!impExpires || impExpires > Date.now()) {
          return impToken;
        }
        sessionStorage.removeItem("impersonationToken");
        sessionStorage.removeItem("impersonationExpiresAt");
      }
      return (
        localStorage.getItem("ag_token") ||
        localStorage.getItem("authToken") ||
        localStorage.getItem("token")
      );
    }
    return null;
  }

  private buildUrl(
    endpoint: string,
    params?: Record<string, string | number | boolean | undefined | null>
  ): string {
    const base = ENV.API_URL.replace(/\/+$/, "");
    const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
    const url = new URL(`${base}${cleanEndpoint}`);

    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
          url.searchParams.set(key, String(value));
        }
      });
    }
    return url.toString();
  }

  async request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
    const { params, body, token, headers: customHeaders, ...rest } = options;
    const url = this.buildUrl(endpoint, params);
    const authToken = this.getAuthToken(token);

    const headers = new Headers(customHeaders);
    const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

    if (!isFormData && body !== undefined && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    if (authToken && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${authToken}`);
    }

    const response = await fetch(url, {
      ...rest,
      headers,
      body: isFormData ? (body as BodyInit) : body !== undefined ? JSON.stringify(body) : undefined,
      credentials: "include",
    });

    const contentType = response.headers.get("content-type") || "";
    const payload = contentType.includes("application/json")
      ? await response.json().catch(() => null)
      : await response.text().catch(() => null);

    if (!response.ok) {
      const errObj =
        payload && typeof payload === "object" && "error" in payload
          ? (payload as { error?: { message?: unknown } }).error
          : null;
      const extractedMsg =
        (errObj && typeof errObj === "object" && "message" in errObj && errObj.message
          ? String(errObj.message)
          : null) ||
        (payload && typeof payload === "object" && "message" in payload && (payload as { message?: unknown }).message
          ? String((payload as { message?: unknown }).message)
          : null);
      const message = extractedMsg || `Request failed with status ${response.status}`;

      if (
        typeof window !== "undefined" &&
        response.status === 401 &&
        !this.isPublicAuthEndpoint(endpoint)
      ) {
        const wasAuthenticated = Boolean(authToken) || /token|session|expired|unauthorized/i.test(message);
        if (wasAuthenticated) {
          this.clearStoredAuth();
          const now = Date.now();
          if (now - this.lastExpiredDispatchAt > 1500) {
            this.lastExpiredDispatchAt = now;
            window.dispatchEvent(
              new CustomEvent("ag:session-expired", { detail: { message } })
            );
          }
        }
      }

      throw new HttpApiError(response.status, message, payload);
    }

    if (
      payload &&
      typeof payload === "object" &&
      "success" in payload &&
      (payload as { success?: unknown }).success === true &&
      "data" in payload
    ) {
      return (payload as { data: T }).data;
    }

    return payload as T;
  }

  get<T>(endpoint: string, params?: RequestOptions["params"], options?: Omit<RequestOptions, "params">) {
    return this.request<T>(endpoint, { ...options, params, method: "GET" });
  }

  post<T>(endpoint: string, body?: unknown, options?: Omit<RequestOptions, "body">) {
    return this.request<T>(endpoint, { ...options, body, method: "POST" });
  }

  put<T>(endpoint: string, body?: unknown, options?: Omit<RequestOptions, "body">) {
    return this.request<T>(endpoint, { ...options, body, method: "PUT" });
  }

  patch<T>(endpoint: string, body?: unknown, options?: Omit<RequestOptions, "body">) {
    return this.request<T>(endpoint, { ...options, body, method: "PATCH" });
  }

  delete<T>(endpoint: string, options?: RequestOptions) {
    return this.request<T>(endpoint, { ...options, method: "DELETE" });
  }
}

export const apiClient = new HttpClient();

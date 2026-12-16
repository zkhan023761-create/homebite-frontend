import axios, { AxiosError } from "axios";

export const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/$/, "");

export class ApiError extends Error {
  status: number;
  code?: string;
  details?: Array<{ path?: string; message?: string }>;

  constructor(message: string, status: number, code?: string, details?: Array<{ path?: string; message?: string }>) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getStoredToken(): string {
  try {
    return window.localStorage.getItem("homebite_token") || window.sessionStorage.getItem("homebite_token") || "";
  } catch {
    return "";
  }
}

export function saveStoredToken(token: string, persist = true): void {
  try {
    const store = persist ? window.localStorage : window.sessionStorage;
    store.setItem("homebite_token", token);
  } catch {
    // Storage may be blocked
  }
}

export function clearStoredToken(): void {
  try {
    window.localStorage.removeItem("homebite_token");
  } catch {
    // ignore
  }
  try {
    window.sessionStorage.removeItem("homebite_token");
  } catch {
    // ignore
  }
}

export const http = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

http.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

function normalizeError(err: unknown): ApiError {
  if (err instanceof AxiosError) {
    if (!err.response) {
      return new ApiError("We could not reach the server. Please try again.", 0);
    }
    const data = err.response.data as {
      error?: { message?: string; code?: string; details?: Array<{ path?: string; message?: string }> };
      message?: string;
    };
    const msg = data?.error?.message || data?.message || `Request failed (${err.response.status})`;
    return new ApiError(msg, err.response.status, data?.error?.code, data?.error?.details);
  }
  return new ApiError("Something went wrong. Please try again.", 500);
}

export async function apiGet<T>(path: string): Promise<T> {
  try {
    const res = await http.get<{ data?: T }>(path);
    return (res.data?.data !== undefined ? res.data.data : res.data) as T;
  } catch (err) {
    throw normalizeError(err);
  }
}

export async function apiPost<T>(path: string, body?: unknown): Promise<T> {
  try {
    const res = await http.post<{ data?: T }>(path, body);
    return (res.data?.data !== undefined ? res.data.data : res.data) as T;
  } catch (err) {
    throw normalizeError(err);
  }
}

export async function apiPatch<T>(path: string, body?: unknown): Promise<T> {
  try {
    const res = await http.patch<{ data?: T }>(path, body);
    return (res.data?.data !== undefined ? res.data.data : res.data) as T;
  } catch (err) {
    throw normalizeError(err);
  }
}

export async function apiPut<T>(path: string, body?: unknown): Promise<T> {
  try {
    const res = await http.put<{ data?: T }>(path, body);
    return (res.data?.data !== undefined ? res.data.data : res.data) as T;
  } catch (err) {
    throw normalizeError(err);
  }
}

export async function apiDelete<T>(path: string): Promise<T> {
  try {
    const res = await http.delete<{ data?: T }>(path);
    return (res.data?.data !== undefined ? res.data.data : res.data) as T;
  } catch (err) {
    throw normalizeError(err);
  }
}

export async function apiUpload<T>(path: string, formData: FormData): Promise<T> {
  try {
    const res = await http.post<{ data?: T }>(path, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return (res.data?.data !== undefined ? res.data.data : res.data) as T;
  } catch (err) {
    throw normalizeError(err);
  }
}

import {
  ApiError,
  type PaginatedResult,
  type ProblemDetails,
} from "@/types/api";
import { getOrCreateGuestSessionToken, getStoredAuthToken } from "./session";

export const API_BASE_URL = (import.meta.env.VITE_API_URL ?? "")
  .trim()
  .replace(/\/+$/, "");

export type QueryParams = Record<
  string,
  string | number | boolean | null | undefined
>;

export interface RequestOptions {
  params?: QueryParams;
  body?: unknown;
  headers?: Record<string, string>;
  /** Envía X-Token-Sesion (ej. carrito invitado o login/registro para fusión automática). */
  includeGuestSession?: boolean;
  /** Omite el header Authorization aunque exista un token guardado. */
  skipAuth?: boolean;
  signal?: AbortSignal;
}

let unauthorizedListener: (() => void) | null = null;

export function setOnUnauthorizedHandler(handler: () => void): void {
  unauthorizedListener = handler;
}

function buildUrl(path: string, params?: QueryParams): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = API_BASE_URL
    ? new URL(`${API_BASE_URL}${normalizedPath}`)
    : new URL(normalizedPath, window.location.origin);

  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url.toString();
}

function extractErrorMessage(
  payload: ProblemDetails | null,
  fallbackStatus: number,
): string {
  if (!payload) {
    if (fallbackStatus === 401)
      return "Tu sesión expiró o no estás autenticado.";
    if (fallbackStatus === 403)
      return "No tenés permisos para realizar esta acción.";
    if (fallbackStatus === 404)
      return "El recurso solicitado no fue encontrado.";
    return `Error en la solicitud (HTTP ${fallbackStatus}).`;
  }

  if (typeof payload.mensaje === "string" && payload.mensaje.trim()) {
    return payload.mensaje.trim();
  }

  if (typeof payload.detail === "string" && payload.detail.trim()) {
    return payload.detail.trim();
  }

  if (payload.errors && typeof payload.errors === "object") {
    const firstFieldErrors = Object.values(payload.errors).find(
      (arr) => Array.isArray(arr) && arr.length > 0,
    );
    if (firstFieldErrors && firstFieldErrors[0]) {
      return firstFieldErrors[0];
    }
  }

  if (typeof payload.title === "string" && payload.title.trim()) {
    return payload.title.trim();
  }

  return `Error en la solicitud (HTTP ${fallbackStatus}).`;
}

async function rawRequest<T>(
  method: string,
  path: string,
  options: RequestOptions = {},
): Promise<{ data: T; headers: Headers }> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...options.headers,
  };

  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const token = options.skipAuth ? null : getStoredAuthToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  if (options.includeGuestSession) {
    headers["X-Token-Sesion"] = getOrCreateGuestSessionToken();
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, options.params), {
      method,
      headers,
      body:
        options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw err;
    }
    throw new ApiError(
      "No se pudo conectar con el servidor. Verificá que el Backend esté corriendo en " +
        (API_BASE_URL || "http://localhost:5287"),
      0,
    );
  }

  if (!response.ok) {
    let problem: ProblemDetails | null = null;
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("json")) {
      try {
        problem = (await response.json()) as ProblemDetails;
      } catch {
        problem = null;
      }
    }

    if (response.status === 401 && token && !options.skipAuth) {
      unauthorizedListener?.();
    }

    throw new ApiError(
      extractErrorMessage(problem, response.status),
      response.status,
      {
        title: problem?.title,
        fieldErrors: problem?.errors,
        traceId: problem?.traceId,
      },
    );
  }

  if (response.status === 204) {
    return { data: undefined as T, headers: response.headers };
  }

  const text = await response.text();
  const data = text ? (JSON.parse(text) as T) : (undefined as T);
  return { data, headers: response.headers };
}

export const http = {
  async get<T>(path: string, options?: RequestOptions): Promise<T> {
    const { data } = await rawRequest<T>("GET", path, options);
    return data;
  },

  async getPaginated<T>(
    path: string,
    page = 1,
    pageSize = 12,
    options?: RequestOptions,
  ): Promise<PaginatedResult<T>> {
    const mergedParams: QueryParams = {
      ...options?.params,
      page,
      pageSize,
    };
    const { data, headers } = await rawRequest<T[]>("GET", path, {
      ...options,
      params: mergedParams,
    });

    const items = Array.isArray(data) ? data : [];
    const headerTotal = headers.get("X-Total-Count");
    const parsedTotal =
      headerTotal !== null ? Number.parseInt(headerTotal, 10) : Number.NaN;
    const total =
      Number.isFinite(parsedTotal) && parsedTotal >= 0
        ? parsedTotal
        : items.length;
    const totalPages = Math.max(1, Math.ceil(total / Math.max(1, pageSize)));

    return {
      items,
      total,
      page,
      pageSize,
      totalPages,
    };
  },

  async post<T>(
    path: string,
    body?: unknown,
    options?: RequestOptions,
  ): Promise<T> {
    const { data } = await rawRequest<T>("POST", path, { ...options, body });
    return data;
  },

  async put<T>(
    path: string,
    body?: unknown,
    options?: RequestOptions,
  ): Promise<T> {
    const { data } = await rawRequest<T>("PUT", path, { ...options, body });
    return data;
  },

  async patch<T>(
    path: string,
    body?: unknown,
    options?: RequestOptions,
  ): Promise<T> {
    const { data } = await rawRequest<T>("PATCH", path, { ...options, body });
    return data;
  },

  async delete<T = void>(path: string, options?: RequestOptions): Promise<T> {
    const { data } = await rawRequest<T>("DELETE", path, options);
    return data;
  },
};

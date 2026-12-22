import type { AuthUsuario } from "@/types/auth";

const AUTH_TOKEN_KEY = "mp_auth_token";
const AUTH_EXPIRES_KEY = "mp_auth_expires";
const AUTH_USER_KEY = "mp_auth_user";
const GUEST_SESSION_KEY = "mp_guest_session_token";

function generateSessionToken(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `guest_${crypto.randomUUID()}`;
  }
  const randomPart = Math.random().toString(36).slice(2, 12);
  return `guest_${Date.now().toString(36)}_${randomPart}`;
}

/**
 * Obtiene o genera y persiste en localStorage el token de sesión de invitado (X-Token-Sesion).
 */
export function getOrCreateGuestSessionToken(): string {
  const existing = localStorage.getItem(GUEST_SESSION_KEY)?.trim();
  if (existing) return existing;

  const created = generateSessionToken();
  localStorage.setItem(GUEST_SESSION_KEY, created);
  return created;
}

export function rotateGuestSessionToken(): string {
  const created = generateSessionToken();
  localStorage.setItem(GUEST_SESSION_KEY, created);
  return created;
}

/**
 * Sincroniza el token de sesión invitado con el valor autoritativo devuelto por el backend al crear el carrito.
 */
export function setGuestSessionToken(token: string): void {
  const trimmed = token.trim();
  if (trimmed) {
    localStorage.setItem(GUEST_SESSION_KEY, trimmed);
  }
}

export function getStoredAuthToken(): string | null {
  const token = localStorage.getItem(AUTH_TOKEN_KEY)?.trim();
  if (!token) return null;

  const expiraEn = localStorage.getItem(AUTH_EXPIRES_KEY);
  if (expiraEn) {
    const expMs = Date.parse(expiraEn);
    if (!Number.isNaN(expMs) && expMs <= Date.now()) {
      clearStoredAuth();
      return null;
    }
  }

  return token;
}

export function getStoredAuthUser(): AuthUsuario | null {
  const raw = localStorage.getItem(AUTH_USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUsuario;
  } catch {
    localStorage.removeItem(AUTH_USER_KEY);
    return null;
  }
}

export function saveStoredAuth(
  token: string,
  expiraEn: string,
  user: AuthUsuario,
): void {
  localStorage.setItem(AUTH_TOKEN_KEY, token);
  localStorage.setItem(AUTH_EXPIRES_KEY, expiraEn);
  localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
}

export function updateStoredAuthUser(user: AuthUsuario): void {
  localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
}

export function clearStoredAuth(): void {
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem(AUTH_EXPIRES_KEY);
  localStorage.removeItem(AUTH_USER_KEY);
}

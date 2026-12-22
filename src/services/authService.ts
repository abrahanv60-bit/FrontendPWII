import type {
  AuthResponse,
  AuthUsuario,
  LoginRequest,
  RegisterRequest,
} from "@/types/auth";
import { http } from "./http";

export const authService = {
  /**
   * Inicia sesión y envía X-Token-Sesion para fusionar automáticamente el carrito invitado en el backend.
   */
  login(payload: LoginRequest): Promise<AuthResponse> {
    return http.post<AuthResponse>("/api/PedidosAuth/login", payload, {
      includeGuestSession: true,
      skipAuth: true,
    });
  },

  /**
   * Registra un comprador nuevo y envía X-Token-Sesion para fusionar su carrito invitado si existiera.
   */
  register(payload: RegisterRequest): Promise<AuthResponse> {
    return http.post<AuthResponse>("/api/PedidosAuth/register", payload, {
      includeGuestSession: true,
      skipAuth: true,
    });
  },

  /**
   * Consulta el perfil y roles vigentes del usuario autenticado.
   */
  me(): Promise<AuthUsuario> {
    return http.get<AuthUsuario>("/api/PedidosAuth/me");
  },
};

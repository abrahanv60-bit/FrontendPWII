import type {
  ActualizarEstadoPagoRequest,
  EmpresaAdmin,
  EstadoCuentaUsuario,
  EstadoVerificacionEmpresa,
  UsuarioAdmin,
} from "@/types/admin";
import type { MetodoPago, PagoResponse } from "@/types/checkout";
import { http } from "./http";

export const adminService = {
  getPagos(): Promise<PagoResponse[]> {
    return http.get<PagoResponse[]>("/api/Pagos");
  },

  getMetodosPago(): Promise<MetodoPago[]> {
    return http.get<MetodoPago[]>("/api/MetodosPago");
  },

  actualizarEstadoPago(
    pagoId: number,
    payload: ActualizarEstadoPagoRequest,
  ): Promise<PagoResponse> {
    return http.put<PagoResponse>(`/api/Pagos/${pagoId}/estado`, payload);
  },

  getEmpresas(): Promise<EmpresaAdmin[]> {
    return http.get<EmpresaAdmin[]>("/api/empresas");
  },

  cambiarVerificacionEmpresa(
    empresaId: number,
    estadoVerificacion: EstadoVerificacionEmpresa,
  ): Promise<EmpresaAdmin> {
    return http.patch<EmpresaAdmin>(`/api/empresas/${empresaId}/verificacion`, {
      estadoVerificacion,
    });
  },

  cambiarComisionEmpresa(
    empresaId: number,
    tasaComisionBase: number,
  ): Promise<EmpresaAdmin> {
    return http.patch<EmpresaAdmin>(`/api/empresas/${empresaId}/comision`, {
      tasaComisionBase,
    });
  },

  getUsuarios(): Promise<UsuarioAdmin[]> {
    return http.get<UsuarioAdmin[]>("/api/Usuarios");
  },

  cambiarEstadoUsuario(
    usuarioId: number,
    estado: EstadoCuentaUsuario,
  ): Promise<void> {
    return http.patch<void>(`/api/Usuarios/${usuarioId}/estado`, { estado });
  },
};

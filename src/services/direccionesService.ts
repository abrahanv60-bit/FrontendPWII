import type { Direccion, GuardarDireccionRequest } from "@/types/direccion";
import { http } from "./http";

export const direccionesService = {
  getMias(): Promise<Direccion[]> {
    return http.get<Direccion[]>("/api/Direcciones");
  },

  crear(payload: GuardarDireccionRequest): Promise<Direccion> {
    return http.post<Direccion>("/api/Direcciones", payload);
  },

  actualizar(
    direccionId: number,
    payload: GuardarDireccionRequest,
  ): Promise<Direccion> {
    return http.put<Direccion>(`/api/Direcciones/${direccionId}`, payload);
  },

  eliminar(direccionId: number): Promise<void> {
    return http.delete(`/api/Direcciones/${direccionId}`);
  },
};

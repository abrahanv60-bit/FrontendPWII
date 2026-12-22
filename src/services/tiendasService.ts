import type { Tienda } from "@/types/tienda";
import { http } from "./http";

export const tiendasService = {
  getTiendasActivas(): Promise<Tienda[]> {
    return http.get<Tienda[]>("/api/tiendas", {
      params: { estado: "ACTIVA" },
    });
  },

  getTiendaBySlug(slug: string): Promise<Tienda> {
    return http.get<Tienda>(
      `/api/tiendas/slug/${encodeURIComponent(slug.trim())}`,
    );
  },

  getTiendaById(id: number): Promise<Tienda> {
    return http.get<Tienda>(`/api/tiendas/${id}`);
  },
};

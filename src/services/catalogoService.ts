import type { PaginatedResult } from "@/types/api";
import type {
  CategoriaArbol,
  Marca,
  Producto,
  ProductosFiltro,
} from "@/types/catalogo";
import { http } from "./http";

export const catalogoService = {
  getCategoriasArbol(soloActivas = true): Promise<CategoriaArbol[]> {
    return http.get<CategoriaArbol[]>("/api/categorias/arbol", {
      params: { soloActivas },
    });
  },

  getMarcas(activa = true): Promise<Marca[]> {
    return http.get<Marca[]>("/api/marcas", {
      params: { activa },
    });
  },

  getProductos(
    filtro: ProductosFiltro = {},
  ): Promise<PaginatedResult<Producto>> {
    const page = filtro.page ?? 1;
    const pageSize = filtro.pageSize ?? 12;

    return http.getPaginated<Producto>("/api/productos", page, pageSize, {
      params: {
        q: filtro.q?.trim() || undefined,
        categoriaId: filtro.categoriaId,
        tiendaId: filtro.tiendaId,
        marcaId: filtro.marcaId,
        estado: filtro.estado ?? "PUBLICADO",
      },
    });
  },

  getProductoById(id: number): Promise<Producto> {
    return http.get<Producto>(`/api/productos/${id}`);
  },
};

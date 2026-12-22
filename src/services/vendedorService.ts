import type { PaginatedResult } from '@/types/api'
import type { Atributo, Producto, ProductoVariante } from '@/types/catalogo'
import type { PedidoEmpresaResponse } from '@/types/checkout'
import type {
  ActualizarEnvioRequest,
  CrearEnvioRequest,
  CrearSeguimientoRequest,
  Envio,
  SeguimientoEnvio,
} from '@/types/pedidos'
import type { Tienda } from '@/types/tienda'
import type {
  ActualizarProductoBaseRequest,
  Almacen,
  CrearMovimientoInventarioRequest,
  CrearProductoBaseRequest,
  CrearProductoCompletoInput,
  CrearPromocionRequest,
  InventarioItem,
  MovimientoInventario,
  Promocion,
} from '@/types/vendedor'
import { http } from './http'

export const vendedorService = {
  async getTiendasPorEmpresas(empresasIds: number[]): Promise<Tienda[]> {
    if (empresasIds.length === 0) return []
    const listas = await Promise.all(
      empresasIds.map((empresaId) =>
        http.get<Tienda[]>('/api/tiendas', { params: { empresaId } }),
      ),
    )
    const unicas = new Map<number, Tienda>()
    for (const tienda of listas.flat()) {
      unicas.set(tienda.tiendaId, tienda)
    }
    return [...unicas.values()]
  },

  getSubpedidosDeTienda(tiendaId: number): Promise<PedidoEmpresaResponse[]> {
    return http.get<PedidoEmpresaResponse[]>(`/api/PedidosEmpresas/tienda/${tiendaId}`)
  },

  getEnviosVendedor(): Promise<Envio[]> {
    return http.get<Envio[]>('/api/Envios')
  },

  crearEnvio(payload: CrearEnvioRequest): Promise<Envio> {
    return http.post<Envio>('/api/Envios', payload)
  },

  actualizarEnvio(envioId: number, payload: ActualizarEnvioRequest): Promise<Envio> {
    return http.put<Envio>(`/api/Envios/${envioId}`, payload)
  },

  getSeguimientosDeEnvio(envioId: number): Promise<SeguimientoEnvio[]> {
    return http.get<SeguimientoEnvio[]>(`/api/SeguimientoEnvios/envio/${envioId}`)
  },

  agregarSeguimiento(payload: CrearSeguimientoRequest): Promise<SeguimientoEnvio> {
    return http.post<SeguimientoEnvio>('/api/SeguimientoEnvios', payload)
  },

  getInventarios(almacenId?: number): Promise<InventarioItem[]> {
    return http.get<InventarioItem[]>('/api/inventarios', {
      params: { almacenId },
    })
  },

  registrarMovimiento(payload: CrearMovimientoInventarioRequest): Promise<MovimientoInventario> {
    return http.post<MovimientoInventario>('/api/movimientos-inventario', payload)
  },

  getAlmacenesEmpresa(empresaId: number): Promise<Almacen[]> {
    return http.get<Almacen[]>(`/api/empresas/${empresaId}/almacenes`)
  },

  getAtributos(): Promise<Atributo[]> {
    return http.get<Atributo[]>('/api/atributos')
  },

  getProductosDeTienda(tiendaId: number, page = 1, pageSize = 50): Promise<PaginatedResult<Producto>> {
    return http.getPaginated<Producto>('/api/productos', page, pageSize, {
      params: { tiendaId },
    })
  },

  actualizarProducto(productoId: number, payload: ActualizarProductoBaseRequest): Promise<Producto> {
    return http.put<Producto>(`/api/productos/${productoId}`, payload)
  },

  /**
   * Orquesta el alta completa de un producto listo para la venta:
   * 1) Producto base -> 2) Categorías -> 3) Imágenes -> 4) Variantes + Atributos -> 5) Inventario + Stock inicial
   */
  async crearProductoCompleto(input: CrearProductoCompletoInput): Promise<Producto> {
    const basePayload: CrearProductoBaseRequest = {
      tiendaId: input.tiendaId,
      marcaId: input.marcaId,
      nombre: input.nombre.trim(),
      slug: input.slug.trim().toLowerCase(),
      descripcionCorta: input.descripcionCorta.trim(),
      descripcionLarga: input.descripcionLarga?.trim() || null,
      tipoProducto: input.tipoProducto,
      estado: input.estado,
    }

    const creado = await http.post<Producto>('/api/productos', basePayload)
    const productoId = creado.productoId

    // Categoría principal (+ categoría padre si aplica para búsquedas jerárquicas)
    await http.post(`/api/productos/${productoId}/categorias`, {
      categoriaId: input.categoriaPrincipalId,
      esPrincipal: true,
    })

    if (
      input.categoriaPadreId &&
      input.categoriaPadreId !== input.categoriaPrincipalId
    ) {
      await http
        .post(`/api/productos/${productoId}/categorias`, {
          categoriaId: input.categoriaPadreId,
          esPrincipal: false,
        })
        .catch(() => undefined)
    }

    // Imágenes del producto
    const urlsLimpias = input.imagenesUrls.map((u) => u.trim()).filter(Boolean)
    for (let idx = 0; idx < urlsLimpias.length; idx++) {
      await http.post(`/api/productos/${productoId}/imagenes`, {
        varianteId: null,
        url: urlsLimpias[idx],
        textoAlternativo: `${input.nombre.trim()} - imagen ${idx + 1}`,
        orden: idx,
        esPortada: idx === 0,
      })
    }

    // Variantes, atributos e inventario inicial
    for (let idx = 0; idx < input.variantes.length; idx++) {
      const v = input.variantes[idx]!
      const varianteCreada = await http.post<ProductoVariante>('/api/productos-variantes', {
        productoId,
        sku: v.sku.trim(),
        codigoBarras: null,
        precio: v.precio,
        precioComparacion:
          v.precioComparacion && v.precioComparacion > 0 ? v.precioComparacion : null,
        pesoKg: v.pesoKg && v.pesoKg >= 0 ? v.pesoKg : null,
        esDefault: v.esDefault,
        activa: true,
      })

      for (const attr of v.atributos) {
        if (!attr.atributoId || !attr.valor.trim()) continue
        await http.post(`/api/productos-variantes/${varianteCreada.varianteId}/atributos`, {
          atributoId: attr.atributoId,
          valor: attr.valor.trim(),
        })
      }

      if (input.almacenId) {
        const inv = await http.post<InventarioItem>('/api/inventarios', {
          almacenId: input.almacenId,
          varianteId: varianteCreada.varianteId,
          stockMinimo: Math.max(0, v.stockMinimo),
        })

        if (v.stockInicial > 0) {
          await http.post<MovimientoInventario>('/api/movimientos-inventario', {
            inventarioId: inv.inventarioId,
            tipoMovimiento: 'ENTRADA',
            cantidad: v.stockInicial,
            motivo: `Stock inicial al crear ${input.nombre.trim()} (${v.sku.trim()})`,
          })
        }
      }
    }

    return http.get<Producto>(`/api/productos/${productoId}`)
  },

  getPromocionesDeTienda(tiendaId: number): Promise<Promocion[]> {
    return http.get<Promocion[]>('/api/Promociones', {
      params: { tiendaId },
    })
  },

  crearPromocion(payload: CrearPromocionRequest): Promise<Promocion> {
    return http.post<Promocion>('/api/Promociones', payload)
  },

  desactivarPromocion(promocionId: number): Promise<Promocion> {
    return http.patch<Promocion>(`/api/Promociones/${promocionId}/desactivar`)
  },
}

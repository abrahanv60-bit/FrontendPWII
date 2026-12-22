export interface CarritoDetalle {
  carritoDetalleId: number;
  varianteId: number;
  productoId: number;
  nombreProducto: string;
  productoSlug: string;
  sku: string;
  precioUnitario: number;
  precioComparacion: number | null;
  imagenUrl: string | null;
  tiendaId: number;
  nombreTienda: string;
  tiendaSlug: string;
  cantidad: number;
  subtotalLinea: number;
  stockDisponible: number;
  disponible: boolean;
  agregadoEn: string;
}

export interface Carrito {
  carritoId: number;
  usuarioId: number | null;
  tokenSesion: string | null;
  estado: "ACTIVO" | "CONVERTIDO" | "ABANDONADO" | string;
  totalItems: number;
  subtotal: number;
  creadoEn: string;
  actualizadoEn: string;
  detalles: CarritoDetalle[];
}

export interface CarritoGrupoTienda {
  tiendaId: number;
  nombreTienda: string;
  tiendaSlug: string;
  subtotalTienda: number;
  totalUnidades: number;
  items: CarritoDetalle[];
}

export interface AgregarDetalleCarritoRequest {
  varianteId: number;
  cantidad: number;
}

export interface ActualizarDetalleCarritoRequest {
  cantidad: number;
}

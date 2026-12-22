export interface WishlistItem {
  listaDeseoId: number;
  varianteId: number;
  productoId: number;
  nombreProducto: string;
  productoSlug: string;
  sku: string;
  precio: number;
  precioComparacion: number | null;
  imagenUrl: string | null;
  tiendaId: number;
  nombreTienda: string;
  tiendaSlug: string;
  stockDisponible: number;
  disponible: boolean;
  creadoEn: string;
}

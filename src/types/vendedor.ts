export interface Almacen {
  almacenId: number;
  empresaId: number;
  sucursalId: number | null;
  direccionId: number;
  nombre: string;
  codigoAlmacen: string;
  activo: boolean;
}

export interface InventarioItem {
  inventarioId: number;
  almacenId: number;
  varianteId: number;
  stockDisponible: number;
  stockReservado: number;
  stockMinimo: number;
  actualizadoEn: string;
}

export type TipoMovimientoInventario =
  | "ENTRADA"
  | "SALIDA"
  | "AJUSTE"
  | "DEVOLUCION"
  | "RESERVA"
  | "LIBERACION"
  | "DESPACHO";

export interface CrearMovimientoInventarioRequest {
  inventarioId: number;
  tipoMovimiento: TipoMovimientoInventario;
  cantidad: number;
  referenciaTipo?: string | null;
  referenciaId?: number | null;
  motivo?: string | null;
}

export interface MovimientoInventario {
  movimientoId: number;
  inventarioId: number;
  usuarioId: number | null;
  tipoMovimiento: string;
  cantidad: number;
  stockAnterior: number;
  stockNuevo: number;
  referenciaTipo: string | null;
  referenciaId: number | null;
  motivo: string | null;
  creadoEn: string;
}

export interface Promocion {
  promocionId: number;
  tiendaId: number | null;
  tiendaNombre: string | null;
  nombre: string;
  codigoCupon: string | null;
  tipoDescuento: "PORCENTAJE" | "MONTO_FIJO" | "ENVIO_GRATIS" | string;
  valorDescuento: number;
  montoMinimoCompra: number | null;
  fechaInicio: string;
  fechaFin: string;
  usosMaximos: number | null;
  usosActuales: number;
  activa: boolean;
  vigente: boolean;
}

export interface CrearPromocionRequest {
  tiendaId: number | null;
  nombre: string;
  codigoCupon?: string | null;
  tipoDescuento: "PORCENTAJE" | "MONTO_FIJO" | "ENVIO_GRATIS";
  valorDescuento: number;
  montoMinimoCompra?: number | null;
  fechaInicio: string;
  fechaFin: string;
  usosMaximos?: number | null;
  activa: boolean;
}

export interface CrearProductoBaseRequest {
  tiendaId: number;
  marcaId?: number | null;
  nombre: string;
  slug: string;
  descripcionCorta: string;
  descripcionLarga?: string | null;
  tipoProducto: "FISICO" | "DIGITAL" | "SERVICIO";
  estado: "BORRADOR" | "PUBLICADO" | "ARCHIVADO";
}

export interface ActualizarProductoBaseRequest {
  marcaId?: number | null;
  nombre: string;
  slug: string;
  descripcionCorta: string;
  descripcionLarga?: string | null;
  tipoProducto: "FISICO" | "DIGITAL" | "SERVICIO";
  estado: "BORRADOR" | "PUBLICADO" | "ARCHIVADO";
}

export interface NuevaVarianteAtributoInput {
  atributoId: number;
  valor: string;
}

export interface NuevaVarianteInput {
  sku: string;
  precio: number;
  precioComparacion?: number | null;
  pesoKg?: number | null;
  esDefault: boolean;
  stockInicial: number;
  stockMinimo: number;
  atributos: NuevaVarianteAtributoInput[];
}

export interface CrearProductoCompletoInput {
  tiendaId: number;
  marcaId: number | null;
  nombre: string;
  slug: string;
  descripcionCorta: string;
  descripcionLarga: string | null;
  tipoProducto: "FISICO" | "DIGITAL" | "SERVICIO";
  estado: "BORRADOR" | "PUBLICADO" | "ARCHIVADO";
  categoriaPrincipalId: number;
  categoriaPadreId?: number | null;
  imagenesUrls: string[];
  almacenId: number | null;
  variantes: NuevaVarianteInput[];
}

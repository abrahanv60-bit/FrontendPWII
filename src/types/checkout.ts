export interface ValidarCuponRequest {
  codigoCupon: string;
  subtotalCompra: number;
  costoEnvio: number;
  tiendaId?: number | null;
}

export interface ValidarCuponResponse {
  valido: boolean;
  promocionId: number;
  tiendaId: number | null;
  nombre: string;
  codigoCupon: string | null;
  tipoDescuento: "PORCENTAJE" | "MONTO_FIJO" | "ENVIO_GRATIS" | string;
  valorDescuento: number;
  descuentoCalculado: number;
}

export interface CheckoutTiendaOpcion {
  tiendaId: number;
  costoEnvio: number;
  promocionTiendaId?: number | null;
  codigoCuponTienda?: string | null;
}

export interface CheckoutRequest {
  direccionId?: number | null;
  direccionEnvio?: string | null;
  moneda: string;
  promocionId?: number | null;
  codigoCuponGlobal?: string | null;
  comentarioInicial?: string | null;
  opcionesPorTienda: CheckoutTiendaOpcion[];
}

export interface PedidoDetalleResponse {
  pedidoDetalleId: number;
  pedidoEmpresaId: number;
  varianteId: number;
  almacenId: number | null;
  nombreProducto: string;
  sku: string;
  cantidad: number;
  precioUnitario: number;
  descuentoLinea: number;
  impuestoLinea: number;
  subtotalLinea: number;
}

export interface HistorialPedidoResponse {
  historialId: number;
  pedidoId: number;
  pedidoEmpresaId: number | null;
  estadoAnteriorId: number | null;
  estadoAnteriorCodigo: string | null;
  estadoAnteriorNombre: string | null;
  estadoNuevoId: number;
  estadoNuevoCodigo: string;
  estadoNuevoNombre: string;
  usuarioCambioId: number | null;
  comentario: string | null;
  fechaCambio: string;
}

export interface PedidoEmpresaResponse {
  pedidoEmpresaId: number;
  pedidoId: number;
  tiendaId: number;
  tiendaNombre: string | null;
  tiendaSlug: string | null;
  estadoId: number;
  estadoCodigo: string;
  estadoNombre: string;
  promocionTiendaId: number | null;
  promocionTiendaCodigo: string | null;
  subtotal: number;
  descuento: number;
  costoEnvio: number;
  impuestos: number;
  totalSubpedido: number;
  porcentajeComisionAplicado: number;
  montoComision: number;
  montoNetoEmpresa: number;
  creadoEn: string;
  detalles: PedidoDetalleResponse[];
  historial: HistorialPedidoResponse[];
}

export interface PedidoResponse {
  pedidoId: number;
  numeroPedido: string;
  usuarioId: number;
  estadoId: number;
  estadoCodigo: string;
  estadoNombre: string;
  promocionId: number | null;
  promocionCodigo: string | null;
  direccionEnvio: string;
  moneda: string;
  subtotal: number;
  descuentoTotal: number;
  costoEnvioTotal: number;
  impuestosTotal: number;
  totalGeneral: number;
  creadoEn: string;
  subpedidos: PedidoEmpresaResponse[];
  historial: HistorialPedidoResponse[];
}

export interface MetodoPago {
  metodoPagoId: number;
  codigo: string;
  nombre: string;
  proveedor: string;
  activo: boolean;
}

export interface PagoCreateRequest {
  pedidoId: number;
  metodoPagoId: number;
  transaccionExternaId?: string | null;
  monto: number;
  moneda: string;
}

export interface PagoResponse {
  pagoId: number;
  pedidoId: number;
  metodoPagoId: number;
  transaccionExternaId: string | null;
  monto: number;
  moneda: string;
  estadoPago:
    | "PENDIENTE"
    | "AUTORIZADO"
    | "CAPTURADO"
    | "FALLIDO"
    | "REEMBOLSADO"
    | string;
  respuestaPasarela: string | null;
  fechaPago: string;
}

export type EstadoEnvio =
  | "PENDIENTE"
  | "ETIQUETA_CREADA"
  | "EN_TRANSITO"
  | "ENTREGADO"
  | "DEVUELTO"
  | string;

export interface Envio {
  envioId: number;
  pedidoEmpresaId: number;
  almacenOrigenId: number | null;
  transportadora: string;
  numeroGuia: string | null;
  urlRastreo: string | null;
  costoEnvio: number;
  estadoEnvio: EstadoEnvio;
  fechaDespacho: string | null;
  fechaEstimadaEntrega: string | null;
  fechaEntregaReal: string | null;
}

export interface CrearEnvioRequest {
  pedidoEmpresaId: number;
  almacenOrigenId?: number | null;
  transportadora: string;
  numeroGuia?: string | null;
  urlRastreo?: string | null;
  costoEnvio: number;
  fechaEstimadaEntrega?: string | null;
}

export interface ActualizarEnvioRequest {
  transportadora: string;
  numeroGuia?: string | null;
  urlRastreo?: string | null;
  costoEnvio: number;
  estadoEnvio: EstadoEnvio;
  fechaDespacho?: string | null;
  fechaEstimadaEntrega?: string | null;
  fechaEntregaReal?: string | null;
}

export interface SeguimientoEnvio {
  seguimientoId: number;
  envioId: number;
  estado: string;
  ubicacion: string | null;
  descripcion: string;
  fechaEvento: string;
}

export interface CrearSeguimientoRequest {
  envioId: number;
  estado: string;
  ubicacion?: string | null;
  descripcion: string;
}

export interface DireccionEnvioSnapshot {
  direccion_id?: number;
  alias?: string | null;
  pais_iso?: string;
  departamento_estado?: string;
  ciudad?: string;
  codigo_postal?: string;
  linea_direccion_1?: string;
  linea_direccion_2?: string | null;
  referencia?: string | null;
}

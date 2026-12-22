export type EstadoVerificacionEmpresa =
  | "PENDIENTE"
  | "VERIFICADA"
  | "RECHAZADA"
  | "BLOQUEADA";

export interface EmpresaAdmin {
  empresaId: number;
  razonSocial: string;
  nombreComercial: string;
  identificacionFiscal: string;
  emailCorporativo: string;
  telefonoCorporativo: string | null;
  estadoVerificacion: EstadoVerificacionEmpresa | string;
  tasaComisionBase: number;
  creadoEn: string;
}

export type EstadoCuentaUsuario = "ACTIVO" | "INACTIVO" | "SUSPENDIDO";

export interface UsuarioRolItem {
  usuarioId: number;
  rolId: number;
  nombreRol: string;
  ambito: string;
  asignadoEn: string;
}

export interface UsuarioAdmin {
  usuarioId: number;
  email: string;
  nombres: string;
  apellidos: string;
  telefono: string | null;
  estado: EstadoCuentaUsuario | string;
  emailVerificado: boolean;
  ultimoAcceso: string | null;
  creadoEn: string;
  actualizadoEn: string;
  roles: UsuarioRolItem[];
}

export interface ActualizarEstadoPagoRequest {
  estadoPago:
    | "PENDIENTE"
    | "AUTORIZADO"
    | "CAPTURADO"
    | "FALLIDO"
    | "REEMBOLSADO";
  respuestaPasarela?: string | null;
}

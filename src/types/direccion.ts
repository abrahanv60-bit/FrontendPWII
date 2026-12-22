export interface Direccion {
  direccionId: number;
  usuarioId: number | null;
  alias: string | null;
  paisIso: string;
  departamentoEstado: string;
  ciudad: string;
  codigoPostal: string;
  lineaDireccion1: string;
  lineaDireccion2: string | null;
  referencia: string | null;
  latitud: number | null;
  longitud: number | null;
  esPrincipal: boolean;
}

export interface GuardarDireccionRequest {
  alias?: string | null;
  paisIso: string;
  departamentoEstado: string;
  ciudad: string;
  codigoPostal: string;
  lineaDireccion1: string;
  lineaDireccion2?: string | null;
  referencia?: string | null;
  latitud?: number | null;
  longitud?: number | null;
  esPrincipal: boolean;
}

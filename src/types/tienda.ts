export interface Tienda {
  tiendaId: number;
  empresaId: number;
  sucursalPrincipalId: number | null;
  nombreTienda: string;
  slug: string;
  descripcion: string | null;
  logoUrl: string | null;
  bannerUrl: string | null;
  monedaDefecto: string;
  zonaHoraria: string;
  politicaDevoluciones: string | null;
  tiempoPreparacionHoras: number;
  calificacionPromedio: number;
  estado: "ACTIVA" | "PAUSADA" | "CERRADA" | string;
  creadoEn: string;
}

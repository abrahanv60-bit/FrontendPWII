import type {
  HistorialPedidoResponse,
  PagoResponse,
  PedidoResponse,
} from "@/types/checkout";
import type { Envio, SeguimientoEnvio } from "@/types/pedidos";
import { http } from "./http";

const ESTADOS_CANCELADOS = new Set(["CANCELADO", "ANULADO"]);
const ESTADOS_DESPACHADOS = new Set([
  "EN_TRANSITO",
  "ENVIADO",
  "DESPACHADO",
  "ENTREGADO",
  "COMPLETADO",
]);

export function puedeCancelarPedido(pedido: PedidoResponse): boolean {
  const globalUpper = pedido.estadoCodigo.trim().toUpperCase();
  if (
    ESTADOS_CANCELADOS.has(globalUpper) ||
    ESTADOS_DESPACHADOS.has(globalUpper)
  ) {
    return false;
  }

  return !pedido.subpedidos.some((sub) =>
    ESTADOS_DESPACHADOS.has(sub.estadoCodigo.trim().toUpperCase()),
  );
}

export const pedidosService = {
  getMisPedidos(usuarioId?: number): Promise<PedidoResponse[]> {
    return http.get<PedidoResponse[]>("/api/Pedidos", {
      params: usuarioId ? { usuarioId } : undefined,
    });
  },

  getPedidoById(pedidoId: number): Promise<PedidoResponse> {
    return http.get<PedidoResponse>(`/api/Pedidos/${pedidoId}`);
  },

  cancelarPedido(
    pedidoId: number,
    motivo?: string | null,
  ): Promise<PedidoResponse> {
    return http.post<PedidoResponse>(`/api/Pedidos/${pedidoId}/cancelar`, {
      motivo: motivo?.trim() || null,
    });
  },

  getHistorialPedido(pedidoId: number): Promise<HistorialPedidoResponse[]> {
    return http.get<HistorialPedidoResponse[]>(
      `/api/HistorialPedidos/pedido/${pedidoId}`,
    );
  },

  getPagosDePedido(pedidoId: number): Promise<PagoResponse[]> {
    return http.get<PagoResponse[]>(`/api/Pagos/pedido/${pedidoId}`);
  },

  getEnviosPorSubpedido(pedidoEmpresaId: number): Promise<Envio[]> {
    return http.get<Envio[]>(`/api/Envios/pedido-empresa/${pedidoEmpresaId}`);
  },

  getSeguimientoPorEnvio(envioId: number): Promise<SeguimientoEnvio[]> {
    return http.get<SeguimientoEnvio[]>(
      `/api/SeguimientoEnvios/envio/${envioId}`,
    );
  },
};

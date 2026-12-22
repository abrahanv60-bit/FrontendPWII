import type {
  CheckoutRequest,
  MetodoPago,
  PagoCreateRequest,
  PagoResponse,
  PedidoResponse,
  ValidarCuponRequest,
  ValidarCuponResponse,
} from "@/types/checkout";
import { http } from "./http";

export const checkoutService = {
  validarCupon(payload: ValidarCuponRequest): Promise<ValidarCuponResponse> {
    return http.post<ValidarCuponResponse>(
      "/api/Promociones/validar-cupon",
      payload,
    );
  },

  async getMetodosPagoActivos(): Promise<MetodoPago[]> {
    const todos = await http.get<MetodoPago[]>("/api/MetodosPago");
    return todos.filter((m) => m.activo);
  },

  ejecutarCheckout(payload: CheckoutRequest): Promise<PedidoResponse> {
    return http.post<PedidoResponse>("/api/Pedidos/checkout", payload);
  },

  registrarPago(payload: PagoCreateRequest): Promise<PagoResponse> {
    return http.post<PagoResponse>("/api/Pagos", payload);
  },
};

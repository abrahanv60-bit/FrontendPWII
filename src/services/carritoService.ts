import { ApiError } from "@/types/api";
import type {
  ActualizarDetalleCarritoRequest,
  AgregarDetalleCarritoRequest,
  Carrito,
} from "@/types/carrito";
import { http } from "./http";
import { getStoredAuthToken, setGuestSessionToken } from "./session";

function guestAwareOptions() {
  const hasJwt = Boolean(getStoredAuthToken());
  return {
    includeGuestSession: !hasJwt,
  };
}

function syncGuestTokenFromCart(cart: Carrito | null): Carrito | null {
  if (cart?.tokenSesion && !getStoredAuthToken()) {
    setGuestSessionToken(cart.tokenSesion);
  }
  return cart;
}

export const carritoService = {
  async getActual(): Promise<Carrito | null> {
    try {
      const cart = await http.get<Carrito>(
        "/api/carritos/actual",
        guestAwareOptions(),
      );
      return syncGuestTokenFromCart(cart);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        return null;
      }
      throw err;
    }
  },

  async agregarDetalle(
    payload: AgregarDetalleCarritoRequest,
  ): Promise<Carrito> {
    const cart = await http.post<Carrito>(
      "/api/carritos/actual/detalles",
      payload,
      guestAwareOptions(),
    );
    syncGuestTokenFromCart(cart);
    return cart;
  },

  async actualizarDetalle(
    detalleId: number,
    payload: ActualizarDetalleCarritoRequest,
  ): Promise<Carrito> {
    const cart = await http.put<Carrito>(
      `/api/carritos/actual/detalles/${detalleId}`,
      payload,
      guestAwareOptions(),
    );
    syncGuestTokenFromCart(cart);
    return cart;
  },

  async quitarDetalle(detalleId: number): Promise<void> {
    await http.delete(
      `/api/carritos/actual/detalles/${detalleId}`,
      guestAwareOptions(),
    );
  },

  async vaciarCarrito(): Promise<void> {
    try {
      await http.delete("/api/carritos/actual", guestAwareOptions());
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) return;
      throw err;
    }
  },
};

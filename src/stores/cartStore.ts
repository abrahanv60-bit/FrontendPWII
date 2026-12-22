import { computed, ref } from "vue";
import { defineStore } from "pinia";
import { carritoService } from "@/services/carritoService";
import {
  rotateGuestSessionToken,
  getStoredAuthToken,
} from "@/services/session";
import type {
  Carrito,
  CarritoDetalle,
  CarritoGrupoTienda,
} from "@/types/carrito";

export const useCartStore = defineStore("cart", () => {
  const cart = ref<Carrito | null>(null);
  const loading = ref(false);
  const mutating = ref(false);
  const loadedOnce = ref(false);

  const detalles = computed<CarritoDetalle[]>(() => cart.value?.detalles ?? []);

  const totalItems = computed(() => cart.value?.totalItems ?? 0);

  const subtotal = computed(() => cart.value?.subtotal ?? 0);

  const isEmpty = computed(() => detalles.value.length === 0);

  const hasUnavailableItems = computed(() =>
    detalles.value.some((d) => !d.disponible),
  );

  const gruposPorTienda = computed<CarritoGrupoTienda[]>(() => {
    const mapa = new Map<number, CarritoGrupoTienda>();

    for (const item of detalles.value) {
      let grupo = mapa.get(item.tiendaId);
      if (!grupo) {
        grupo = {
          tiendaId: item.tiendaId,
          nombreTienda: item.nombreTienda,
          tiendaSlug: item.tiendaSlug,
          subtotalTienda: 0,
          totalUnidades: 0,
          items: [],
        };
        mapa.set(item.tiendaId, grupo);
      }
      grupo.items.push(item);
      grupo.totalUnidades += item.cantidad;
      grupo.subtotalTienda =
        Math.round((grupo.subtotalTienda + item.subtotalLinea) * 100) / 100;
    }

    return [...mapa.values()];
  });

  function cantidadEnCarrito(varianteId: number): number {
    return (
      detalles.value.find((d) => d.varianteId === varianteId)?.cantidad ?? 0
    );
  }

  async function fetchCart(): Promise<Carrito | null> {
    loading.value = true;
    try {
      cart.value = await carritoService.getActual();
      loadedOnce.value = true;
      return cart.value;
    } finally {
      loading.value = false;
    }
  }

  async function addItem(varianteId: number, cantidad = 1): Promise<Carrito> {
    mutating.value = true;
    try {
      const updated = await carritoService.agregarDetalle({
        varianteId,
        cantidad,
      });
      cart.value = updated;
      loadedOnce.value = true;
      return updated;
    } finally {
      mutating.value = false;
    }
  }

  async function updateQuantity(
    detalleId: number,
    cantidad: number,
  ): Promise<void> {
    if (cantidad <= 0) {
      await removeItem(detalleId);
      return;
    }
    mutating.value = true;
    try {
      cart.value = await carritoService.actualizarDetalle(detalleId, {
        cantidad,
      });
    } finally {
      mutating.value = false;
    }
  }

  async function removeItem(detalleId: number): Promise<void> {
    mutating.value = true;
    try {
      await carritoService.quitarDetalle(detalleId);
      cart.value = await carritoService.getActual();
    } finally {
      mutating.value = false;
    }
  }

  async function clearCart(): Promise<void> {
    mutating.value = true;
    try {
      await carritoService.vaciarCarrito();
      cart.value = null;
      if (!getStoredAuthToken()) {
        rotateGuestSessionToken();
      }
    } finally {
      mutating.value = false;
    }
  }

  function reset(): void {
    cart.value = null;
    loadedOnce.value = false;
  }

  return {
    cart,
    loading,
    mutating,
    loadedOnce,
    detalles,
    totalItems,
    subtotal,
    isEmpty,
    hasUnavailableItems,
    gruposPorTienda,
    cantidadEnCarrito,
    fetchCart,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    reset,
  };
});

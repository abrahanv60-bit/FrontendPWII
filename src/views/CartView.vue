<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import {
  ShoppingCart,
  Store,
  Trash2,
  Minus,
  Plus,
  ArrowRight,
  ImageOff,
  AlertTriangle,
  Tag,
} from "lucide-vue-next";
import EmptyState from "@/components/common/EmptyState.vue";
import { useCartStore } from "@/stores/cartStore";
import { useAuthStore } from "@/stores/authStore";
import { useToastStore } from "@/stores/toastStore";
import { ApiError } from "@/types/api";
import type { CarritoDetalle } from "@/types/carrito";
import { formatMoney } from "@/utils/format";

const router = useRouter();
const cartStore = useCartStore();
const authStore = useAuthStore();
const toast = useToastStore();

const busyItemId = ref<number | null>(null);
const clearing = ref(false);

onMounted(() => {
  cartStore.fetchCart().catch(() => undefined);
});

async function cambiarCantidad(item: CarritoDetalle, nuevaCantidad: number) {
  if (nuevaCantidad < 1) return;
  if (nuevaCantidad > item.stockDisponible) {
    toast.warning(
      "Stock máximo alcanzado",
      `Solo hay ${item.stockDisponible} unidades disponibles de ${item.nombreProducto}.`,
    );
    return;
  }

  busyItemId.value = item.carritoDetalleId;
  try {
    await cartStore.updateQuantity(item.carritoDetalleId, nuevaCantidad);
  } catch (err) {
    toast.error(
      "No se pudo actualizar",
      err instanceof ApiError ? err.message : "Intentá nuevamente.",
    );
  } finally {
    busyItemId.value = null;
  }
}

async function eliminarItem(item: CarritoDetalle) {
  busyItemId.value = item.carritoDetalleId;
  try {
    await cartStore.removeItem(item.carritoDetalleId);
    toast.info(
      "Producto eliminado",
      `${item.nombreProducto} fue quitado del carrito.`,
    );
  } catch (err) {
    toast.error(
      "No se pudo quitar el producto",
      err instanceof ApiError ? err.message : "Intentá nuevamente.",
    );
  } finally {
    busyItemId.value = null;
  }
}

async function vaciarCarrito() {
  clearing.value = true;
  try {
    await cartStore.clearCart();
    toast.info(
      "Carrito vaciado",
      "Se quitaron todos los productos del carrito.",
    );
  } catch (err) {
    toast.error(
      "No se pudo vaciar el carrito",
      err instanceof ApiError ? err.message : "Intentá nuevamente.",
    );
  } finally {
    clearing.value = false;
  }
}

function irAlCheckout() {
  if (cartStore.hasUnavailableItems) {
    toast.warning(
      "Revisá tu carrito",
      "Algunos productos superan el stock disponible o ya no están activos.",
    );
    return;
  }

  if (!authStore.isAuthenticated) {
    toast.info(
      "Iniciá sesión para finalizar tu compra",
      "Tu carrito actual se fusionará automáticamente con tu cuenta.",
    );
    router.push({ path: "/login", query: { redirect: "/checkout" } });
    return;
  }

  router.push("/checkout");
}
</script>

<template>
  <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-extrabold text-slate-900">
          Carrito de compras
        </h1>
        <p class="mt-1 text-sm text-slate-500">
          {{
            cartStore.totalItems > 0
              ? `${cartStore.totalItems} unidad${cartStore.totalItems === 1 ? "" : "es"} en ${cartStore.gruposPorTienda.length} tienda${cartStore.gruposPorTienda.length === 1 ? "" : "s"}`
              : "Revisá los productos antes de pasar al checkout"
          }}
        </p>
      </div>

      <button
        v-if="!cartStore.isEmpty"
        type="button"
        :disabled="clearing || cartStore.mutating"
        class="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
        @click="vaciarCarrito"
      >
        <Trash2 class="h-4 w-4" />
        {{ clearing ? "Vaciando..." : "Vaciar carrito" }}
      </button>
    </div>

    <div
      v-if="cartStore.loading && !cartStore.loadedOnce"
      class="mt-8 space-y-4"
    >
      <div
        v-for="n in 2"
        :key="n"
        class="h-40 animate-pulse rounded-2xl bg-slate-200"
      />
    </div>

    <div v-else-if="cartStore.isEmpty" class="mt-8">
      <EmptyState
        title="Tu carrito está vacío"
        description="Explorá nuestras tiendas verificadas y agregá tus productos favoritos."
        action-label="Explorar catálogo"
        @action="router.push('/productos')"
      >
        <template #icon><ShoppingCart class="h-6 w-6" /></template>
      </EmptyState>
    </div>

    <div v-else class="mt-8 grid gap-8 lg:grid-cols-3">
      <!-- Lista agrupada por tienda -->
      <div class="space-y-6 lg:col-span-2">
        <div
          v-if="cartStore.hasUnavailableItems"
          class="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800"
        >
          <AlertTriangle class="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <p class="font-bold">
              Hay ítems con stock insuficiente o no disponibles
            </p>
            <p class="mt-0.5">
              Ajustá las cantidades o quitá los ítems marcados antes de
              confirmar el pedido.
            </p>
          </div>
        </div>

        <section
          v-for="grupo in cartStore.gruposPorTienda"
          :key="grupo.tiendaId"
          class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
        >
          <!-- Encabezado de tienda -->
          <div
            class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-5 py-3.5"
          >
            <RouterLink
              :to="`/tiendas/${grupo.tiendaSlug}`"
              class="inline-flex items-center gap-2 text-sm font-bold text-slate-900 hover:text-indigo-600"
            >
              <Store class="h-4 w-4 text-indigo-600" />
              {{ grupo.nombreTienda }}
            </RouterLink>
            <span class="text-xs font-medium text-slate-500">
              Subtotal tienda:
              <strong class="text-slate-900">{{
                formatMoney(grupo.subtotalTienda)
              }}</strong>
            </span>
          </div>

          <!-- Ítems de la tienda -->
          <ul class="divide-y divide-slate-100">
            <li
              v-for="item in grupo.items"
              :key="item.carritoDetalleId"
              class="flex flex-col gap-4 p-5 sm:flex-row sm:items-center"
            >
              <RouterLink
                :to="`/productos/${item.productoId}`"
                class="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
              >
                <img
                  v-if="item.imagenUrl"
                  :src="item.imagenUrl"
                  :alt="item.nombreProducto"
                  class="h-full w-full object-cover"
                />
                <div
                  v-else
                  class="flex h-full w-full items-center justify-center text-slate-300"
                >
                  <ImageOff class="h-6 w-6" />
                </div>
              </RouterLink>

              <div class="min-w-0 flex-1">
                <RouterLink
                  :to="`/productos/${item.productoId}`"
                  class="line-clamp-1 text-sm font-bold text-slate-900 hover:text-indigo-600"
                >
                  {{ item.nombreProducto }}
                </RouterLink>
                <p class="mt-0.5 font-mono text-xs text-slate-500">
                  SKU: {{ item.sku }}
                </p>

                <div class="mt-1.5 flex flex-wrap items-center gap-2">
                  <span class="text-sm font-semibold text-slate-800">
                    {{ formatMoney(item.precioUnitario) }}
                  </span>
                  <span
                    v-if="
                      item.precioComparacion &&
                      item.precioComparacion > item.precioUnitario
                    "
                    class="text-xs text-slate-400 line-through"
                  >
                    {{ formatMoney(item.precioComparacion) }}
                  </span>
                  <span
                    class="rounded-md px-2 py-0.5 text-[11px] font-semibold"
                    :class="
                      item.disponible
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-rose-50 text-rose-700'
                    "
                  >
                    {{
                      item.disponible
                        ? `${item.stockDisponible} disponibles`
                        : `Stock insuficiente (${item.stockDisponible} disp.)`
                    }}
                  </span>
                </div>
              </div>

              <!-- Controles de cantidad y subtotal de línea -->
              <div
                class="flex items-center justify-between gap-4 sm:justify-end"
              >
                <div
                  class="inline-flex items-center rounded-xl border border-slate-200 bg-white"
                >
                  <button
                    type="button"
                    :disabled="
                      item.cantidad <= 1 || busyItemId === item.carritoDetalleId
                    "
                    class="p-2 text-slate-600 transition hover:text-indigo-600 disabled:opacity-35"
                    aria-label="Disminuir cantidad"
                    @click="cambiarCantidad(item, item.cantidad - 1)"
                  >
                    <Minus class="h-3.5 w-3.5" />
                  </button>
                  <span
                    class="w-9 text-center text-xs font-bold text-slate-900"
                  >
                    {{ item.cantidad }}
                  </span>
                  <button
                    type="button"
                    :disabled="
                      item.cantidad >= item.stockDisponible ||
                      busyItemId === item.carritoDetalleId
                    "
                    class="p-2 text-slate-600 transition hover:text-indigo-600 disabled:opacity-35"
                    aria-label="Aumentar cantidad"
                    @click="cambiarCantidad(item, item.cantidad + 1)"
                  >
                    <Plus class="h-3.5 w-3.5" />
                  </button>
                </div>

                <div class="min-w-[92px] text-right">
                  <p class="text-sm font-extrabold text-slate-900">
                    {{ formatMoney(item.subtotalLinea) }}
                  </p>
                </div>

                <button
                  type="button"
                  :disabled="busyItemId === item.carritoDetalleId"
                  class="rounded-xl p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                  aria-label="Quitar del carrito"
                  @click="eliminarItem(item)"
                >
                  <Trash2 class="h-4 w-4" />
                </button>
              </div>
            </li>
          </ul>
        </section>
      </div>

      <!-- Resumen lateral -->
      <aside class="lg:col-span-1">
        <div
          class="sticky top-24 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <h2 class="text-base font-bold text-slate-900">Resumen de compra</h2>

          <div class="mt-4 space-y-2.5 text-sm">
            <div
              v-for="grupo in cartStore.gruposPorTienda"
              :key="grupo.tiendaId"
              class="flex items-center justify-between text-xs text-slate-600"
            >
              <span class="truncate pr-2"
                >{{ grupo.nombreTienda }} ({{ grupo.totalUnidades }})</span
              >
              <span class="font-semibold text-slate-800">{{
                formatMoney(grupo.subtotalTienda)
              }}</span>
            </div>

            <div
              class="flex items-center justify-between border-t border-slate-100 pt-3 text-slate-600"
            >
              <span>Subtotal productos</span>
              <span class="font-semibold text-slate-900">{{
                formatMoney(cartStore.subtotal)
              }}</span>
            </div>

            <div
              class="flex items-center justify-between text-xs text-slate-500"
            >
              <span>Envío y cupones</span>
              <span>Se calculan en el checkout</span>
            </div>

            <div
              class="flex items-center justify-between border-t border-slate-200 pt-3 text-base font-extrabold text-slate-900"
            >
              <span>Total estimado</span>
              <span>{{ formatMoney(cartStore.subtotal) }}</span>
            </div>
          </div>

          <div
            class="mt-4 flex items-center gap-2 rounded-xl bg-indigo-50/70 px-3 py-2 text-xs text-indigo-700"
          >
            <Tag class="h-3.5 w-3.5 shrink-0" />
            <span
              >Podés aplicar cupones por tienda o globales en el siguiente
              paso.</span
            >
          </div>

          <button
            type="button"
            :disabled="cartStore.hasUnavailableItems || cartStore.mutating"
            class="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            @click="irAlCheckout"
          >
            <span>Ir al Checkout</span>
            <ArrowRight class="h-4 w-4" />
          </button>

          <RouterLink
            to="/productos"
            class="mt-3 block text-center text-xs font-semibold text-slate-600 hover:text-indigo-600"
          >
            Continuar comprando
          </RouterLink>
        </div>
      </aside>
    </div>
  </div>
</template>

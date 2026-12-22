<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { Heart, ShoppingCart, Trash2, Store, ImageOff } from "lucide-vue-next";
import EmptyState from "@/components/common/EmptyState.vue";
import StockBadge from "@/components/catalog/StockBadge.vue";
import { useWishlistStore } from "@/stores/wishlistStore";
import { useCartStore } from "@/stores/cartStore";
import { useToastStore } from "@/stores/toastStore";
import type { WishlistItem } from "@/types/wishlist";
import { ApiError } from "@/types/api";
import { formatMoney } from "@/utils/format";

const router = useRouter();
const wishlistStore = useWishlistStore();
const cartStore = useCartStore();
const toast = useToastStore();

const movingVarianteId = ref<number | null>(null);

onMounted(() => {
  wishlistStore.fetchWishlist();
});

async function pasarAlCarrito(item: WishlistItem) {
  const enCarrito = cartStore.cantidadEnCarrito(item.varianteId);
  if (item.stockDisponible <= enCarrito) {
    toast.warning(
      "Sin stock adicional",
      `Ya tenés el máximo disponible (${item.stockDisponible}) en tu carrito.`,
    );
    return;
  }

  movingVarianteId.value = item.varianteId;
  try {
    await cartStore.addItem(item.varianteId, 1);
    await wishlistStore.remove(item.varianteId);
    toast.success(
      "Movido al carrito",
      `${item.nombreProducto} se agregó a tu carrito.`,
    );
  } catch (err) {
    toast.error(
      "No se pudo mover al carrito",
      err instanceof ApiError ? err.message : "Intentá nuevamente.",
    );
  } finally {
    movingVarianteId.value = null;
  }
}

async function quitarDeLista(item: WishlistItem) {
  try {
    await wishlistStore.remove(item.varianteId);
    toast.info(
      "Quitado de favoritos",
      `${item.nombreProducto} fue eliminado de tu lista.`,
    );
  } catch (err) {
    toast.error(
      "No se pudo quitar",
      err instanceof ApiError ? err.message : "Intentá nuevamente.",
    );
  }
}
</script>

<template>
  <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
    <div>
      <h1 class="text-2xl font-extrabold text-slate-900">Mi lista de deseos</h1>
      <p class="mt-1 text-sm text-slate-500">
        Guardá tus productos favoritos y pasalos al carrito cuando quieras
      </p>
    </div>

    <div
      v-if="wishlistStore.loading && wishlistStore.items.length === 0"
      class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      <div
        v-for="n in 3"
        :key="n"
        class="h-44 animate-pulse rounded-2xl bg-slate-200"
      />
    </div>

    <div v-else-if="wishlistStore.items.length === 0" class="mt-8">
      <EmptyState
        title="Tu lista de deseos está vacía"
        description="Tocá el ícono de corazón en cualquier producto para guardarlo aquí."
        action-label="Descubrir productos"
        @action="router.push('/productos')"
      >
        <template #icon><Heart class="h-6 w-6" /></template>
      </EmptyState>
    </div>

    <div
      v-else
      class="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
    >
      <div
        v-for="item in wishlistStore.items"
        :key="item.listaDeseoId"
        class="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:border-indigo-200"
      >
        <div class="flex gap-4 p-4">
          <RouterLink
            :to="`/productos/${item.productoId}`"
            class="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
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
              <ImageOff class="h-7 w-7" />
            </div>
          </RouterLink>

          <div class="min-w-0 flex-1">
            <RouterLink
              :to="`/tiendas/${item.tiendaSlug}`"
              class="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-indigo-600"
            >
              <Store class="h-3 w-3" />
              <span class="truncate">{{ item.nombreTienda }}</span>
            </RouterLink>
            <RouterLink
              :to="`/productos/${item.productoId}`"
              class="mt-0.5 line-clamp-2 block text-sm font-bold text-slate-900 hover:text-indigo-600"
            >
              {{ item.nombreProducto }}
            </RouterLink>
            <p class="mt-0.5 font-mono text-[11px] text-slate-400">
              SKU: {{ item.sku }}
            </p>

            <div class="mt-2 flex flex-wrap items-baseline gap-2">
              <span class="text-base font-extrabold text-slate-900">{{
                formatMoney(item.precio)
              }}</span>
              <span
                v-if="
                  item.precioComparacion && item.precioComparacion > item.precio
                "
                class="text-xs text-slate-400 line-through"
              >
                {{ formatMoney(item.precioComparacion) }}
              </span>
            </div>
          </div>
        </div>

        <div
          class="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-3"
        >
          <StockBadge :stock="item.stockDisponible" />

          <div class="flex items-center gap-2">
            <button
              type="button"
              :disabled="wishlistStore.isPending(item.varianteId)"
              class="rounded-xl border border-slate-200 bg-white p-2 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
              aria-label="Eliminar de lista de deseos"
              @click="quitarDeLista(item)"
            >
              <Trash2 class="h-4 w-4" />
            </button>

            <button
              type="button"
              :disabled="
                !item.disponible || movingVarianteId === item.varianteId
              "
              class="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              @click="pasarAlCarrito(item)"
            >
              <ShoppingCart class="h-3.5 w-3.5" />
              {{
                movingVarianteId === item.varianteId
                  ? "Moviendo..."
                  : "Pasar al carrito"
              }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

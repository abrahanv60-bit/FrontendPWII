<script setup lang="ts">
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { Store, ImageOff, Heart } from "lucide-vue-next";
import type { Producto } from "@/types/catalogo";
import { formatPriceRange } from "@/utils/format";
import { useAuthStore } from "@/stores/authStore";
import { useWishlistStore } from "@/stores/wishlistStore";
import { useToastStore } from "@/stores/toastStore";
import { ApiError } from "@/types/api";
import StockBadge from "./StockBadge.vue";

const props = defineProps<{ producto: Producto }>();

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();
const wishlistStore = useWishlistStore();
const toast = useToastStore();

const precio = computed(() =>
  formatPriceRange(props.producto.precioDesde, props.producto.precioHasta),
);

const variantePrincipal = computed(
  () =>
    props.producto.variantes.find(
      (v) => v.varianteId === props.producto.varianteDefaultId,
    ) ??
    props.producto.variantes[0] ??
    null,
);

const precioComparacion = computed(() => {
  const def = variantePrincipal.value;
  return def?.precioComparacion && def.precioComparacion > def.precio
    ? def.precioComparacion
    : null;
});

const esFavorito = computed(() =>
  wishlistStore.isInWishlist(variantePrincipal.value?.varianteId),
);
const cargandoFavorito = computed(() =>
  wishlistStore.isPending(variantePrincipal.value?.varianteId),
);

async function toggleFavorito() {
  const vid = variantePrincipal.value?.varianteId;
  if (!vid) return;

  if (!authStore.isAuthenticated) {
    toast.info(
      "Iniciá sesión",
      "Ingresá con tu cuenta para guardar productos en tu lista de deseos.",
    );
    router.push({ path: "/login", query: { redirect: route.fullPath } });
    return;
  }

  try {
    const agregado = await wishlistStore.toggle(vid);
    if (agregado) {
      toast.success("Guardado en favoritos", props.producto.nombre);
    } else {
      toast.info("Quitado de favoritos", props.producto.nombre);
    }
  } catch (err) {
    toast.error(
      "No se pudo actualizar favoritos",
      err instanceof ApiError ? err.message : "Intentá nuevamente.",
    );
  }
}
</script>

<template>
  <RouterLink
    :to="`/productos/${producto.productoId}`"
    class="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-lg"
  >
    <div class="relative aspect-square overflow-hidden bg-slate-100">
      <img
        v-if="producto.imagenPortadaUrl"
        :src="producto.imagenPortadaUrl"
        :alt="producto.nombre"
        loading="lazy"
        class="h-full w-full object-cover transition duration-300 group-hover:scale-105"
      />
      <div
        v-else
        class="flex h-full w-full items-center justify-center text-slate-300"
      >
        <ImageOff class="h-10 w-10" />
      </div>
      <span
        v-if="precioComparacion"
        class="absolute top-3 left-3 rounded-lg bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white"
      >
        OFERTA
      </span>

      <button
        v-if="variantePrincipal"
        type="button"
        :disabled="cargandoFavorito"
        class="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 shadow-sm backdrop-blur-xs transition hover:scale-105 disabled:opacity-50"
        :class="
          esFavorito ? 'text-rose-600' : 'text-slate-500 hover:text-rose-600'
        "
        :aria-label="
          esFavorito ? 'Quitar de lista de deseos' : 'Agregar a lista de deseos'
        "
        @click.prevent.stop="toggleFavorito"
      >
        <Heart class="h-4 w-4" :class="esFavorito ? 'fill-rose-600' : ''" />
      </button>
    </div>

    <div class="flex flex-1 flex-col p-4">
      <p class="flex items-center gap-1 text-[11px] font-medium text-slate-500">
        <Store class="h-3 w-3" />
        <span class="truncate">{{ producto.tiendaNombre ?? "Tienda" }}</span>
        <span v-if="producto.marcaNombre" class="truncate text-slate-400"
          >· {{ producto.marcaNombre }}</span
        >
      </p>
      <h3
        class="mt-1 line-clamp-2 text-sm font-semibold text-slate-900 group-hover:text-indigo-700"
      >
        {{ producto.nombre }}
      </h3>

      <div class="mt-auto pt-3">
        <div class="flex items-baseline gap-2">
          <span class="text-base font-bold text-slate-900">{{ precio }}</span>
        </div>
        <div class="mt-2 flex items-center justify-between">
          <StockBadge :stock="producto.stockTotalDisponible" />
          <span class="text-[11px] text-slate-400"
            >{{ producto.variantes.length }} variantes</span
          >
        </div>
      </div>
    </div>
  </RouterLink>
</template>

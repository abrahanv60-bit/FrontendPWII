<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  ShoppingCart,
  Store,
  Minus,
  Plus,
  ChevronRight,
  Package,
  Tag,
  Heart,
} from "lucide-vue-next";
import ProductGallery from "@/components/catalog/ProductGallery.vue";
import VariantSelector from "@/components/catalog/VariantSelector.vue";
import StockBadge from "@/components/catalog/StockBadge.vue";
import EmptyState from "@/components/common/EmptyState.vue";
import { catalogoService } from "@/services/catalogoService";
import { useAuthStore } from "@/stores/authStore";
import { useCartStore } from "@/stores/cartStore";
import { useWishlistStore } from "@/stores/wishlistStore";
import { useToastStore } from "@/stores/toastStore";
import type { Producto } from "@/types/catalogo";
import { ApiError } from "@/types/api";
import { calcularPorcentajeDescuento, formatMoney } from "@/utils/format";

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const cartStore = useCartStore();
const wishlistStore = useWishlistStore();
const toast = useToastStore();

const producto = ref<Producto | null>(null);
const loading = ref(true);
const error = ref<string | null>(null);
const varianteId = ref<number | null>(null);
const cantidad = ref(1);
const addingToCart = ref(false);

const variante = computed(
  () =>
    producto.value?.variantes.find((v) => v.varianteId === varianteId.value) ??
    producto.value?.variantes[0] ??
    null,
);

const descuento = computed(() =>
  variante.value
    ? calcularPorcentajeDescuento(
        variante.value.precio,
        variante.value.precioComparacion,
      )
    : null,
);

const stockTotalVariante = computed(() => variante.value?.stockDisponible ?? 0);

const cantidadYaEnCarrito = computed(() =>
  variante.value ? cartStore.cantidadEnCarrito(variante.value.varianteId) : 0,
);

const stockRestanteParaAgregar = computed(() =>
  Math.max(0, stockTotalVariante.value - cantidadYaEnCarrito.value),
);

const esFavorito = computed(() =>
  wishlistStore.isInWishlist(variante.value?.varianteId),
);

const categoriaPrincipal = computed(
  () =>
    producto.value?.categorias.find((c) => c.esPrincipal) ??
    producto.value?.categorias[0],
);

watch([variante, stockRestanteParaAgregar], () => {
  cantidad.value =
    stockRestanteParaAgregar.value > 0
      ? Math.min(Math.max(1, cantidad.value), stockRestanteParaAgregar.value)
      : 1;
});

async function cargar(id: number) {
  loading.value = true;
  error.value = null;
  producto.value = null;
  try {
    const p = await catalogoService.getProductoById(id);
    producto.value = p;
    varianteId.value =
      p.varianteDefaultId ?? p.variantes[0]?.varianteId ?? null;
    cantidad.value = 1;
  } catch (err) {
    error.value =
      err instanceof ApiError && err.status === 404
        ? "El producto que buscás no existe o fue retirado."
        : err instanceof ApiError
          ? err.message
          : "No se pudo cargar el producto.";
  } finally {
    loading.value = false;
  }
}

watch(
  () => route.params.id,
  (id) => {
    const n = Number(id);
    if (Number.isFinite(n) && n > 0) cargar(n);
    else {
      loading.value = false;
      error.value = "Identificador de producto inválido.";
    }
  },
  { immediate: true },
);

function cambiarCantidad(delta: number) {
  const next = cantidad.value + delta;
  if (next >= 1 && next <= stockRestanteParaAgregar.value)
    cantidad.value = next;
}

async function agregarAlCarrito() {
  if (!producto.value || !variante.value) return;
  if (stockRestanteParaAgregar.value <= 0) {
    toast.warning(
      "Límite de stock alcanzado",
      `Ya tenés las ${stockTotalVariante.value} unidades disponibles en tu carrito.`,
    );
    return;
  }

  const unidades = Math.min(cantidad.value, stockRestanteParaAgregar.value);
  addingToCart.value = true;
  try {
    await cartStore.addItem(variante.value.varianteId, unidades);
    toast.success(
      "Agregado al carrito",
      `${unidades} × ${producto.value.nombre} (${variante.value.sku})`,
    );
    cantidad.value = 1;
  } catch (err) {
    toast.error(
      "No se pudo agregar al carrito",
      err instanceof ApiError ? err.message : "Intentá nuevamente.",
    );
  } finally {
    addingToCart.value = false;
  }
}

async function toggleFavorito() {
  if (!producto.value || !variante.value) return;

  if (!authStore.isAuthenticated) {
    toast.info(
      "Iniciá sesión",
      "Ingresá con tu cuenta para guardar productos en tu lista de deseos.",
    );
    router.push({ path: "/login", query: { redirect: route.fullPath } });
    return;
  }

  try {
    const agregado = await wishlistStore.toggle(variante.value.varianteId);
    if (agregado) {
      toast.success(
        "Guardado en lista de deseos",
        `${producto.value.nombre} (${variante.value.sku})`,
      );
    } else {
      toast.info(
        "Quitado de lista de deseos",
        `${producto.value.nombre} (${variante.value.sku})`,
      );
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
  <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
    <!-- Skeleton -->
    <div v-if="loading" class="grid animate-pulse gap-10 lg:grid-cols-2">
      <div class="aspect-square rounded-3xl bg-slate-200" />
      <div class="space-y-4">
        <div class="h-4 w-1/3 rounded bg-slate-200" />
        <div class="h-8 w-3/4 rounded bg-slate-200" />
        <div class="h-6 w-1/4 rounded bg-slate-200" />
        <div class="h-24 rounded bg-slate-200" />
      </div>
    </div>

    <EmptyState
      v-else-if="error || !producto"
      title="Producto no disponible"
      :description="error ?? undefined"
    >
      <template #icon><Package class="h-6 w-6" /></template>
    </EmptyState>

    <template v-else>
      <!-- Breadcrumb -->
      <nav
        class="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-slate-500"
      >
        <RouterLink to="/" class="hover:text-indigo-600">Inicio</RouterLink>
        <ChevronRight class="h-3.5 w-3.5" />
        <RouterLink to="/productos" class="hover:text-indigo-600"
          >Catálogo</RouterLink
        >
        <template v-if="categoriaPrincipal">
          <ChevronRight class="h-3.5 w-3.5" />
          <RouterLink
            :to="{
              path: '/productos',
              query: { categoriaId: String(categoriaPrincipal.categoriaId) },
            }"
            class="hover:text-indigo-600"
          >
            {{ categoriaPrincipal.categoriaNombre }}
          </RouterLink>
        </template>
        <ChevronRight class="h-3.5 w-3.5" />
        <span class="truncate font-medium text-slate-700">{{
          producto.nombre
        }}</span>
      </nav>

      <div class="grid gap-10 lg:grid-cols-2">
        <ProductGallery
          :imagenes="producto.imagenes"
          :nombre="producto.nombre"
          :variante-id="variante?.varianteId"
        />

        <div>
          <RouterLink
            v-if="producto.tiendaSlug"
            :to="`/tiendas/${producto.tiendaSlug}`"
            class="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
          >
            <Store class="h-3.5 w-3.5" />
            {{ producto.tiendaNombre }}
          </RouterLink>

          <h1
            class="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl"
          >
            {{ producto.nombre }}
          </h1>
          <p v-if="producto.marcaNombre" class="mt-1 text-sm text-slate-500">
            Marca:
            <span class="font-semibold text-slate-700">{{
              producto.marcaNombre
            }}</span>
          </p>

          <!-- Precio en tiempo real según variante -->
          <div v-if="variante" class="mt-5 flex flex-wrap items-baseline gap-3">
            <span class="text-3xl font-extrabold text-slate-900">{{
              formatMoney(variante.precio)
            }}</span>
            <span
              v-if="descuento"
              class="text-base text-slate-400 line-through"
            >
              {{ formatMoney(variante.precioComparacion) }}
            </span>
            <span
              v-if="descuento"
              class="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-0.5 text-xs font-bold text-rose-700"
            >
              <Tag class="h-3 w-3" /> -{{ descuento }}%
            </span>
          </div>

          <p class="mt-4 text-sm leading-relaxed text-slate-600">
            {{ producto.descripcionCorta }}
          </p>

          <div class="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
            <VariantSelector
              v-model="varianteId"
              :variantes="producto.variantes"
            />

            <div
              v-if="variante"
              class="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-4 text-xs text-slate-500"
            >
              <span
                >SKU:
                <span class="font-mono font-semibold text-slate-700">{{
                  variante.sku
                }}</span></span
              >
              <StockBadge :stock="variante.stockDisponible" />
              <span v-if="variante.pesoKg">Peso: {{ variante.pesoKg }} kg</span>
              <span
                v-if="cantidadYaEnCarrito > 0"
                class="font-semibold text-indigo-600"
              >
                En tu carrito: {{ cantidadYaEnCarrito }} u.
              </span>
            </div>

            <div class="mt-5 flex flex-col gap-3 sm:flex-row">
              <div class="flex items-center rounded-xl border border-slate-300">
                <button
                  type="button"
                  class="p-3 text-slate-600 transition hover:text-indigo-600 disabled:opacity-40"
                  :disabled="cantidad <= 1 || stockRestanteParaAgregar <= 0"
                  aria-label="Restar"
                  @click="cambiarCantidad(-1)"
                >
                  <Minus class="h-4 w-4" />
                </button>
                <span class="w-10 text-center text-sm font-semibold">{{
                  cantidad
                }}</span>
                <button
                  type="button"
                  class="p-3 text-slate-600 transition hover:text-indigo-600 disabled:opacity-40"
                  :disabled="cantidad >= stockRestanteParaAgregar"
                  aria-label="Sumar"
                  @click="cambiarCantidad(1)"
                >
                  <Plus class="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                :disabled="
                  !variante || stockRestanteParaAgregar <= 0 || addingToCart
                "
                class="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                @click="agregarAlCarrito"
              >
                <ShoppingCart class="h-4 w-4" />
                {{
                  addingToCart
                    ? "Agregando..."
                    : stockTotalVariante <= 0
                      ? "Sin stock"
                      : stockRestanteParaAgregar <= 0
                        ? "Máximo en carrito"
                        : "Agregar al carrito"
                }}
              </button>

              <button
                v-if="variante"
                type="button"
                :disabled="wishlistStore.isPending(variante.varianteId)"
                class="inline-flex items-center justify-center gap-1.5 rounded-xl border px-4 py-3 text-xs font-semibold transition"
                :class="
                  esFavorito
                    ? 'border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-rose-300 hover:text-rose-600'
                "
                :aria-label="
                  esFavorito ? 'Quitar de favoritos' : 'Guardar en favoritos'
                "
                @click="toggleFavorito"
              >
                <Heart
                  class="h-4 w-4"
                  :class="esFavorito ? 'fill-rose-600' : ''"
                />
                <span class="sm:hidden lg:inline">{{
                  esFavorito ? "Favorito" : "Favoritos"
                }}</span>
              </button>
            </div>
          </div>

          <div v-if="producto.descripcionLarga" class="mt-8">
            <h2 class="text-base font-bold text-slate-900">Descripción</h2>
            <p
              class="mt-2 text-sm leading-relaxed whitespace-pre-line text-slate-600"
            >
              {{ producto.descripcionLarga }}
            </p>
          </div>

          <div
            v-if="producto.categorias.length > 0"
            class="mt-6 flex flex-wrap gap-1.5"
          >
            <RouterLink
              v-for="c in producto.categorias"
              :key="c.categoriaId"
              :to="{
                path: '/productos',
                query: { categoriaId: String(c.categoriaId) },
              }"
              class="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
            >
              {{ c.categoriaNombre }}
            </RouterLink>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

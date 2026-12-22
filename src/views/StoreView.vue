<script setup lang="ts">
import { ref, watch } from "vue";
import { useRoute } from "vue-router";
import { Star, Clock, Store, RotateCcw, Globe } from "lucide-vue-next";
import ProductGrid from "@/components/catalog/ProductGrid.vue";
import PaginationBar from "@/components/common/PaginationBar.vue";
import EmptyState from "@/components/common/EmptyState.vue";
import { catalogoService } from "@/services/catalogoService";
import { tiendasService } from "@/services/tiendasService";
import type { Producto } from "@/types/catalogo";
import type { Tienda } from "@/types/tienda";
import { ApiError } from "@/types/api";

const PAGE_SIZE = 12;

const route = useRoute();

const tienda = ref<Tienda | null>(null);
const productos = ref<Producto[]>([]);
const total = ref(0);
const page = ref(1);
const loadingTienda = ref(true);
const loadingProductos = ref(false);
const error = ref<string | null>(null);

async function cargarProductos() {
  if (!tienda.value) return;
  loadingProductos.value = true;
  try {
    const res = await catalogoService.getProductos({
      tiendaId: tienda.value.tiendaId,
      page: page.value,
      pageSize: PAGE_SIZE,
    });
    productos.value = res.items;
    total.value = res.total;
  } catch {
    productos.value = [];
    total.value = 0;
  } finally {
    loadingProductos.value = false;
  }
}

async function cargarTienda(slug: string) {
  loadingTienda.value = true;
  error.value = null;
  tienda.value = null;
  page.value = 1;
  try {
    tienda.value = await tiendasService.getTiendaBySlug(slug);
    await cargarProductos();
  } catch (err) {
    error.value =
      err instanceof ApiError && err.status === 404
        ? "La tienda no existe o no está disponible."
        : err instanceof ApiError
          ? err.message
          : "No se pudo cargar la tienda.";
  } finally {
    loadingTienda.value = false;
  }
}

function cambiarPagina(p: number) {
  page.value = p;
  cargarProductos();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

watch(
  () => route.params.slug,
  (slug) => {
    if (typeof slug === "string" && slug) cargarTienda(slug);
  },
  { immediate: true },
);
</script>

<template>
  <div>
    <div v-if="loadingTienda" class="animate-pulse">
      <div class="h-56 bg-slate-200" />
      <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div class="h-8 w-1/3 rounded bg-slate-200" />
      </div>
    </div>

    <div
      v-else-if="error || !tienda"
      class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8"
    >
      <EmptyState
        title="Tienda no disponible"
        :description="error ?? undefined"
      >
        <template #icon><Store class="h-6 w-6" /></template>
      </EmptyState>
    </div>

    <template v-else>
      <!-- Banner + cabecera -->
      <section class="relative">
        <div
          class="h-48 bg-gradient-to-r from-indigo-600 to-violet-600 sm:h-64"
        >
          <img
            v-if="tienda.bannerUrl"
            :src="tienda.bannerUrl"
            :alt="`Banner de ${tienda.nombreTienda}`"
            class="h-full w-full object-cover"
          />
        </div>
        <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div
            class="-mt-14 flex flex-col gap-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center"
          >
            <img
              v-if="tienda.logoUrl"
              :src="tienda.logoUrl"
              :alt="tienda.nombreTienda"
              class="h-24 w-24 shrink-0 rounded-2xl object-cover ring-4 ring-white"
            />
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <h1 class="text-2xl font-extrabold text-slate-900">
                  {{ tienda.nombreTienda }}
                </h1>
                <span
                  class="rounded-md px-2 py-0.5 text-[10px] font-bold"
                  :class="
                    tienda.estado === 'ACTIVA'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  "
                >
                  {{ tienda.estado }}
                </span>
              </div>
              <p class="mt-1.5 max-w-3xl text-sm text-slate-600">
                {{ tienda.descripcion }}
              </p>
              <div
                class="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs font-medium text-slate-600"
              >
                <span class="inline-flex items-center gap-1">
                  <Star class="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {{ tienda.calificacionPromedio.toFixed(1) }} de calificación
                </span>
                <span class="inline-flex items-center gap-1">
                  <Clock class="h-3.5 w-3.5 text-slate-400" />
                  Preparación en {{ tienda.tiempoPreparacionHoras }} h
                </span>
                <span class="inline-flex items-center gap-1">
                  <Globe class="h-3.5 w-3.5 text-slate-400" />
                  {{ tienda.monedaDefecto }} · {{ tienda.zonaHoraria }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div class="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div
          v-if="tienda.politicaDevoluciones"
          class="mb-8 flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-600"
        >
          <RotateCcw class="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
          <p>
            <span class="font-semibold text-slate-800"
              >Política de devoluciones:</span
            >
            {{ tienda.politicaDevoluciones }}
          </p>
        </div>

        <h2 class="text-xl font-bold text-slate-900">Productos de la tienda</h2>
        <p class="mt-1 text-sm text-slate-500">
          {{ total }} productos publicados
        </p>

        <div class="mt-6">
          <ProductGrid :productos="productos" :loading="loadingProductos" />
          <EmptyState
            v-if="!loadingProductos && productos.length === 0"
            title="Esta tienda aún no publicó productos"
          />
        </div>

        <div class="mt-8">
          <PaginationBar
            :page="page"
            :page-size="PAGE_SIZE"
            :total="total"
            @change="cambiarPagina"
          />
        </div>
      </div>
    </template>
  </div>
</template>

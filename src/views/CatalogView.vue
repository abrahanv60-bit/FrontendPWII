<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { Search, SlidersHorizontal, X } from "lucide-vue-next";
import ProductGrid from "@/components/catalog/ProductGrid.vue";
import PaginationBar from "@/components/common/PaginationBar.vue";
import EmptyState from "@/components/common/EmptyState.vue";
import { catalogoService } from "@/services/catalogoService";
import { tiendasService } from "@/services/tiendasService";
import type { CategoriaArbol, Producto } from "@/types/catalogo";
import type { Tienda } from "@/types/tienda";
import { ApiError } from "@/types/api";

const PAGE_SIZE = 12;

const route = useRoute();
const router = useRouter();

const productos = ref<Producto[]>([]);
const total = ref(0);
const loading = ref(false);
const error = ref<string | null>(null);

const categorias = ref<CategoriaArbol[]>([]);
const tiendas = ref<Tienda[]>([]);
const qInput = ref("");

function toInt(v: unknown): number | undefined {
  if (typeof v !== "string" || v === "") return undefined;
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

const filtros = computed(() => ({
  q: typeof route.query.q === "string" ? route.query.q : "",
  categoriaId: toInt(route.query.categoriaId),
  tiendaId: toInt(route.query.tiendaId),
  page: toInt(route.query.page) ?? 1,
}));

/** Lista plana (padre + hijas indentadas) para el selector de categorías. */
const categoriasPlanas = computed(() =>
  categorias.value.flatMap((c) => [
    { id: c.categoriaId, label: c.nombre },
    ...c.subcategorias.map((s) => ({
      id: s.categoriaId,
      label: `— ${s.nombre}`,
    })),
  ]),
);

const hayFiltros = computed(() =>
  Boolean(
    filtros.value.q || filtros.value.categoriaId || filtros.value.tiendaId,
  ),
);

function actualizarQuery(cambios: Record<string, string | number | undefined>) {
  const query: Record<string, string> = {};
  const merged = { ...route.query, ...cambios };
  for (const [k, v] of Object.entries(merged)) {
    if (v !== undefined && v !== null && v !== "") query[k] = String(v);
  }
  router.push({ path: "/productos", query });
}

function aplicarBusqueda() {
  actualizarQuery({ q: qInput.value.trim() || undefined, page: undefined });
}

function onCategoria(e: Event) {
  const val = (e.target as HTMLSelectElement).value;
  actualizarQuery({ categoriaId: val || undefined, page: undefined });
}

function onTienda(e: Event) {
  const val = (e.target as HTMLSelectElement).value;
  actualizarQuery({ tiendaId: val || undefined, page: undefined });
}

function limpiar() {
  router.push({ path: "/productos" });
}

async function cargarProductos() {
  loading.value = true;
  error.value = null;
  try {
    const res = await catalogoService.getProductos({
      q: filtros.value.q,
      categoriaId: filtros.value.categoriaId,
      tiendaId: filtros.value.tiendaId,
      page: filtros.value.page,
      pageSize: PAGE_SIZE,
    });
    productos.value = res.items;
    total.value = res.total;
  } catch (err) {
    error.value =
      err instanceof ApiError
        ? err.message
        : "No se pudieron cargar los productos.";
    productos.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
}

watch(
  filtros,
  (f) => {
    qInput.value = f.q;
    cargarProductos();
  },
  { immediate: true, deep: true },
);

onMounted(async () => {
  try {
    const [cats, stores] = await Promise.all([
      catalogoService.getCategoriasArbol(true),
      tiendasService.getTiendasActivas(),
    ]);
    categorias.value = cats;
    tiendas.value = stores;
  } catch {
    // Filtros opcionales: el listado funciona igual sin ellos
  }
});
</script>

<template>
  <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
    <div>
      <h1 class="text-2xl font-bold text-slate-900">Catálogo</h1>
      <p class="mt-1 text-sm text-slate-500">
        {{
          loading
            ? "Buscando productos..."
            : `${total} producto${total === 1 ? "" : "s"} encontrado${total === 1 ? "" : "s"}`
        }}
        <span v-if="filtros.q">
          para “<strong class="text-slate-700">{{ filtros.q }}</strong
          >”</span
        >
      </p>
    </div>

    <!-- Filtros -->
    <div
      class="mt-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center"
    >
      <form class="relative flex-1" @submit.prevent="aplicarBusqueda">
        <Search
          class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
        />
        <input
          v-model="qInput"
          type="search"
          placeholder="Buscar por nombre de producto..."
          class="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-4 pl-10 text-sm focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
        />
      </form>

      <div class="flex flex-col gap-3 sm:flex-row">
        <div class="flex items-center gap-2">
          <SlidersHorizontal class="hidden h-4 w-4 text-slate-400 sm:block" />
          <select
            :value="filtros.categoriaId ?? ''"
            class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none sm:w-56"
            aria-label="Filtrar por categoría"
            @change="onCategoria"
          >
            <option value="">Todas las categorías</option>
            <option v-for="c in categoriasPlanas" :key="c.id" :value="c.id">
              {{ c.label }}
            </option>
          </select>
        </div>

        <select
          :value="filtros.tiendaId ?? ''"
          class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none sm:w-48"
          aria-label="Filtrar por tienda"
          @change="onTienda"
        >
          <option value="">Todas las tiendas</option>
          <option v-for="t in tiendas" :key="t.tiendaId" :value="t.tiendaId">
            {{ t.nombreTienda }}
          </option>
        </select>

        <button
          v-if="hayFiltros"
          type="button"
          class="inline-flex items-center justify-center gap-1 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
          @click="limpiar"
        >
          <X class="h-4 w-4" /> Limpiar
        </button>
      </div>
    </div>

    <div
      v-if="error"
      class="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
    >
      {{ error }}
      <button
        type="button"
        class="ml-2 font-semibold underline"
        @click="cargarProductos"
      >
        Reintentar
      </button>
    </div>

    <div class="mt-6">
      <ProductGrid :productos="productos" :loading="loading" />
      <EmptyState
        v-if="!loading && !error && productos.length === 0"
        title="No encontramos productos"
        description="Probá con otro término de búsqueda o quitá algunos filtros."
        :action-label="hayFiltros ? 'Limpiar filtros' : undefined"
        @action="limpiar"
      />
    </div>

    <div class="mt-8">
      <PaginationBar
        :page="filtros.page"
        :page-size="PAGE_SIZE"
        :total="total"
        @change="(p) => actualizarQuery({ page: p })"
      />
    </div>
  </div>
</template>

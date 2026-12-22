<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import {
  ArrowRight,
  Search,
  ShieldCheck,
  Truck,
  Store as StoreIcon,
  Laptop,
  Shirt,
  Home as HomeIcon,
  Tag,
} from "lucide-vue-next";
import ProductGrid from "@/components/catalog/ProductGrid.vue";
import StoreCard from "@/components/catalog/StoreCard.vue";
import EmptyState from "@/components/common/EmptyState.vue";
import { catalogoService } from "@/services/catalogoService";
import { tiendasService } from "@/services/tiendasService";
import type { CategoriaArbol, Producto } from "@/types/catalogo";
import type { Tienda } from "@/types/tienda";
import { ApiError } from "@/types/api";

const router = useRouter();

const categorias = ref<CategoriaArbol[]>([]);
const tiendas = ref<Tienda[]>([]);
const productos = ref<Producto[]>([]);
const loading = ref(true);
const error = ref<string | null>(null);
const heroQuery = ref("");

const iconoCategoria: Record<string, unknown> = {
  tecnologia: Laptop,
  moda: Shirt,
  hogar: HomeIcon,
};

async function cargar() {
  loading.value = true;
  error.value = null;
  try {
    const [cats, stores, prods] = await Promise.all([
      catalogoService.getCategoriasArbol(true),
      tiendasService.getTiendasActivas(),
      catalogoService.getProductos({ page: 1, pageSize: 8 }),
    ]);
    categorias.value = cats;
    tiendas.value = stores;
    productos.value = prods.items;
  } catch (err) {
    error.value =
      err instanceof ApiError
        ? err.message
        : "No se pudo cargar el marketplace.";
  } finally {
    loading.value = false;
  }
}

function buscar() {
  const q = heroQuery.value.trim();
  router.push({ path: "/productos", query: q ? { q } : {} });
}

onMounted(cargar);
</script>

<template>
  <div>
    <!-- Hero -->
    <section
      class="relative overflow-hidden bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-600"
    >
      <div
        class="absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_20%_20%,white_1px,transparent_1px)] [background-size:24px_24px]"
      />
      <div
        class="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-20"
      >
        <div>
          <span
            class="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white ring-1 ring-white/25"
          >
            <Tag class="h-3.5 w-3.5" />
            Usá el cupón BIENVENIDO10 en tu primera compra
          </span>
          <h1
            class="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl"
          >
            Todo lo que buscás, de tiendas verificadas
          </h1>
          <p class="mt-4 max-w-lg text-base text-indigo-100">
            Tecnología, moda y hogar en un solo carrito. Comprá a varias tiendas
            a la vez con un único pago y seguimiento de cada envío.
          </p>

          <form class="mt-7 flex max-w-lg gap-2" @submit.prevent="buscar">
            <div class="relative flex-1">
              <Search
                class="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400"
              />
              <input
                v-model="heroQuery"
                type="search"
                placeholder="¿Qué estás buscando hoy?"
                class="w-full rounded-xl border-0 bg-white py-3 pr-4 pl-11 text-sm text-slate-900 shadow-lg placeholder:text-slate-400 focus:ring-2 focus:ring-white/60 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              class="rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white shadow-lg transition hover:bg-slate-800"
            >
              Buscar
            </button>
          </form>

          <div class="mt-8 flex flex-wrap gap-6 text-sm text-indigo-100">
            <span class="inline-flex items-center gap-2"
              ><ShieldCheck class="h-4 w-4" /> Empresas verificadas</span
            >
            <span class="inline-flex items-center gap-2"
              ><Truck class="h-4 w-4" /> Envíos con seguimiento</span
            >
            <span class="inline-flex items-center gap-2"
              ><StoreIcon class="h-4 w-4" /> Multi-tienda</span
            >
          </div>
        </div>

        <div class="hidden lg:block">
          <div class="grid grid-cols-2 gap-4">
            <img
              src="https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=600&q=80"
              alt="Smartphones"
              class="h-56 w-full rounded-3xl object-cover shadow-2xl ring-1 ring-white/20"
            />
            <img
              src="https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=600&q=80"
              alt="Calzado"
              class="mt-10 h-56 w-full rounded-3xl object-cover shadow-2xl ring-1 ring-white/20"
            />
            <img
              src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80"
              alt="Audio"
              class="-mt-6 h-56 w-full rounded-3xl object-cover shadow-2xl ring-1 ring-white/20"
            />
            <img
              src="https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=600&q=80"
              alt="Hogar"
              class="mt-4 h-56 w-full rounded-3xl object-cover shadow-2xl ring-1 ring-white/20"
            />
          </div>
        </div>
      </div>
    </section>

    <div class="mx-auto max-w-7xl space-y-14 px-4 py-12 sm:px-6 lg:px-8">
      <div
        v-if="error"
        class="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
      >
        {{ error }}
        <button
          type="button"
          class="ml-2 font-semibold underline"
          @click="cargar"
        >
          Reintentar
        </button>
      </div>

      <!-- Categorías destacadas -->
      <section v-if="categorias.length > 0">
        <div class="flex items-end justify-between">
          <div>
            <h2 class="text-2xl font-bold text-slate-900">
              Explorá por categoría
            </h2>
            <p class="mt-1 text-sm text-slate-500">
              Encontrá rápido lo que necesitás
            </p>
          </div>
        </div>
        <div class="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div
            v-for="cat in categorias"
            :key="cat.categoriaId"
            class="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-indigo-200 hover:shadow-md"
          >
            <RouterLink
              :to="{
                path: '/productos',
                query: { categoriaId: String(cat.categoriaId) },
              }"
              class="flex items-center gap-3"
            >
              <div
                class="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"
              >
                <component
                  :is="iconoCategoria[cat.slug] ?? Tag"
                  class="h-5 w-5"
                />
              </div>
              <div>
                <h3 class="text-base font-bold text-slate-900">
                  {{ cat.nombre }}
                </h3>
                <p class="text-xs text-slate-500">
                  {{ cat.subcategorias.length }} subcategorías
                </p>
              </div>
            </RouterLink>
            <div class="mt-4 flex flex-wrap gap-1.5">
              <RouterLink
                v-for="sub in cat.subcategorias"
                :key="sub.categoriaId"
                :to="{
                  path: '/productos',
                  query: { categoriaId: String(sub.categoriaId) },
                }"
                class="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"
              >
                {{ sub.nombre }}
              </RouterLink>
            </div>
          </div>
        </div>
      </section>

      <!-- Tiendas activas -->
      <section v-if="tiendas.length > 0">
        <h2 class="text-2xl font-bold text-slate-900">Tiendas destacadas</h2>
        <p class="mt-1 text-sm text-slate-500">
          Empresas verificadas por la plataforma
        </p>
        <div class="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <StoreCard v-for="t in tiendas" :key="t.tiendaId" :tienda="t" />
        </div>
      </section>

      <!-- Productos destacados -->
      <section>
        <div class="flex items-end justify-between">
          <div>
            <h2 class="text-2xl font-bold text-slate-900">
              Productos destacados
            </h2>
            <p class="mt-1 text-sm text-slate-500">
              Lo más nuevo del marketplace
            </p>
          </div>
          <RouterLink
            to="/productos"
            class="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Ver todo <ArrowRight class="h-4 w-4" />
          </RouterLink>
        </div>
        <div class="mt-6">
          <ProductGrid :productos="productos" :loading="loading" />
          <EmptyState
            v-if="!loading && !error && productos.length === 0"
            title="Todavía no hay productos publicados"
            description="Cuando las tiendas publiquen productos aparecerán aquí."
          />
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  Search,
  ShoppingCart,
  Heart,
  MapPin,
  ClipboardList,
  Briefcase,
  Store,
  ChevronDown,
  Menu,
  X,
  LogOut,
  ShieldCheck,
  LayoutGrid,
  ShoppingBag,
} from "lucide-vue-next";
import { catalogoService } from "@/services/catalogoService";
import { tiendasService } from "@/services/tiendasService";
import { useAuthStore } from "@/stores/authStore";
import { useCartStore } from "@/stores/cartStore";
import { useWishlistStore } from "@/stores/wishlistStore";
import { useToastStore } from "@/stores/toastStore";
import type { CategoriaArbol } from "@/types/catalogo";
import type { Tienda } from "@/types/tienda";

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();
const cartStore = useCartStore();
const wishlistStore = useWishlistStore();
const toast = useToastStore();

const searchQuery = ref("");
const categorias = ref<CategoriaArbol[]>([]);
const tiendas = ref<Tienda[]>([]);

const mobileMenuOpen = ref(false);
const catMenuOpen = ref(false);
const storesMenuOpen = ref(false);
const userMenuOpen = ref(false);

watch(
  () => route.query.q,
  (q) => {
    searchQuery.value = typeof q === "string" ? q : "";
  },
  { immediate: true },
);

watch(
  () => route.fullPath,
  () => {
    mobileMenuOpen.value = false;
    catMenuOpen.value = false;
    storesMenuOpen.value = false;
    userMenuOpen.value = false;
  },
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
    // El navbar continúa operativo aunque la API aún no haya levantado
  }
});

function submitSearch() {
  const trimmed = searchQuery.value.trim();
  router.push({
    path: "/productos",
    query: trimmed ? { q: trimmed } : {},
  });
}

function handleLogout() {
  authStore.logout();
  userMenuOpen.value = false;
  toast.info("Sesión cerrada", "Volviste a navegar como visitante.");
  router.push("/");
}
</script>

<template>
  <header
    class="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur"
  >
    <div
      class="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8"
    >
      <!-- Marca -->
      <div class="flex items-center gap-6">
        <RouterLink to="/" class="flex items-center gap-2.5">
          <div
            class="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm"
          >
            <ShoppingBag class="h-5 w-5" />
          </div>
          <span class="text-lg font-extrabold tracking-tight text-slate-900">
            Andina<span class="text-indigo-600">Market</span>
          </span>
        </RouterLink>

        <!-- Navegación desktop -->
        <nav class="hidden items-center gap-1 lg:flex">
          <RouterLink
            to="/productos"
            class="rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
          >
            Catálogo
          </RouterLink>

          <!-- Dropdown Categorías -->
          <div
            class="relative"
            @mouseenter="catMenuOpen = true"
            @mouseleave="catMenuOpen = false"
          >
            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
              @click="catMenuOpen = !catMenuOpen"
            >
              <LayoutGrid class="h-4 w-4 text-slate-400" />
              Categorías
              <ChevronDown class="h-3.5 w-3.5 text-slate-400" />
            </button>

            <div
              v-if="catMenuOpen && categorias.length > 0"
              class="absolute top-full left-0 w-[480px] pt-1.5"
            >
              <div
                class="grid grid-cols-3 gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xl"
              >
                <div v-for="cat in categorias" :key="cat.categoriaId">
                  <RouterLink
                    :to="{
                      path: '/productos',
                      query: { categoriaId: String(cat.categoriaId) },
                    }"
                    class="text-xs font-bold tracking-wide text-indigo-600 uppercase hover:underline"
                  >
                    {{ cat.nombre }}
                  </RouterLink>
                  <ul class="mt-2 space-y-1.5">
                    <li v-for="sub in cat.subcategorias" :key="sub.categoriaId">
                      <RouterLink
                        :to="{
                          path: '/productos',
                          query: { categoriaId: String(sub.categoriaId) },
                        }"
                        class="block text-xs text-slate-600 transition hover:text-indigo-600"
                      >
                        {{ sub.nombre }}
                      </RouterLink>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          <!-- Dropdown Tiendas -->
          <div
            class="relative"
            @mouseenter="storesMenuOpen = true"
            @mouseleave="storesMenuOpen = false"
          >
            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
              @click="storesMenuOpen = !storesMenuOpen"
            >
              <Store class="h-4 w-4 text-slate-400" />
              Tiendas
              <ChevronDown class="h-3.5 w-3.5 text-slate-400" />
            </button>

            <div
              v-if="storesMenuOpen && tiendas.length > 0"
              class="absolute top-full left-0 w-72 pt-1.5"
            >
              <div
                class="rounded-2xl border border-slate-200 bg-white p-2 shadow-xl"
              >
                <RouterLink
                  v-for="tienda in tiendas"
                  :key="tienda.tiendaId"
                  :to="`/tiendas/${tienda.slug}`"
                  class="flex items-center gap-3 rounded-xl p-2.5 transition hover:bg-slate-50"
                >
                  <img
                    v-if="tienda.logoUrl"
                    :src="tienda.logoUrl"
                    :alt="tienda.nombreTienda"
                    class="h-9 w-9 rounded-lg object-cover ring-1 ring-slate-200"
                  />
                  <div
                    v-else
                    class="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600"
                  >
                    <Store class="h-4 w-4" />
                  </div>
                  <div class="min-w-0 flex-1">
                    <p class="truncate text-sm font-semibold text-slate-900">
                      {{ tienda.nombreTienda }}
                    </p>
                    <p class="truncate text-xs text-slate-500">
                      ★ {{ tienda.calificacionPromedio.toFixed(1) }}
                    </p>
                  </div>
                </RouterLink>
              </div>
            </div>
          </div>

          <!-- Accesos directos según rol -->
          <RouterLink
            v-if="authStore.isAuthenticated"
            to="/mis-pedidos"
            class="rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
          >
            Mis Pedidos
          </RouterLink>

          <RouterLink
            v-if="authStore.isSeller"
            to="/vendedor"
            class="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 transition hover:bg-amber-100"
          >
            <Briefcase class="h-3.5 w-3.5" />
            Panel Vendedor
          </RouterLink>

          <RouterLink
            v-if="authStore.isAdmin"
            to="/admin"
            class="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
          >
            <ShieldCheck class="h-3.5 w-3.5" />
            Panel Admin
          </RouterLink>
        </nav>
      </div>

      <!-- Buscador central -->
      <form
        class="hidden max-w-sm flex-1 xl:block"
        @submit.prevent="submitSearch"
      >
        <div class="relative">
          <Search
            class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
          />
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Buscar smartphones, laptops, ropa, hogar..."
            class="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          />
        </div>
      </form>

      <!-- Acciones derecha -->
      <div class="flex items-center gap-2">
        <!-- Lista de deseos (usuarios autenticados) -->
        <RouterLink
          v-if="authStore.isAuthenticated"
          to="/lista-deseos"
          class="relative inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2.5 text-slate-700 transition hover:bg-slate-50 hover:text-rose-600"
          aria-label="Lista de deseos"
        >
          <Heart class="h-5 w-5" />
          <span
            v-if="wishlistStore.totalItems > 0"
            class="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white"
          >
            {{ wishlistStore.totalItems }}
          </span>
        </RouterLink>

        <!-- Contador real de carrito -->
        <RouterLink
          to="/carrito"
          class="relative inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2.5 text-slate-700 transition hover:bg-slate-50 hover:text-indigo-600"
          aria-label="Carrito de compras"
        >
          <ShoppingCart class="h-5 w-5" />
          <span
            class="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white transition"
            :class="cartStore.totalItems > 0 ? 'bg-indigo-600' : 'bg-slate-400'"
          >
            {{ cartStore.totalItems }}
          </span>
        </RouterLink>

        <!-- Menú de usuario según rol -->
        <template v-if="authStore.isAuthenticated && authStore.user">
          <div class="relative">
            <button
              type="button"
              class="flex items-center gap-2 rounded-xl border border-slate-200 bg-white py-1.5 pr-3 pl-2 text-left transition hover:bg-slate-50"
              @click="userMenuOpen = !userMenuOpen"
            >
              <span
                class="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white"
              >
                {{ authStore.initials }}
              </span>
              <div class="hidden sm:block">
                <p
                  class="max-w-[120px] truncate text-xs font-semibold text-slate-900"
                >
                  {{ authStore.user.nombres }}
                </p>
                <p class="text-[10px] font-medium text-indigo-600">
                  {{ authStore.primaryRoleLabel }}
                </p>
              </div>
              <ChevronDown class="h-3.5 w-3.5 text-slate-400" />
            </button>

            <div
              v-if="userMenuOpen"
              class="absolute right-0 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl"
            >
              <div class="border-b border-slate-100 px-3 py-2.5">
                <p class="truncate text-sm font-semibold text-slate-900">
                  {{ authStore.fullName }}
                </p>
                <p class="truncate text-xs text-slate-500">
                  {{ authStore.user.email }}
                </p>
                <div class="mt-2 flex flex-wrap gap-1">
                  <span
                    class="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700"
                  >
                    <ShieldCheck class="h-3 w-3" />
                    {{ authStore.primaryRoleLabel }}
                  </span>
                </div>
              </div>

              <div class="py-1">
                <RouterLink
                  to="/mis-pedidos"
                  class="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  <ClipboardList class="h-3.5 w-3.5 text-indigo-500" />
                  Mis Pedidos
                </RouterLink>

                <RouterLink
                  to="/lista-deseos"
                  class="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  <span class="inline-flex items-center gap-2">
                    <Heart class="h-3.5 w-3.5 text-rose-500" />
                    Mi Lista de Deseos
                  </span>
                  <span
                    v-if="wishlistStore.totalItems > 0"
                    class="rounded-md bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-700"
                  >
                    {{ wishlistStore.totalItems }}
                  </span>
                </RouterLink>

                <RouterLink
                  to="/direcciones"
                  class="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  <MapPin class="h-3.5 w-3.5 text-indigo-500" />
                  Mis Direcciones
                </RouterLink>

                <RouterLink
                  v-if="authStore.isSeller"
                  to="/vendedor"
                  class="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-50"
                >
                  <Briefcase class="h-3.5 w-3.5 text-amber-600" />
                  Panel de Vendedor
                </RouterLink>

                <RouterLink
                  v-if="authStore.isAdmin"
                  to="/admin"
                  class="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-50"
                >
                  <ShieldCheck class="h-3.5 w-3.5 text-emerald-600" />
                  Panel de Administrador
                </RouterLink>
              </div>

              <div class="border-t border-slate-100 pt-1">
                <button
                  type="button"
                  class="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                  @click="handleLogout"
                >
                  <LogOut class="h-4 w-4" />
                  Cerrar sesión
                </button>
              </div>
            </div>
          </div>
        </template>

        <template v-else>
          <RouterLink
            to="/login"
            class="hidden rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 sm:inline-flex"
          >
            Ingresar
          </RouterLink>
          <RouterLink
            to="/register"
            class="inline-flex rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            Crear cuenta
          </RouterLink>
        </template>

        <!-- Toggle móvil -->
        <button
          type="button"
          class="inline-flex items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-700 lg:hidden"
          aria-label="Menú"
          @click="mobileMenuOpen = !mobileMenuOpen"
        >
          <X v-if="mobileMenuOpen" class="h-5 w-5" />
          <Menu v-else class="h-5 w-5" />
        </button>
      </div>
    </div>

    <!-- Buscador y menú móvil -->
    <div
      v-if="mobileMenuOpen"
      class="border-t border-slate-200 bg-white px-4 py-4 lg:hidden"
    >
      <form class="mb-4" @submit.prevent="submitSearch">
        <div class="relative">
          <Search
            class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
          />
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Buscar productos..."
            class="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-4 pl-10 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
        </div>
      </form>

      <div class="space-y-2">
        <RouterLink
          to="/productos"
          class="block rounded-xl bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900"
        >
          Ver todo el catálogo
        </RouterLink>

        <RouterLink
          to="/carrito"
          class="block rounded-xl bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900"
        >
          Mi Carrito ({{ cartStore.totalItems }})
        </RouterLink>

        <RouterLink
          v-if="authStore.isAuthenticated"
          to="/mis-pedidos"
          class="block rounded-xl bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900"
        >
          Mis Pedidos
        </RouterLink>

        <RouterLink
          v-if="authStore.isSeller"
          to="/vendedor"
          class="block rounded-xl bg-amber-50 px-3 py-2 text-sm font-bold text-amber-800"
        >
          Panel de Vendedor
        </RouterLink>

        <RouterLink
          v-if="authStore.isAdmin"
          to="/admin"
          class="block rounded-xl bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-800"
        >
          Panel de Administrador
        </RouterLink>

        <div v-if="categorias.length > 0" class="pt-1">
          <p
            class="px-1 text-xs font-bold tracking-wider text-slate-400 uppercase"
          >
            Categorías
          </p>
          <div class="mt-1.5 flex flex-wrap gap-1.5">
            <RouterLink
              v-for="cat in categorias"
              :key="cat.categoriaId"
              :to="{
                path: '/productos',
                query: { categoriaId: String(cat.categoriaId) },
              }"
              class="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-600"
            >
              {{ cat.nombre }}
            </RouterLink>
          </div>
        </div>

        <div v-if="tiendas.length > 0" class="pt-1">
          <p
            class="px-1 text-xs font-bold tracking-wider text-slate-400 uppercase"
          >
            Tiendas
          </p>
          <div class="mt-1.5 flex flex-wrap gap-1.5">
            <RouterLink
              v-for="t in tiendas"
              :key="t.tiendaId"
              :to="`/tiendas/${t.slug}`"
              class="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-600"
            >
              {{ t.nombreTienda }}
            </RouterLink>
          </div>
        </div>

        <div
          v-if="!authStore.isAuthenticated"
          class="border-t border-slate-100 pt-2 sm:hidden"
        >
          <RouterLink
            to="/login"
            class="block rounded-xl px-3 py-2 text-center text-sm font-semibold text-indigo-600 hover:bg-indigo-50"
          >
            Iniciar sesión
          </RouterLink>
        </div>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { Store, Truck, Boxes, Tag, ExternalLink } from "lucide-vue-next";
import EmptyState from "@/components/common/EmptyState.vue";
import VendorOrdersTab from "@/components/vendedor/VendorOrdersTab.vue";
import VendorInventoryTab from "@/components/vendedor/VendorInventoryTab.vue";
import VendorCatalogPromosTab from "@/components/vendedor/VendorCatalogPromosTab.vue";
import { vendedorService } from "@/services/vendedorService";
import { useAuthStore } from "@/stores/authStore";
import type { Tienda } from "@/types/tienda";

type TabKey = "pedidos" | "inventario" | "catalogo";

const authStore = useAuthStore();

const tiendas = ref<Tienda[]>([]);
const tiendaActivaId = ref<number | null>(null);
const activeTab = ref<TabKey>("pedidos");
const loadingTiendas = ref(true);

const tiendaActiva = computed(
  () =>
    tiendas.value.find((t) => t.tiendaId === tiendaActivaId.value) ??
    tiendas.value[0] ??
    null,
);

onMounted(async () => {
  loadingTiendas.value = true;
  try {
    const misEmpresas = authStore.user?.empresasIds ?? [];
    tiendas.value = await vendedorService.getTiendasPorEmpresas(misEmpresas);
    tiendaActivaId.value = tiendas.value[0]?.tiendaId ?? null;
  } finally {
    loadingTiendas.value = false;
  }
});
</script>

<template>
  <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
    <!-- Encabezado del panel -->
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <span
          class="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700"
        >
          Panel de Vendedor
        </span>
        <h1 class="mt-2 text-2xl font-extrabold text-slate-900">
          {{
            tiendaActiva ? tiendaActiva.nombreTienda : "Gestión de mi tienda"
          }}
        </h1>
        <p class="mt-0.5 text-sm text-slate-500">
          Administrá envíos, despachos de stock, inventario y cupones
          promocionales
        </p>
      </div>

      <div v-if="tiendaActiva" class="flex flex-wrap items-center gap-2.5">
        <select
          v-if="tiendas.length > 1"
          v-model="tiendaActivaId"
          class="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
        >
          <option v-for="t in tiendas" :key="t.tiendaId" :value="t.tiendaId">
            {{ t.nombreTienda }}
          </option>
        </select>

        <RouterLink
          :to="`/tiendas/${tiendaActiva.slug}`"
          class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <Store class="h-4 w-4 text-indigo-600" />
          Ver tienda pública
          <ExternalLink class="h-3.5 w-3.5 text-slate-400" />
        </RouterLink>
      </div>
    </div>

    <div
      v-if="loadingTiendas"
      class="mt-8 h-48 animate-pulse rounded-2xl bg-slate-200"
    />

    <div v-else-if="!tiendaActiva" class="mt-8">
      <EmptyState
        title="No tenés tiendas asignadas"
        description="Tu usuario vendedor todavía no cuenta con una tienda vinculada."
      >
        <template #icon><Store class="h-6 w-6" /></template>
      </EmptyState>
    </div>

    <template v-else>
      <!-- Barra de pestañas -->
      <div class="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition"
          :class="
            activeTab === 'pedidos'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-slate-900'
          "
          @click="activeTab = 'pedidos'"
        >
          <Truck class="h-4 w-4" />
          Pedidos y Envíos
        </button>

        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition"
          :class="
            activeTab === 'inventario'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-slate-900'
          "
          @click="activeTab = 'inventario'"
        >
          <Boxes class="h-4 w-4" />
          Inventario
        </button>

        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition"
          :class="
            activeTab === 'catalogo'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-slate-900'
          "
          @click="activeTab = 'catalogo'"
        >
          <Tag class="h-4 w-4" />
          Productos y Cupones
        </button>
      </div>

      <!-- Contenido de la pestaña activa -->
      <div class="mt-6">
        <VendorOrdersTab
          v-if="activeTab === 'pedidos'"
          :tienda-id="tiendaActiva.tiendaId"
        />
        <VendorInventoryTab
          v-else-if="activeTab === 'inventario'"
          :tienda-id="tiendaActiva.tiendaId"
          :empresa-id="tiendaActiva.empresaId"
        />
        <VendorCatalogPromosTab
          v-else
          :tienda-id="tiendaActiva.tiendaId"
          :empresa-id="tiendaActiva.empresaId"
        />
      </div>
    </template>
  </div>
</template>

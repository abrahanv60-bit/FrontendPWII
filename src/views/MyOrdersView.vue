<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { ClipboardList, Store, ChevronRight, Calendar } from "lucide-vue-next";
import EmptyState from "@/components/common/EmptyState.vue";
import OrderStatusBadge from "@/components/pedidos/OrderStatusBadge.vue";
import { pedidosService } from "@/services/pedidosService";
import { useAuthStore } from "@/stores/authStore";
import type { PedidoResponse } from "@/types/checkout";
import { ApiError } from "@/types/api";
import { formatDateTime, formatMoney } from "@/utils/format";

const router = useRouter();
const authStore = useAuthStore();

const pedidos = ref<PedidoResponse[]>([]);
const loading = ref(true);
const error = ref<string | null>(null);
const estadoFiltro = ref<string>("TODOS");

const estadosDisponibles = [
  "TODOS",
  "PENDIENTE",
  "PAGADO",
  "EN_TRANSITO",
  "ENTREGADO",
  "CANCELADO",
];

const pedidosFiltrados = computed(() => {
  if (estadoFiltro.value === "TODOS") return pedidos.value;
  return pedidos.value.filter(
    (p) => p.estadoCodigo.trim().toUpperCase() === estadoFiltro.value,
  );
});

function totalUnidadesPedido(pedido: PedidoResponse): number {
  return pedido.subpedidos.reduce(
    (acc, sub) => acc + sub.detalles.reduce((s, d) => s + d.cantidad, 0),
    0,
  );
}

async function cargar() {
  loading.value = true;
  error.value = null;
  try {
    pedidos.value = await pedidosService.getMisPedidos(
      authStore.user?.usuarioId,
    );
  } catch (err) {
    error.value =
      err instanceof ApiError
        ? err.message
        : "No se pudieron cargar tus pedidos.";
  } finally {
    loading.value = false;
  }
}

onMounted(cargar);
</script>

<template>
  <div class="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="text-2xl font-extrabold text-slate-900">Mis pedidos</h1>
        <p class="mt-1 text-sm text-slate-500">
          Consultá el estado de tus compras, pagos y el seguimiento de cada
          envío
        </p>
      </div>

      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="est in estadosDisponibles"
          :key="est"
          type="button"
          class="rounded-xl px-3 py-1.5 text-xs font-semibold transition"
          :class="
            estadoFiltro === est
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'border border-slate-200 bg-white text-slate-600 hover:border-indigo-300'
          "
          @click="estadoFiltro = est"
        >
          {{ est === "TODOS" ? "Todos" : est.replace("_", " ") }}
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
        @click="cargar"
      >
        Reintentar
      </button>
    </div>

    <div v-if="loading" class="mt-8 space-y-4">
      <div
        v-for="n in 3"
        :key="n"
        class="h-36 animate-pulse rounded-2xl bg-slate-200"
      />
    </div>

    <div v-else-if="pedidosFiltrados.length === 0" class="mt-8">
      <EmptyState
        :title="
          pedidos.length === 0
            ? 'Todavía no realizaste ningún pedido'
            : 'No hay pedidos en este estado'
        "
        description="Cuando realices una compra podrás seguir cada etapa de su envío desde aquí."
        :action-label="
          pedidos.length === 0 ? 'Explorar catálogo' : 'Ver todos mis pedidos'
        "
        @action="
          pedidos.length === 0
            ? router.push('/productos')
            : (estadoFiltro = 'TODOS')
        "
      >
        <template #icon><ClipboardList class="h-6 w-6" /></template>
      </EmptyState>
    </div>

    <div v-else class="mt-6 space-y-4">
      <RouterLink
        v-for="pedido in pedidosFiltrados"
        :key="pedido.pedidoId"
        :to="`/mis-pedidos/${pedido.pedidoId}`"
        class="group block overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-indigo-300 hover:shadow-md"
      >
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-2.5">
            <span
              class="font-mono text-sm font-extrabold text-slate-900 group-hover:text-indigo-600"
            >
              {{ pedido.numeroPedido }}
            </span>
            <OrderStatusBadge
              :codigo="pedido.estadoCodigo"
              :label="pedido.estadoNombre"
            />
          </div>

          <div class="flex items-center gap-3">
            <span class="text-base font-extrabold text-slate-900">
              {{ formatMoney(pedido.totalGeneral, pedido.moneda) }}
            </span>
            <ChevronRight
              class="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-600"
            />
          </div>
        </div>

        <div
          class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500"
        >
          <span class="inline-flex items-center gap-1">
            <Calendar class="h-3.5 w-3.5 text-slate-400" />
            {{ formatDateTime(pedido.creadoEn) }}
          </span>
          <span>{{ totalUnidadesPedido(pedido) }} unidades</span>
          <span
            >{{ pedido.subpedidos.length }}
            {{ pedido.subpedidos.length === 1 ? "tienda" : "tiendas" }}</span
          >
        </div>

        <div class="mt-3.5 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
          <div
            v-for="sub in pedido.subpedidos"
            :key="sub.pedidoEmpresaId"
            class="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1 text-xs text-slate-700 ring-1 ring-slate-200/70"
          >
            <Store class="h-3.5 w-3.5 text-indigo-600" />
            <span class="font-semibold">{{
              sub.tiendaNombre ?? `Tienda #${sub.tiendaId}`
            }}</span>
            <span class="text-slate-400">·</span>
            <span class="text-[11px] font-medium text-slate-500">{{
              sub.estadoNombre
            }}</span>
          </div>
        </div>
      </RouterLink>
    </div>
  </div>
</template>

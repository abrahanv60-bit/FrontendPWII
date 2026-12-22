<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import {
  CreditCard,
  CheckCircle2,
  RefreshCw,
  ExternalLink,
} from "lucide-vue-next";
import EmptyState from "@/components/common/EmptyState.vue";
import OrderStatusBadge from "@/components/pedidos/OrderStatusBadge.vue";
import { adminService } from "@/services/adminService";
import { useToastStore } from "@/stores/toastStore";
import type { MetodoPago, PagoResponse } from "@/types/checkout";
import { ApiError } from "@/types/api";
import { formatDateTime, formatMoney } from "@/utils/format";

const toast = useToastStore();

const pagos = ref<PagoResponse[]>([]);
const metodos = ref<MetodoPago[]>([]);
const loading = ref(true);
const filtroEstado = ref<"TODOS" | "PENDIENTE" | "CAPTURADO">("TODOS");
const capturingId = ref<number | null>(null);

const metodosMap = computed(() => {
  const m = new Map<number, string>();
  for (const item of metodos.value) m.set(item.metodoPagoId, item.nombre);
  return m;
});

const pagosFiltrados = computed(() => {
  const ordenados = [...pagos.value].sort((a, b) => b.pagoId - a.pagoId);
  if (filtroEstado.value === "TODOS") return ordenados;
  return ordenados.filter(
    (p) => p.estadoPago.trim().toUpperCase() === filtroEstado.value,
  );
});

const pendientesCount = computed(
  () =>
    pagos.value.filter(
      (p) => p.estadoPago === "PENDIENTE" || p.estadoPago === "AUTORIZADO",
    ).length,
);

async function cargar() {
  loading.value = true;
  try {
    const [pagosRes, metodosRes] = await Promise.all([
      adminService.getPagos(),
      adminService.getMetodosPago(),
    ]);
    pagos.value = pagosRes;
    metodos.value = metodosRes;
  } catch (err) {
    toast.error(
      "Error al cargar pagos",
      err instanceof ApiError ? err.message : "Intentá nuevamente.",
    );
  } finally {
    loading.value = false;
  }
}

onMounted(cargar);

async function capturarPago(pago: PagoResponse) {
  capturingId.value = pago.pagoId;
  try {
    const actualizado = await adminService.actualizarEstadoPago(pago.pagoId, {
      estadoPago: "CAPTURADO",
      respuestaPasarela: JSON.stringify({
        aprobado_por: "admin_plataforma",
        estado: "approved",
        fecha_captura_utc: new Date().toISOString(),
      }),
    });

    pagos.value = pagos.value.map((p) =>
      p.pagoId === pago.pagoId ? actualizado : p,
    );
    toast.success(
      `Pago #${pago.pagoId} capturado`,
      `El Pedido #${pago.pedidoId} y sus sub-pedidos pasaron automáticamente a estado PAGADO.`,
    );
  } catch (err) {
    toast.error(
      "No se pudo capturar el pago",
      err instanceof ApiError ? err.message : "Intentá nuevamente.",
    );
  } finally {
    capturingId.value = null;
  }
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-1.5">
        <button
          v-for="est in ['TODOS', 'PENDIENTE', 'CAPTURADO'] as const"
          :key="est"
          type="button"
          class="rounded-xl px-3 py-1.5 text-xs font-semibold transition"
          :class="
            filtroEstado === est
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'border border-slate-200 bg-white text-slate-600 hover:border-indigo-300'
          "
          @click="filtroEstado = est"
        >
          {{
            est === "TODOS"
              ? `Todos (${pagos.length})`
              : est === "PENDIENTE"
                ? `Pendientes (${pendientesCount})`
                : "Capturados"
          }}
        </button>
      </div>

      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        @click="cargar"
      >
        <RefreshCw class="h-3.5 w-3.5" :class="loading ? 'animate-spin' : ''" />
        Actualizar
      </button>
    </div>

    <div v-if="loading" class="h-48 animate-pulse rounded-2xl bg-slate-200" />

    <EmptyState
      v-else-if="pagosFiltrados.length === 0"
      title="No hay pagos para este filtro"
      description="Los pagos registrados desde el checkout aparecerán aquí."
    >
      <template #icon><CreditCard class="h-6 w-6" /></template>
    </EmptyState>

    <div
      v-else
      class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
    >
      <div class="overflow-x-auto">
        <table class="min-w-full divide-y divide-slate-200 text-left text-xs">
          <thead
            class="bg-slate-50 text-[11px] font-bold tracking-wider text-slate-500 uppercase"
          >
            <tr>
              <th class="px-4 py-3">Pago</th>
              <th class="px-4 py-3">Pedido</th>
              <th class="px-4 py-3">Método</th>
              <th class="px-4 py-3">Referencia</th>
              <th class="px-4 py-3 text-right">Monto</th>
              <th class="px-4 py-3">Estado</th>
              <th class="px-4 py-3">Fecha</th>
              <th class="px-4 py-3 text-right">Acción</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr
              v-for="pago in pagosFiltrados"
              :key="pago.pagoId"
              class="hover:bg-slate-50/70"
            >
              <td class="px-4 py-3 font-mono font-bold text-slate-900">
                #{{ pago.pagoId }}
              </td>
              <td class="px-4 py-3">
                <RouterLink
                  :to="`/mis-pedidos/${pago.pedidoId}`"
                  class="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
                >
                  Pedido #{{ pago.pedidoId }}
                  <ExternalLink class="h-3 w-3" />
                </RouterLink>
              </td>
              <td class="px-4 py-3 font-medium text-slate-700">
                {{
                  metodosMap.get(pago.metodoPagoId) ??
                  `Método #${pago.metodoPagoId}`
                }}
              </td>
              <td
                class="max-w-[180px] truncate px-4 py-3 font-mono text-[11px] text-slate-500"
              >
                {{ pago.transaccionExternaId ?? "—" }}
              </td>
              <td class="px-4 py-3 text-right font-extrabold text-slate-900">
                {{ formatMoney(pago.monto, pago.moneda) }}
              </td>
              <td class="px-4 py-3">
                <OrderStatusBadge :codigo="pago.estadoPago" />
              </td>
              <td class="px-4 py-3 text-slate-500">
                {{ formatDateTime(pago.fechaPago) }}
              </td>
              <td class="px-4 py-3 text-right">
                <button
                  v-if="
                    pago.estadoPago === 'PENDIENTE' ||
                    pago.estadoPago === 'AUTORIZADO'
                  "
                  type="button"
                  :disabled="capturingId === pago.pagoId"
                  class="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50"
                  @click="capturarPago(pago)"
                >
                  <CheckCircle2 class="h-3.5 w-3.5" />
                  {{
                    capturingId === pago.pagoId
                      ? "Capturando..."
                      : "Aprobar / Capturar"
                  }}
                </button>
                <span v-else class="text-[11px] font-medium text-slate-400"
                  >Sincronizado</span
                >
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

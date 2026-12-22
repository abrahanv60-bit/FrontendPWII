<script setup lang="ts">
import { computed, reactive, ref, watch } from "vue";
import { useRoute } from "vue-router";
import {
  ArrowLeft,
  Store,
  MapPin,
  CreditCard,
  History,
  XCircle,
  Package,
  Calendar,
} from "lucide-vue-next";
import EmptyState from "@/components/common/EmptyState.vue";
import OrderStatusBadge from "@/components/pedidos/OrderStatusBadge.vue";
import ShipmentTimeline from "@/components/pedidos/ShipmentTimeline.vue";
import CancelOrderModal from "@/components/pedidos/CancelOrderModal.vue";
import { pedidosService, puedeCancelarPedido } from "@/services/pedidosService";
import { useToastStore } from "@/stores/toastStore";
import type {
  HistorialPedidoResponse,
  PagoResponse,
  PedidoResponse,
} from "@/types/checkout";
import type {
  DireccionEnvioSnapshot,
  Envio,
  SeguimientoEnvio,
} from "@/types/pedidos";
import { ApiError } from "@/types/api";
import { formatDateTime, formatMoney } from "@/utils/format";

const route = useRoute();
const toast = useToastStore();

const pedido = ref<PedidoResponse | null>(null);
const pagos = ref<PagoResponse[]>([]);
const historial = ref<HistorialPedidoResponse[]>([]);
const enviosPorSubpedido = reactive<Record<number, Envio[]>>({});
const seguimientosPorEnvio = reactive<Record<number, SeguimientoEnvio[]>>({});

const loading = ref(true);
const error = ref<string | null>(null);
const cancelModalOpen = ref(false);
const cancelling = ref(false);

const esCancelable = computed(() =>
  pedido.value ? puedeCancelarPedido(pedido.value) : false,
);

const direccionParsed = computed<DireccionEnvioSnapshot | null>(() => {
  if (!pedido.value?.direccionEnvio) return null;
  try {
    return JSON.parse(pedido.value.direccionEnvio) as DireccionEnvioSnapshot;
  } catch {
    return null;
  }
});

const historialOrdenado = computed(() =>
  [...historial.value].sort(
    (a, b) =>
      new Date(b.fechaCambio).getTime() - new Date(a.fechaCambio).getTime(),
  ),
);

async function cargarEnviosYSeguimientos(p: PedidoResponse) {
  await Promise.all(
    p.subpedidos.map(async (sub) => {
      try {
        const envios = await pedidosService.getEnviosPorSubpedido(
          sub.pedidoEmpresaId,
        );
        enviosPorSubpedido[sub.pedidoEmpresaId] = envios;

        await Promise.all(
          envios.map(async (env) => {
            try {
              seguimientosPorEnvio[env.envioId] =
                await pedidosService.getSeguimientoPorEnvio(env.envioId);
            } catch {
              seguimientosPorEnvio[env.envioId] = [];
            }
          }),
        );
      } catch {
        enviosPorSubpedido[sub.pedidoEmpresaId] = [];
      }
    }),
  );
}

async function cargarDetalle(pedidoId: number) {
  loading.value = true;
  error.value = null;
  try {
    const [ped, pagosRes, histRes] = await Promise.all([
      pedidosService.getPedidoById(pedidoId),
      pedidosService
        .getPagosDePedido(pedidoId)
        .catch(() => [] as PagoResponse[]),
      pedidosService
        .getHistorialPedido(pedidoId)
        .catch(() => [] as HistorialPedidoResponse[]),
    ]);
    pedido.value = ped;
    pagos.value = pagosRes;
    historial.value = histRes.length > 0 ? histRes : ped.historial;
    await cargarEnviosYSeguimientos(ped);
  } catch (err) {
    error.value =
      err instanceof ApiError && err.status === 404
        ? "El pedido solicitado no existe."
        : err instanceof ApiError
          ? err.message
          : "No se pudo cargar el detalle del pedido.";
  } finally {
    loading.value = false;
  }
}

watch(
  () => route.params.id,
  (id) => {
    const n = Number(id);
    if (Number.isFinite(n) && n > 0) cargarDetalle(n);
    else {
      loading.value = false;
      error.value = "Identificador de pedido inválido.";
    }
  },
  { immediate: true },
);

async function confirmarCancelacion(motivo: string) {
  if (!pedido.value) return;
  cancelling.value = true;
  try {
    const actualizado = await pedidosService.cancelarPedido(
      pedido.value.pedidoId,
      motivo,
    );
    pedido.value = actualizado;
    historial.value = await pedidosService
      .getHistorialPedido(actualizado.pedidoId)
      .catch(() => actualizado.historial);
    cancelModalOpen.value = false;
    toast.success(
      "Pedido cancelado",
      "Se liberó el stock reservado correctamente.",
    );
  } catch (err) {
    toast.error(
      "No se pudo cancelar el pedido",
      err instanceof ApiError ? err.message : "Intentá nuevamente.",
    );
  } finally {
    cancelling.value = false;
  }
}
</script>

<template>
  <div class="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
    <RouterLink
      to="/mis-pedidos"
      class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600"
    >
      <ArrowLeft class="h-4 w-4" />
      Volver a Mis Pedidos
    </RouterLink>

    <div v-if="loading" class="mt-6 space-y-4">
      <div class="h-28 animate-pulse rounded-2xl bg-slate-200" />
      <div class="h-64 animate-pulse rounded-2xl bg-slate-200" />
    </div>

    <div v-else-if="error || !pedido" class="mt-6">
      <EmptyState
        title="No pudimos mostrar este pedido"
        :description="error ?? undefined"
      >
        <template #icon><Package class="h-6 w-6" /></template>
      </EmptyState>
    </div>

    <template v-else>
      <!-- Cabecera del pedido -->
      <div
        class="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <div>
          <div class="flex flex-wrap items-center gap-3">
            <h1
              class="font-mono text-xl font-extrabold text-slate-900 sm:text-2xl"
            >
              {{ pedido.numeroPedido }}
            </h1>
            <OrderStatusBadge
              :codigo="pedido.estadoCodigo"
              :label="pedido.estadoNombre"
            />
          </div>
          <p
            class="mt-1.5 inline-flex items-center gap-1.5 text-xs text-slate-500"
          >
            <Calendar class="h-3.5 w-3.5 text-slate-400" />
            Realizado el {{ formatDateTime(pedido.creadoEn) }}
          </p>
        </div>

        <div class="flex items-center gap-3">
          <button
            v-if="esCancelable"
            type="button"
            class="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
            @click="cancelModalOpen = true"
          >
            <XCircle class="h-4 w-4" />
            Cancelar pedido
          </button>
        </div>
      </div>

      <div class="mt-6 grid gap-6 lg:grid-cols-3">
        <!-- Columna izquierda: Subpedidos por tienda + envíos -->
        <div class="space-y-6 lg:col-span-2">
          <section
            v-for="sub in pedido.subpedidos"
            :key="sub.pedidoEmpresaId"
            class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
          >
            <div
              class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-5 py-3.5"
            >
              <RouterLink
                :to="
                  sub.tiendaSlug ? `/tiendas/${sub.tiendaSlug}` : '/productos'
                "
                class="inline-flex items-center gap-2 text-sm font-bold text-slate-900 hover:text-indigo-600"
              >
                <Store class="h-4 w-4 text-indigo-600" />
                {{ sub.tiendaNombre ?? `Tienda #${sub.tiendaId}` }}
              </RouterLink>
              <OrderStatusBadge
                :codigo="sub.estadoCodigo"
                :label="sub.estadoNombre"
              />
            </div>

            <div class="space-y-4 p-5">
              <!-- Ítems del subpedido -->
              <ul class="divide-y divide-slate-100">
                <li
                  v-for="det in sub.detalles"
                  :key="det.pedidoDetalleId"
                  class="flex items-center justify-between gap-3 py-2.5 text-xs"
                >
                  <div class="min-w-0">
                    <p class="font-semibold text-slate-900">
                      {{ det.cantidad }} × {{ det.nombreProducto }}
                    </p>
                    <p class="mt-0.5 font-mono text-[11px] text-slate-400">
                      SKU: {{ det.sku }} · Unitario:
                      {{ formatMoney(det.precioUnitario, pedido.moneda) }}
                    </p>
                  </div>
                  <span class="shrink-0 font-bold text-slate-900">
                    {{ formatMoney(det.subtotalLinea, pedido.moneda) }}
                  </span>
                </li>
              </ul>

              <!-- Subtotales tienda -->
              <div
                class="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs"
              >
                <div class="flex flex-wrap gap-3 text-slate-600">
                  <span
                    >Subtotal:
                    {{ formatMoney(sub.subtotal, pedido.moneda) }}</span
                  >
                  <span
                    >Envío:
                    {{ formatMoney(sub.costoEnvio, pedido.moneda) }}</span
                  >
                  <span
                    v-if="sub.descuento > 0"
                    class="font-semibold text-emerald-700"
                  >
                    Descuento{{
                      sub.promocionTiendaCodigo
                        ? ` (${sub.promocionTiendaCodigo})`
                        : ""
                    }}: -{{ formatMoney(sub.descuento, pedido.moneda) }}
                  </span>
                </div>
                <span class="font-extrabold text-slate-900">
                  Total tienda:
                  {{ formatMoney(sub.totalSubpedido, pedido.moneda) }}
                </span>
              </div>

              <!-- Seguimiento de envíos del subpedido -->
              <div
                v-if="
                  (enviosPorSubpedido[sub.pedidoEmpresaId]?.length ?? 0) > 0
                "
                class="space-y-3"
              >
                <ShipmentTimeline
                  v-for="env in enviosPorSubpedido[sub.pedidoEmpresaId]"
                  :key="env.envioId"
                  :envio="env"
                  :seguimientos="seguimientosPorEnvio[env.envioId] ?? []"
                />
              </div>
              <p
                v-else
                class="rounded-xl border border-dashed border-slate-200 px-3.5 py-2.5 text-xs text-slate-500"
              >
                La tienda todavía no generó la guía de envío para este
                sub-pedido.
              </p>
            </div>
          </section>

          <!-- Historial de cambios del pedido -->
          <section
            class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div class="flex items-center gap-2">
              <History class="h-4 w-4 text-indigo-600" />
              <h2 class="text-sm font-bold text-slate-900">
                Historial de estados
              </h2>
            </div>

            <ol
              v-if="historialOrdenado.length > 0"
              class="relative mt-4 ml-2 border-l-2 border-slate-200 space-y-3.5 pl-4"
            >
              <li
                v-for="h in historialOrdenado"
                :key="h.historialId"
                class="relative"
              >
                <span
                  class="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-indigo-500 ring-4 ring-white"
                />
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex flex-wrap items-center gap-1.5 text-xs">
                    <span class="font-bold text-slate-800">{{
                      h.estadoNuevoNombre
                    }}</span>
                    <span
                      v-if="h.pedidoEmpresaId"
                      class="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500"
                    >
                      Sub-pedido #{{ h.pedidoEmpresaId }}
                    </span>
                  </div>
                  <span class="text-[11px] text-slate-400">{{
                    formatDateTime(h.fechaCambio)
                  }}</span>
                </div>
                <p v-if="h.comentario" class="mt-0.5 text-xs text-slate-600">
                  {{ h.comentario }}
                </p>
              </li>
            </ol>
            <p v-else class="mt-3 text-xs text-slate-500">
              Sin registros de historial.
            </p>
          </section>
        </div>

        <!-- Columna derecha: Resumen financiero, Pago y Dirección -->
        <aside class="space-y-6 lg:col-span-1">
          <!-- Totales -->
          <div
            class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <h2 class="text-sm font-bold text-slate-900">Resumen del pedido</h2>
            <div class="mt-3.5 space-y-2 text-xs">
              <div class="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span class="font-semibold text-slate-900">{{
                  formatMoney(pedido.subtotal, pedido.moneda)
                }}</span>
              </div>
              <div class="flex justify-between text-slate-600">
                <span>Envío total</span>
                <span class="font-semibold text-slate-900">{{
                  formatMoney(pedido.costoEnvioTotal, pedido.moneda)
                }}</span>
              </div>
              <div
                v-if="pedido.descuentoTotal > 0"
                class="flex justify-between font-semibold text-emerald-700"
              >
                <span>
                  Descuento total
                  <span v-if="pedido.promocionCodigo"
                    >({{ pedido.promocionCodigo }})</span
                  >
                </span>
                <span
                  >-{{
                    formatMoney(pedido.descuentoTotal, pedido.moneda)
                  }}</span
                >
              </div>
              <div
                class="flex justify-between border-t border-slate-200 pt-2.5 text-base font-extrabold text-slate-900"
              >
                <span>Total general</span>
                <span>{{
                  formatMoney(pedido.totalGeneral, pedido.moneda)
                }}</span>
              </div>
            </div>
          </div>

          <!-- Estado del pago -->
          <div
            class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div class="flex items-center gap-2">
              <CreditCard class="h-4 w-4 text-indigo-600" />
              <h2 class="text-sm font-bold text-slate-900">Estado del pago</h2>
            </div>

            <div v-if="pagos.length > 0" class="mt-3 space-y-3">
              <div
                v-for="pago in pagos"
                :key="pago.pagoId"
                class="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs"
              >
                <div class="flex items-center justify-between gap-2">
                  <span class="font-bold text-slate-900">{{
                    formatMoney(pago.monto, pago.moneda)
                  }}</span>
                  <OrderStatusBadge :codigo="pago.estadoPago" />
                </div>
                <p
                  v-if="pago.transaccionExternaId"
                  class="mt-1 truncate font-mono text-[11px] text-slate-500"
                >
                  Ref: {{ pago.transaccionExternaId }}
                </p>
                <p class="mt-0.5 text-[11px] text-slate-400">
                  {{ formatDateTime(pago.fechaPago) }}
                </p>
              </div>
            </div>
            <p v-else class="mt-3 text-xs text-slate-500">
              No hay pagos registrados para este pedido.
            </p>
          </div>

          <!-- Dirección de entrega -->
          <div
            class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div class="flex items-center gap-2">
              <MapPin class="h-4 w-4 text-indigo-600" />
              <h2 class="text-sm font-bold text-slate-900">
                Dirección de entrega
              </h2>
            </div>

            <div
              v-if="direccionParsed"
              class="mt-3 space-y-1 text-xs text-slate-600"
            >
              <p v-if="direccionParsed.alias" class="font-bold text-slate-900">
                {{ direccionParsed.alias }}
              </p>
              <p>{{ direccionParsed.linea_direccion_1 }}</p>
              <p v-if="direccionParsed.linea_direccion_2">
                {{ direccionParsed.linea_direccion_2 }}
              </p>
              <p class="font-medium text-slate-700">
                {{ direccionParsed.ciudad }},
                {{ direccionParsed.departamento_estado }}
                <span v-if="direccionParsed.pais_iso"
                  >({{ direccionParsed.pais_iso }})</span
                >
              </p>
              <p v-if="direccionParsed.referencia" class="text-slate-400">
                Ref: {{ direccionParsed.referencia }}
              </p>
            </div>
            <p v-else class="mt-3 text-xs text-slate-500">
              {{ pedido.direccionEnvio }}
            </p>
          </div>
        </aside>
      </div>

      <CancelOrderModal
        :open="cancelModalOpen"
        :numero-pedido="pedido.numeroPedido"
        :loading="cancelling"
        @close="cancelModalOpen = false"
        @confirm="confirmarCancelacion"
      />
    </template>
  </div>
</template>

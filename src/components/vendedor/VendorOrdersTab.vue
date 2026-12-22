<script setup lang="ts">
import { onMounted, reactive, ref, watch } from "vue";
import {
  Truck,
  PackageCheck,
  Plus,
  Send,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  ExternalLink,
} from "lucide-vue-next";
import EmptyState from "@/components/common/EmptyState.vue";
import OrderStatusBadge from "@/components/pedidos/OrderStatusBadge.vue";
import ShipmentTimeline from "@/components/pedidos/ShipmentTimeline.vue";
import { vendedorService } from "@/services/vendedorService";
import { useToastStore } from "@/stores/toastStore";
import type { PedidoEmpresaResponse } from "@/types/checkout";
import type { Envio, SeguimientoEnvio } from "@/types/pedidos";
import { ApiError } from "@/types/api";
import { formatDateTime, formatMoney } from "@/utils/format";

const props = defineProps<{
  tiendaId: number;
}>();

const toast = useToastStore();

const subpedidos = ref<PedidoEmpresaResponse[]>([]);
const enviosPorSubpedido = reactive<Record<number, Envio | undefined>>({});
const seguimientosPorEnvio = reactive<Record<number, SeguimientoEnvio[]>>({});
const expandedEnvioId = ref<number | null>(null);

const loading = ref(true);
const busyKey = ref<string | null>(null);

// Formularios inline de nuevo envío por subpedido
const formCrearAbierto = ref<number | null>(null);
const formEnvio = reactive({
  transportadora: "Envíos Rápidos Bolivia",
  numeroGuia: "",
  fechaEstimadaEntrega: "",
});

// Formulario de evento de seguimiento manual
const formSeguimiento = reactive({
  estado: "EN_TRANSITO",
  ubicacion: "",
  descripcion: "",
});

function defaultEstimatedDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 3);
  return d.toISOString().slice(0, 10);
}

async function cargar() {
  loading.value = true;
  try {
    const [subs, envios] = await Promise.all([
      vendedorService.getSubpedidosDeTienda(props.tiendaId),
      vendedorService.getEnviosVendedor(),
    ]);
    subpedidos.value = subs;

    // Mapear el envío más reciente por subpedido
    for (const key of Object.keys(enviosPorSubpedido)) {
      delete enviosPorSubpedido[Number(key)];
    }
    for (const env of envios) {
      enviosPorSubpedido[env.pedidoEmpresaId] = env;
    }
  } catch (err) {
    toast.error(
      "No se pudieron cargar los pedidos de la tienda",
      err instanceof ApiError ? err.message : "Intentá nuevamente.",
    );
  } finally {
    loading.value = false;
  }
}

watch(() => props.tiendaId, cargar, { immediate: true });
onMounted(() => {
  formEnvio.fechaEstimadaEntrega = defaultEstimatedDate();
});

function abrirCrearEnvio(sub: PedidoEmpresaResponse) {
  formCrearAbierto.value = sub.pedidoEmpresaId;
  formEnvio.transportadora = "Envíos Rápidos Bolivia";
  formEnvio.numeroGuia = `GUIA-${sub.pedidoId}-${sub.pedidoEmpresaId}`;
  formEnvio.fechaEstimadaEntrega = defaultEstimatedDate();
}

async function crearEnvio(sub: PedidoEmpresaResponse) {
  if (!formEnvio.transportadora.trim()) {
    toast.warning("Ingresá el nombre de la transportadora.");
    return;
  }

  busyKey.value = `crear-${sub.pedidoEmpresaId}`;
  try {
    const creado = await vendedorService.crearEnvio({
      pedidoEmpresaId: sub.pedidoEmpresaId,
      transportadora: formEnvio.transportadora.trim(),
      numeroGuia: formEnvio.numeroGuia.trim() || null,
      urlRastreo: formEnvio.numeroGuia.trim()
        ? `https://tracking.enviosrapidos.test/${encodeURIComponent(formEnvio.numeroGuia.trim())}`
        : null,
      costoEnvio: sub.costoEnvio,
      fechaEstimadaEntrega: formEnvio.fechaEstimadaEntrega || null,
    });
    enviosPorSubpedido[sub.pedidoEmpresaId] = creado;
    formCrearAbierto.value = null;
    toast.success(
      "Envío creado",
      `Guía ${creado.numeroGuia ?? creado.envioId} registrada.`,
    );
  } catch (err) {
    toast.error(
      "Error al crear envío",
      err instanceof ApiError ? err.message : "Intentá nuevamente.",
    );
  } finally {
    busyKey.value = null;
  }
}

async function cambiarEstadoEnvio(
  sub: PedidoEmpresaResponse,
  envio: Envio,
  nuevoEstado: "ETIQUETA_CREADA" | "EN_TRANSITO" | "ENTREGADO",
) {
  busyKey.value = `estado-${envio.envioId}`;
  const ahoraIso = new Date().toISOString();
  try {
    const actualizado = await vendedorService.actualizarEnvio(envio.envioId, {
      transportadora: envio.transportadora,
      numeroGuia: envio.numeroGuia,
      urlRastreo: envio.urlRastreo,
      costoEnvio: envio.costoEnvio,
      estadoEnvio: nuevoEstado,
      fechaDespacho:
        nuevoEstado === "EN_TRANSITO"
          ? (envio.fechaDespacho ?? ahoraIso)
          : envio.fechaDespacho,
      fechaEstimadaEntrega: envio.fechaEstimadaEntrega,
      fechaEntregaReal: nuevoEstado === "ENTREGADO" ? ahoraIso : null,
    });

    enviosPorSubpedido[sub.pedidoEmpresaId] = actualizado;
    // Recargar subpedidos para reflejar la sincronización automática de estado (EN_TRANSITO / ENTREGADO)
    subpedidos.value = await vendedorService.getSubpedidosDeTienda(
      props.tiendaId,
    );

    if (expandedEnvioId.value === envio.envioId) {
      seguimientosPorEnvio[envio.envioId] =
        await vendedorService.getSeguimientosDeEnvio(envio.envioId);
    }

    toast.success(
      `Envío actualizado a ${nuevoEstado}`,
      nuevoEstado === "EN_TRANSITO"
        ? "Stock reservado despachado y pedido en tránsito."
        : nuevoEstado === "ENTREGADO"
          ? "Sub-pedido marcado como entregado."
          : "Etiqueta generada.",
    );
  } catch (err) {
    toast.error(
      "No se pudo actualizar el envío",
      err instanceof ApiError ? err.message : "Intentá nuevamente.",
    );
  } finally {
    busyKey.value = null;
  }
}

async function toggleSeguimiento(envio: Envio) {
  if (expandedEnvioId.value === envio.envioId) {
    expandedEnvioId.value = null;
    return;
  }
  expandedEnvioId.value = envio.envioId;
  formSeguimiento.estado =
    envio.estadoEnvio === "ENTREGADO" ? "ENTREGADO" : "EN_TRANSITO";
  formSeguimiento.ubicacion = "";
  formSeguimiento.descripcion = "";
  try {
    seguimientosPorEnvio[envio.envioId] =
      await vendedorService.getSeguimientosDeEnvio(envio.envioId);
  } catch {
    seguimientosPorEnvio[envio.envioId] = [];
  }
}

async function registrarEventoSeguimiento(envio: Envio) {
  if (!formSeguimiento.descripcion.trim()) {
    toast.warning("Ingresá una descripción para el evento de seguimiento.");
    return;
  }

  busyKey.value = `seg-${envio.envioId}`;
  try {
    await vendedorService.agregarSeguimiento({
      envioId: envio.envioId,
      estado: formSeguimiento.estado,
      ubicacion: formSeguimiento.ubicacion.trim() || null,
      descripcion: formSeguimiento.descripcion.trim(),
    });

    const [segs, subs, envios] = await Promise.all([
      vendedorService.getSeguimientosDeEnvio(envio.envioId),
      vendedorService.getSubpedidosDeTienda(props.tiendaId),
      vendedorService.getEnviosVendedor(),
    ]);
    seguimientosPorEnvio[envio.envioId] = segs;
    subpedidos.value = subs;
    for (const e of envios) enviosPorSubpedido[e.pedidoEmpresaId] = e;

    formSeguimiento.ubicacion = "";
    formSeguimiento.descripcion = "";
    toast.success(
      "Seguimiento registrado",
      "Se actualizó la línea de tiempo y estado del pedido.",
    );
  } catch (err) {
    toast.error(
      "Error al registrar seguimiento",
      err instanceof ApiError ? err.message : "Intentá nuevamente.",
    );
  } finally {
    busyKey.value = null;
  }
}

function esCancelado(codigo: string): boolean {
  const upper = codigo.trim().toUpperCase();
  return upper === "CANCELADO" || upper === "ANULADO";
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between">
      <p class="text-xs font-medium text-slate-500">
        {{ subpedidos.length }} sub-pedido{{
          subpedidos.length === 1 ? "" : "s"
        }}
        recibido{{ subpedidos.length === 1 ? "" : "s" }}
      </p>
      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        @click="cargar"
      >
        <RefreshCw class="h-3.5 w-3.5" :class="loading ? 'animate-spin' : ''" />
        Actualizar
      </button>
    </div>

    <div v-if="loading" class="space-y-4">
      <div
        v-for="n in 2"
        :key="n"
        class="h-44 animate-pulse rounded-2xl bg-slate-200"
      />
    </div>

    <EmptyState
      v-else-if="subpedidos.length === 0"
      title="Aún no tenés pedidos en esta tienda"
      description="Cuando los compradores confirmen pedidos con tus productos aparecerán aquí para despacharlos."
    >
      <template #icon><Truck class="h-6 w-6" /></template>
    </EmptyState>

    <div v-else class="space-y-4">
      <article
        v-for="sub in subpedidos"
        :key="sub.pedidoEmpresaId"
        class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
      >
        <!-- Cabecera subpedido -->
        <div
          class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/80 px-5 py-3.5"
        >
          <div class="flex flex-wrap items-center gap-2.5">
            <span class="font-mono text-sm font-extrabold text-slate-900">
              Sub-pedido #{{ sub.pedidoEmpresaId }}
            </span>
            <RouterLink
              :to="`/mis-pedidos/${sub.pedidoId}`"
              class="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 text-xs font-medium text-indigo-600 ring-1 ring-slate-200 hover:underline"
            >
              Pedido #{{ sub.pedidoId }}
              <ExternalLink class="h-3 w-3" />
            </RouterLink>
            <OrderStatusBadge
              :codigo="sub.estadoCodigo"
              :label="sub.estadoNombre"
            />
          </div>

          <span class="text-xs text-slate-500">{{
            formatDateTime(sub.creadoEn)
          }}</span>
        </div>

        <div class="space-y-4 p-5">
          <!-- Detalles de productos -->
          <ul class="divide-y divide-slate-100 text-xs">
            <li
              v-for="det in sub.detalles"
              :key="det.pedidoDetalleId"
              class="flex items-center justify-between gap-2 py-2"
            >
              <div>
                <span class="font-semibold text-slate-900">
                  {{ det.cantidad }} × {{ det.nombreProducto }}
                </span>
                <span class="ml-1.5 font-mono text-[11px] text-slate-400"
                  >({{ det.sku }})</span
                >
              </div>
              <span class="font-bold text-slate-800">{{
                formatMoney(det.subtotalLinea)
              }}</span>
            </li>
          </ul>

          <!-- Resumen financiero vendedor -->
          <div
            class="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-2.5 text-xs"
          >
            <div class="flex flex-wrap gap-4 text-slate-600">
              <span
                >Subtotal:
                <strong>{{ formatMoney(sub.subtotal) }}</strong></span
              >
              <span v-if="sub.descuento > 0" class="text-emerald-700">
                Cupón: <strong>-{{ formatMoney(sub.descuento) }}</strong>
              </span>
              <span
                >Envío: <strong>{{ formatMoney(sub.costoEnvio) }}</strong></span
              >
              <span>
                Comisión ({{ sub.porcentajeComisionAplicado }}%):
                <strong>-{{ formatMoney(sub.montoComision) }}</strong>
              </span>
            </div>
            <span class="font-extrabold text-emerald-700">
              Neto empresa: {{ formatMoney(sub.montoNetoEmpresa) }}
            </span>
          </div>

          <!-- Gestión de Envío -->
          <div
            v-if="!esCancelado(sub.estadoCodigo)"
            class="border-t border-slate-100 pt-4"
          >
            <!-- Caso A: Ya existe envío -->
            <template v-if="enviosPorSubpedido[sub.pedidoEmpresaId]">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div class="flex flex-wrap items-center gap-2 text-xs">
                  <Truck class="h-4 w-4 text-indigo-600" />
                  <span class="font-bold text-slate-900">
                    {{
                      enviosPorSubpedido[sub.pedidoEmpresaId]!.transportadora
                    }}
                  </span>
                  <span
                    v-if="enviosPorSubpedido[sub.pedidoEmpresaId]!.numeroGuia"
                    class="font-mono text-slate-500"
                  >
                    · Guía
                    {{ enviosPorSubpedido[sub.pedidoEmpresaId]!.numeroGuia }}
                  </span>
                  <OrderStatusBadge
                    :codigo="
                      enviosPorSubpedido[sub.pedidoEmpresaId]!.estadoEnvio
                    "
                  />
                </div>

                <!-- Botones rápidos de transición -->
                <div class="flex flex-wrap items-center gap-2">
                  <button
                    v-if="
                      enviosPorSubpedido[sub.pedidoEmpresaId]!.estadoEnvio ===
                      'PENDIENTE'
                    "
                    type="button"
                    :disabled="
                      busyKey ===
                      `estado-${enviosPorSubpedido[sub.pedidoEmpresaId]!.envioId}`
                    "
                    class="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    @click="
                      cambiarEstadoEnvio(
                        sub,
                        enviosPorSubpedido[sub.pedidoEmpresaId]!,
                        'ETIQUETA_CREADA',
                      )
                    "
                  >
                    Generar etiqueta
                  </button>

                  <button
                    v-if="
                      enviosPorSubpedido[sub.pedidoEmpresaId]!.estadoEnvio ===
                        'PENDIENTE' ||
                      enviosPorSubpedido[sub.pedidoEmpresaId]!.estadoEnvio ===
                        'ETIQUETA_CREADA'
                    "
                    type="button"
                    :disabled="
                      busyKey ===
                      `estado-${enviosPorSubpedido[sub.pedidoEmpresaId]!.envioId}`
                    "
                    class="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
                    @click="
                      cambiarEstadoEnvio(
                        sub,
                        enviosPorSubpedido[sub.pedidoEmpresaId]!,
                        'EN_TRANSITO',
                      )
                    "
                  >
                    <Send class="h-3.5 w-3.5" />
                    Despachar (EN_TRANSITO)
                  </button>

                  <button
                    v-if="
                      enviosPorSubpedido[sub.pedidoEmpresaId]!.estadoEnvio ===
                      'EN_TRANSITO'
                    "
                    type="button"
                    :disabled="
                      busyKey ===
                      `estado-${enviosPorSubpedido[sub.pedidoEmpresaId]!.envioId}`
                    "
                    class="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50"
                    @click="
                      cambiarEstadoEnvio(
                        sub,
                        enviosPorSubpedido[sub.pedidoEmpresaId]!,
                        'ENTREGADO',
                      )
                    "
                  >
                    <PackageCheck class="h-3.5 w-3.5" />
                    Marcar ENTREGADO
                  </button>

                  <button
                    type="button"
                    class="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    @click="
                      toggleSeguimiento(
                        enviosPorSubpedido[sub.pedidoEmpresaId]!,
                      )
                    "
                  >
                    Seguimiento
                    <ChevronUp
                      v-if="
                        expandedEnvioId ===
                        enviosPorSubpedido[sub.pedidoEmpresaId]!.envioId
                      "
                      class="h-3.5 w-3.5"
                    />
                    <ChevronDown v-else class="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <!-- Panel expandible de seguimiento -->
              <div
                v-if="
                  expandedEnvioId ===
                  enviosPorSubpedido[sub.pedidoEmpresaId]!.envioId
                "
                class="mt-4 space-y-4"
              >
                <ShipmentTimeline
                  :envio="enviosPorSubpedido[sub.pedidoEmpresaId]!"
                  :seguimientos="
                    seguimientosPorEnvio[
                      enviosPorSubpedido[sub.pedidoEmpresaId]!.envioId
                    ] ?? []
                  "
                />

                <form
                  class="grid gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5 sm:grid-cols-4"
                  @submit.prevent="
                    registrarEventoSeguimiento(
                      enviosPorSubpedido[sub.pedidoEmpresaId]!,
                    )
                  "
                >
                  <select
                    v-model="formSeguimiento.estado"
                    class="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="ETIQUETA_CREADA">ETIQUETA_CREADA</option>
                    <option value="EN_TRANSITO">EN_TRANSITO</option>
                    <option value="ENTREGADO">ENTREGADO</option>
                  </select>
                  <input
                    v-model="formSeguimiento.ubicacion"
                    type="text"
                    placeholder="Ubicación (ej. Hub Santa Cruz)"
                    class="rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
                  />
                  <input
                    v-model="formSeguimiento.descripcion"
                    type="text"
                    placeholder="Descripción del evento..."
                    class="rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    :disabled="
                      busyKey ===
                      `seg-${enviosPorSubpedido[sub.pedidoEmpresaId]!.envioId}`
                    "
                    class="rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    Agregar evento
                  </button>
                </form>
              </div>
            </template>

            <!-- Caso B: Aún no tiene envío -->
            <template v-else>
              <div
                v-if="formCrearAbierto === sub.pedidoEmpresaId"
                class="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4"
              >
                <p class="text-xs font-bold text-slate-900">
                  Registrar guía de envío
                </p>
                <form
                  class="mt-3 grid gap-3 sm:grid-cols-4"
                  @submit.prevent="crearEnvio(sub)"
                >
                  <input
                    v-model="formEnvio.transportadora"
                    type="text"
                    placeholder="Transportadora"
                    class="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
                  />
                  <input
                    v-model="formEnvio.numeroGuia"
                    type="text"
                    placeholder="Número de guía"
                    class="rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs focus:border-indigo-500 focus:outline-none"
                  />
                  <input
                    v-model="formEnvio.fechaEstimadaEntrega"
                    type="date"
                    class="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
                  />
                  <div class="flex gap-2">
                    <button
                      type="submit"
                      :disabled="busyKey === `crear-${sub.pedidoEmpresaId}`"
                      class="flex-1 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                    >
                      Crear envío
                    </button>
                    <button
                      type="button"
                      class="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600"
                      @click="formCrearAbierto = null"
                    >
                      Cancelar
                    </button>
                  </div>
                </form>
              </div>

              <div v-else class="flex items-center justify-between">
                <span class="text-xs text-slate-500"
                  >Sin envío registrado todavía.</span
                >
                <button
                  type="button"
                  class="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                  @click="abrirCrearEnvio(sub)"
                >
                  <Plus class="h-3.5 w-3.5" />
                  Crear envío
                </button>
              </div>
            </template>
          </div>
        </div>
      </article>
    </div>
  </div>
</template>

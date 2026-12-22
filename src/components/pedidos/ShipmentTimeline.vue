<script setup lang="ts">
import { computed } from "vue";
import {
  Truck,
  MapPin,
  ExternalLink,
  Calendar,
  CheckCircle2,
} from "lucide-vue-next";
import type { Envio, SeguimientoEnvio } from "@/types/pedidos";
import { formatDateTime, formatShortDate } from "@/utils/format";
import OrderStatusBadge from "./OrderStatusBadge.vue";

const props = defineProps<{
  envio: Envio;
  seguimientos: SeguimientoEnvio[];
}>();

const eventosOrdenados = computed(() =>
  [...props.seguimientos].sort(
    (a, b) =>
      new Date(b.fechaEvento).getTime() - new Date(a.fechaEvento).getTime(),
  ),
);
</script>

<template>
  <div class="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <Truck class="h-4 w-4 text-indigo-600" />
        <span class="text-xs font-bold text-slate-900">{{
          envio.transportadora
        }}</span>
        <span
          v-if="envio.numeroGuia"
          class="rounded bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200"
        >
          Guía: {{ envio.numeroGuia }}
        </span>
      </div>
      <OrderStatusBadge :codigo="envio.estadoEnvio" />
    </div>

    <div
      class="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500"
    >
      <span v-if="envio.fechaDespacho" class="inline-flex items-center gap-1">
        <Calendar class="h-3.5 w-3.5 text-slate-400" />
        Despachado: {{ formatDateTime(envio.fechaDespacho) }}
      </span>
      <span
        v-if="envio.fechaEstimadaEntrega"
        class="inline-flex items-center gap-1"
      >
        <Calendar class="h-3.5 w-3.5 text-slate-400" />
        Entrega estimada: {{ formatShortDate(envio.fechaEstimadaEntrega) }}
      </span>
      <span
        v-if="envio.fechaEntregaReal"
        class="inline-flex items-center gap-1 font-semibold text-emerald-700"
      >
        <CheckCircle2 class="h-3.5 w-3.5" />
        Entregado: {{ formatDateTime(envio.fechaEntregaReal) }}
      </span>
      <a
        v-if="envio.urlRastreo"
        :href="envio.urlRastreo"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
      >
        Rastreo externo
        <ExternalLink class="h-3 w-3" />
      </a>
    </div>

    <!-- Línea de tiempo -->
    <ol
      v-if="eventosOrdenados.length > 0"
      class="relative mt-4 ml-2 border-l-2 border-indigo-200 space-y-3.5 pl-4"
    >
      <li
        v-for="(ev, idx) in eventosOrdenados"
        :key="ev.seguimientoId"
        class="relative"
      >
        <span
          class="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full ring-4 ring-slate-50"
          :class="idx === 0 ? 'bg-indigo-600' : 'bg-slate-300'"
        />
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-bold text-slate-800">{{ ev.estado }}</span>
          <span class="text-[11px] text-slate-400">{{
            formatDateTime(ev.fechaEvento)
          }}</span>
        </div>
        <p class="mt-0.5 text-xs text-slate-600">{{ ev.descripcion }}</p>
        <p
          v-if="ev.ubicacion"
          class="mt-0.5 inline-flex items-center gap-1 text-[11px] text-slate-500"
        >
          <MapPin class="h-3 w-3 text-slate-400" />
          {{ ev.ubicacion }}
        </p>
      </li>
    </ol>
    <p v-else class="mt-3 text-xs text-slate-500">
      El envío fue registrado y pronto tendrá eventos de seguimiento.
    </p>
  </div>
</template>

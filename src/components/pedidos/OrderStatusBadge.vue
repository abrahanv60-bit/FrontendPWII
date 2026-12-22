<script setup lang="ts">
import { computed } from "vue";

const props = defineProps<{
  codigo: string;
  label?: string;
}>();

const normalized = computed(() => (props.codigo || "").trim().toUpperCase());

const badgeStyle = computed(() => {
  switch (normalized.value) {
    case "ENTREGADO":
    case "COMPLETADO":
    case "CAPTURADO":
    case "VERIFICADA":
    case "ACTIVO":
    case "ACTIVA":
      return "bg-emerald-50 text-emerald-700 ring-emerald-600/20";
    case "PAGADO":
    case "AUTORIZADO":
      return "bg-indigo-50 text-indigo-700 ring-indigo-600/20";
    case "EN_TRANSITO":
    case "ENVIADO":
    case "DESPACHADO":
    case "ETIQUETA_CREADA":
      return "bg-sky-50 text-sky-700 ring-sky-600/20";
    case "CANCELADO":
    case "ANULADO":
    case "FALLIDO":
    case "RECHAZADA":
    case "BLOQUEADA":
    case "SUSPENDIDO":
    case "DEVUELTO":
      return "bg-rose-50 text-rose-700 ring-rose-600/20";
    default:
      return "bg-amber-50 text-amber-700 ring-amber-600/20";
  }
});
</script>

<template>
  <span
    class="inline-flex items-center rounded-lg px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset"
    :class="badgeStyle"
  >
    {{ label || codigo }}
  </span>
</template>

<script setup lang="ts">
import { computed } from "vue";

const props = defineProps<{ stock: number }>();

const estado = computed(() => {
  if (props.stock <= 0)
    return { label: "Sin stock", cls: "bg-rose-50 text-rose-700" };
  if (props.stock <= 10)
    return {
      label: `Últimas ${props.stock} u.`,
      cls: "bg-amber-50 text-amber-700",
    };
  return {
    label: `${props.stock} disponibles`,
    cls: "bg-emerald-50 text-emerald-700",
  };
});
</script>

<template>
  <span
    class="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold"
    :class="estado.cls"
  >
    {{ estado.label }}
  </span>
</template>

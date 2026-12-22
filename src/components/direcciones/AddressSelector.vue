<script setup lang="ts">
import { ref } from "vue";
import { MapPin, Plus, CheckCircle2 } from "lucide-vue-next";
import type { Direccion } from "@/types/direccion";
import AddressFormModal from "./AddressFormModal.vue";

defineProps<{
  direcciones: Direccion[];
  modelValue: number | null;
  loading?: boolean;
}>();

const emit = defineEmits<{
  "update:modelValue": [direccionId: number];
  created: [direccion: Direccion];
}>();

const modalOpen = ref(false);

function handleSaved(nueva: Direccion) {
  modalOpen.value = false;
  emit("created", nueva);
  emit("update:modelValue", nueva.direccionId);
}
</script>

<template>
  <div class="rounded-2xl border border-slate-200 bg-white p-5">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <MapPin class="h-5 w-5 text-indigo-600" />
        <h2 class="text-base font-bold text-slate-900">
          1. Dirección de entrega
        </h2>
      </div>
      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
        @click="modalOpen = true"
      >
        <Plus class="h-3.5 w-3.5" />
        Nueva dirección
      </button>
    </div>

    <div v-if="loading" class="mt-4 grid gap-3 sm:grid-cols-2">
      <div
        v-for="n in 2"
        :key="n"
        class="h-24 animate-pulse rounded-xl bg-slate-100"
      />
    </div>

    <div
      v-else-if="direcciones.length === 0"
      class="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center"
    >
      <p class="text-sm font-medium text-slate-700">
        Todavía no tenés direcciones guardadas.
      </p>
      <p class="mt-1 text-xs text-slate-500">
        Agregá una dirección para calcular y despachar tu pedido.
      </p>
      <button
        type="button"
        class="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
        @click="modalOpen = true"
      >
        <Plus class="h-4 w-4" />
        Agregar mi primera dirección
      </button>
    </div>

    <div v-else class="mt-4 grid gap-3 sm:grid-cols-2">
      <button
        v-for="dir in direcciones"
        :key="dir.direccionId"
        type="button"
        class="relative flex flex-col items-start rounded-xl border p-3.5 text-left transition"
        :class="
          modelValue === dir.direccionId
            ? 'border-indigo-600 bg-indigo-50/40 ring-2 ring-indigo-600/20'
            : 'border-slate-200 bg-white hover:border-indigo-300'
        "
        @click="emit('update:modelValue', dir.direccionId)"
      >
        <div class="flex w-full items-center justify-between gap-2">
          <div class="flex items-center gap-1.5">
            <span class="text-xs font-bold text-slate-900">{{
              dir.alias || "Dirección"
            }}</span>
            <span
              v-if="dir.esPrincipal"
              class="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700"
            >
              Principal
            </span>
          </div>
          <CheckCircle2
            v-if="modelValue === dir.direccionId"
            class="h-4 w-4 shrink-0 text-indigo-600"
          />
        </div>
        <p class="mt-1.5 line-clamp-2 text-xs text-slate-700">
          {{ dir.lineaDireccion1 }}
        </p>
        <p v-if="dir.lineaDireccion2" class="truncate text-xs text-slate-500">
          {{ dir.lineaDireccion2 }}
        </p>
        <p class="mt-1 text-[11px] text-slate-500">
          {{ dir.ciudad }}, {{ dir.departamentoEstado }} ({{ dir.paisIso }})
        </p>
      </button>
    </div>

    <AddressFormModal
      :open="modalOpen"
      @close="modalOpen = false"
      @saved="handleSaved"
    />
  </div>
</template>

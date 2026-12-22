<script setup lang="ts">
import { ref, watch } from "vue";
import { AlertTriangle, X } from "lucide-vue-next";

const props = defineProps<{
  open: boolean;
  numeroPedido: string;
  loading?: boolean;
}>();

const emit = defineEmits<{
  close: [];
  confirm: [motivo: string];
}>();

const motivo = ref("");

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) motivo.value = "";
  },
);
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      @click.self="emit('close')"
    >
      <div
        class="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-center gap-3">
            <div
              class="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600"
            >
              <AlertTriangle class="h-5 w-5" />
            </div>
            <div>
              <h2 class="text-base font-bold text-slate-900">
                Cancelar pedido
              </h2>
              <p class="font-mono text-xs text-slate-500">{{ numeroPedido }}</p>
            </div>
          </div>
          <button
            type="button"
            class="rounded-xl p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            @click="emit('close')"
          >
            <X class="h-5 w-5" />
          </button>
        </div>

        <p class="mt-4 text-xs leading-relaxed text-slate-600">
          ¿Estás seguro de que querés cancelar este pedido? El stock reservado
          se liberará automáticamente y la acción no se puede deshacer.
        </p>

        <div class="mt-4">
          <label class="block text-xs font-semibold text-slate-700">
            Motivo de cancelación
            <span class="font-normal text-slate-400">(opcional)</span>
          </label>
          <textarea
            v-model="motivo"
            rows="2"
            maxlength="500"
            placeholder="Ej: Me equivoqué de variante o dirección..."
            class="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 focus:outline-none"
          />
        </div>

        <div class="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            :disabled="loading"
            class="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            @click="emit('close')"
          >
            Volver
          </button>
          <button
            type="button"
            :disabled="loading"
            class="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-60"
            @click="emit('confirm', motivo)"
          >
            {{ loading ? "Cancelando..." : "Sí, cancelar pedido" }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

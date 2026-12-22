<script setup lang="ts">
import { computed } from "vue";
import { ChevronLeft, ChevronRight } from "lucide-vue-next";

const props = defineProps<{
  page: number;
  pageSize: number;
  total: number;
}>();

const emit = defineEmits<{
  change: [newPage: number];
}>();

const totalPages = computed(() =>
  Math.max(1, Math.ceil(props.total / Math.max(1, props.pageSize))),
);

const rangeLabel = computed(() => {
  if (props.total === 0) return "0 resultados";
  const start = (props.page - 1) * props.pageSize + 1;
  const end = Math.min(props.total, props.page * props.pageSize);
  return `Mostrando ${start}–${end} de ${props.total}`;
});

const visiblePages = computed(() => {
  const totalP = totalPages.value;
  const current = props.page;
  const pages: number[] = [];
  const start = Math.max(1, current - 2);
  const end = Math.min(totalP, start + 4);
  for (let p = Math.max(1, end - 4); p <= end; p++) {
    pages.push(p);
  }
  return pages;
});

function goTo(target: number) {
  if (target < 1 || target > totalPages.value || target === props.page) return;
  emit("change", target);
}
</script>

<template>
  <div
    v-if="total > 0"
    class="flex flex-col items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 sm:flex-row"
  >
    <p class="text-xs font-medium text-slate-600">{{ rangeLabel }}</p>

    <nav
      v-if="totalPages > 1"
      class="flex items-center gap-1"
      aria-label="Paginación"
    >
      <button
        type="button"
        :disabled="page <= 1"
        class="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        @click="goTo(page - 1)"
      >
        <ChevronLeft class="h-4 w-4" />
        Anterior
      </button>

      <button
        v-for="p in visiblePages"
        :key="p"
        type="button"
        class="h-8 min-w-8 rounded-lg px-2.5 text-xs font-semibold transition"
        :class="
          p === page
            ? 'bg-indigo-600 text-white shadow-sm'
            : 'text-slate-700 hover:bg-slate-100'
        "
        @click="goTo(p)"
      >
        {{ p }}
      </button>

      <button
        type="button"
        :disabled="page >= totalPages"
        class="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        @click="goTo(page + 1)"
      >
        Siguiente
        <ChevronRight class="h-4 w-4" />
      </button>
    </nav>
  </div>
</template>

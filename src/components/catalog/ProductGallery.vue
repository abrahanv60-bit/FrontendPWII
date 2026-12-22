<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { ImageOff } from "lucide-vue-next";
import type { ProductoImagen } from "@/types/catalogo";

const props = defineProps<{
  imagenes: ProductoImagen[];
  nombre: string;
  /** Si la variante seleccionada tiene imagen propia, se prioriza. */
  varianteId?: number | null;
}>();

const ordenadas = computed(() =>
  [...props.imagenes].sort(
    (a, b) => Number(b.esPortada) - Number(a.esPortada) || a.orden - b.orden,
  ),
);

const activeIndex = ref(0);

watch(
  () => props.varianteId,
  (vid) => {
    if (!vid) return;
    const idx = ordenadas.value.findIndex((i) => i.varianteId === vid);
    if (idx >= 0) activeIndex.value = idx;
  },
);

const activa = computed(
  () => ordenadas.value[activeIndex.value] ?? ordenadas.value[0],
);
</script>

<template>
  <div>
    <div
      class="aspect-square overflow-hidden rounded-3xl border border-slate-200 bg-slate-100"
    >
      <img
        v-if="activa"
        :src="activa.url"
        :alt="activa.textoAlternativo ?? nombre"
        class="h-full w-full object-cover"
      />
      <div
        v-else
        class="flex h-full w-full items-center justify-center text-slate-300"
      >
        <ImageOff class="h-14 w-14" />
      </div>
    </div>

    <div
      v-if="ordenadas.length > 1"
      class="mt-3 flex gap-2.5 overflow-x-auto pb-1"
    >
      <button
        v-for="(img, idx) in ordenadas"
        :key="img.imagenId"
        type="button"
        class="h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition"
        :class="
          idx === activeIndex
            ? 'border-indigo-600'
            : 'border-transparent opacity-70 hover:opacity-100'
        "
        :aria-label="`Ver imagen ${idx + 1}`"
        @click="activeIndex = idx"
      >
        <img
          :src="img.url"
          :alt="img.textoAlternativo ?? nombre"
          class="h-full w-full object-cover"
        />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { ProductoVariante } from "@/types/catalogo";
import { formatAtributoValor } from "@/utils/format";

const props = defineProps<{
  variantes: ProductoVariante[];
  modelValue: number | null;
}>();

const emit = defineEmits<{
  "update:modelValue": [varianteId: number];
}>();

interface GrupoAtributo {
  atributoId: number;
  nombre: string;
  valores: { valor: string; etiqueta: string }[];
}

const seleccionada = computed(
  () =>
    props.variantes.find((v) => v.varianteId === props.modelValue) ??
    props.variantes[0],
);

/** Agrupa los atributos de todas las variantes (Color, Talla, Capacidad...) con sus valores únicos. */
const grupos = computed<GrupoAtributo[]>(() => {
  const mapa = new Map<number, GrupoAtributo>();
  for (const v of props.variantes) {
    for (const a of v.atributos) {
      let g = mapa.get(a.atributoId);
      if (!g) {
        g = { atributoId: a.atributoId, nombre: a.atributoNombre, valores: [] };
        mapa.set(a.atributoId, g);
      }
      if (!g.valores.some((x) => x.valor === a.valor)) {
        g.valores.push({
          valor: a.valor,
          etiqueta: formatAtributoValor(a.valor, a.unidadMedida),
        });
      }
    }
  }
  return [...mapa.values()];
});

function valorActual(atributoId: number): string | undefined {
  return seleccionada.value?.atributos.find((a) => a.atributoId === atributoId)
    ?.valor;
}

/** Busca la mejor variante que tenga el valor elegido, conservando el resto de atributos actuales si es posible. */
function encontrarVariante(
  atributoId: number,
  valor: string,
): ProductoVariante | undefined {
  const candidatas = props.variantes.filter((v) =>
    v.atributos.some((a) => a.atributoId === atributoId && a.valor === valor),
  );
  if (candidatas.length === 0) return undefined;

  const actuales = seleccionada.value?.atributos ?? [];
  let mejor = candidatas[0];
  let mejorScore = -1;
  for (const c of candidatas) {
    const score = actuales.filter(
      (a) =>
        a.atributoId !== atributoId &&
        c.atributos.some(
          (x) => x.atributoId === a.atributoId && x.valor === a.valor,
        ),
    ).length;
    if (score > mejorScore) {
      mejor = c;
      mejorScore = score;
    }
  }
  return mejor;
}

function seleccionar(atributoId: number, valor: string) {
  const v = encontrarVariante(atributoId, valor);
  if (v) emit("update:modelValue", v.varianteId);
}

function disponible(atributoId: number, valor: string): boolean {
  const v = encontrarVariante(atributoId, valor);
  return Boolean(v && v.stockDisponible > 0);
}
</script>

<template>
  <div class="space-y-5">
    <div v-for="g in grupos" :key="g.atributoId">
      <p class="text-xs font-semibold text-slate-700">
        {{ g.nombre }}:
        <span class="font-bold text-slate-900">{{
          valorActual(g.atributoId) ?? "—"
        }}</span>
      </p>
      <div class="mt-2 flex flex-wrap gap-2">
        <button
          v-for="val in g.valores"
          :key="val.valor"
          type="button"
          class="rounded-xl border px-3.5 py-2 text-xs font-semibold transition"
          :class="[
            valorActual(g.atributoId) === val.valor
              ? 'border-indigo-600 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-600/20'
              : 'border-slate-300 bg-white text-slate-700 hover:border-indigo-300',
            !disponible(g.atributoId, val.valor)
              ? 'line-through opacity-50'
              : '',
          ]"
          @click="seleccionar(g.atributoId, val.valor)"
        >
          {{ val.etiqueta }}
        </button>
      </div>
    </div>

    <!-- Variantes sin atributos: selector simple por SKU -->
    <div v-if="grupos.length === 0 && variantes.length > 1">
      <p class="text-xs font-semibold text-slate-700">Variante</p>
      <div class="mt-2 flex flex-wrap gap-2">
        <button
          v-for="v in variantes"
          :key="v.varianteId"
          type="button"
          class="rounded-xl border px-3.5 py-2 font-mono text-xs font-semibold transition"
          :class="
            v.varianteId === seleccionada?.varianteId
              ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
              : 'border-slate-300 text-slate-700 hover:border-indigo-300'
          "
          @click="emit('update:modelValue', v.varianteId)"
        >
          {{ v.sku }}
        </button>
      </div>
    </div>
  </div>
</template>

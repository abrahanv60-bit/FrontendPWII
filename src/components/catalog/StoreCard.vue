<script setup lang="ts">
import { Star, Clock, Store } from "lucide-vue-next";
import type { Tienda } from "@/types/tienda";

defineProps<{ tienda: Tienda }>();
</script>

<template>
  <RouterLink
    :to="`/tiendas/${tienda.slug}`"
    class="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-0.5 hover:shadow-lg"
  >
    <div class="relative h-28 bg-gradient-to-r from-indigo-500 to-violet-500">
      <img
        v-if="tienda.bannerUrl"
        :src="tienda.bannerUrl"
        :alt="`Banner de ${tienda.nombreTienda}`"
        loading="lazy"
        class="h-full w-full object-cover opacity-90 transition group-hover:opacity-100"
      />
    </div>
    <div class="relative px-5 pb-5">
      <div class="-mt-8 flex items-end gap-3">
        <img
          v-if="tienda.logoUrl"
          :src="tienda.logoUrl"
          :alt="tienda.nombreTienda"
          class="h-16 w-16 rounded-2xl border-4 border-white object-cover shadow-sm"
        />
        <div
          v-else
          class="flex h-16 w-16 items-center justify-center rounded-2xl border-4 border-white bg-indigo-50 text-indigo-600"
        >
          <Store class="h-6 w-6" />
        </div>
      </div>
      <h3
        class="mt-3 text-base font-bold text-slate-900 group-hover:text-indigo-700"
      >
        {{ tienda.nombreTienda }}
      </h3>
      <p class="mt-1 line-clamp-2 text-xs text-slate-500">
        {{ tienda.descripcion }}
      </p>
      <div
        class="mt-3 flex items-center gap-4 text-xs font-medium text-slate-600"
      >
        <span class="inline-flex items-center gap-1">
          <Star class="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
          {{ tienda.calificacionPromedio.toFixed(1) }}
        </span>
        <span class="inline-flex items-center gap-1">
          <Clock class="h-3.5 w-3.5 text-slate-400" />
          Despacho en {{ tienda.tiempoPreparacionHoras }} h
        </span>
      </div>
    </div>
  </RouterLink>
</template>

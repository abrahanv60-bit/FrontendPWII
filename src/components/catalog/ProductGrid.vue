<script setup lang="ts">
import type { Producto } from "@/types/catalogo";
import ProductCard from "./ProductCard.vue";

withDefaults(
  defineProps<{
    productos: Producto[];
    loading?: boolean;
    skeletonCount?: number;
  }>(),
  { loading: false, skeletonCount: 8 },
);
</script>

<template>
  <div class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
    <template v-if="loading">
      <div
        v-for="n in skeletonCount"
        :key="`sk-${n}`"
        class="animate-pulse overflow-hidden rounded-2xl border border-slate-200 bg-white"
      >
        <div class="aspect-square bg-slate-200" />
        <div class="space-y-2 p-4">
          <div class="h-3 w-1/2 rounded bg-slate-200" />
          <div class="h-4 w-4/5 rounded bg-slate-200" />
          <div class="h-4 w-1/3 rounded bg-slate-200" />
        </div>
      </div>
    </template>
    <ProductCard
      v-for="p in productos"
      v-else
      :key="p.productoId"
      :producto="p"
    />
  </div>
</template>

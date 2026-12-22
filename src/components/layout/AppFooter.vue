<script setup lang="ts">
import { ShoppingBag } from "lucide-vue-next";
</script>

<template>
  <footer class="mt-auto border-t border-slate-200 bg-white">
    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div class="flex flex-col items-center justify-between gap-4 sm:flex-row">
        <div class="flex items-center gap-2.5">
          <div
            class="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white"
          >
            <ShoppingBag class="h-4 w-4" />
          </div>
          <span class="text-sm font-bold text-slate-900">
            Andina<span class="text-indigo-600">Market</span>
          </span>
          <span class="text-xs text-slate-400"
            >· Marketplace Multi-Empresa</span
          >
        </div>

        <div class="flex items-center gap-5 text-xs font-medium text-slate-500">
          <RouterLink to="/" class="hover:text-indigo-600">Inicio</RouterLink>
          <RouterLink to="/productos" class="hover:text-indigo-600"
            >Catálogo</RouterLink
          >
          <RouterLink
            to="/tiendas/tecnoandina-store"
            class="hover:text-indigo-600"
          >
            TecnoAndina
          </RouterLink>
          <RouterLink to="/tiendas/casa-estilo" class="hover:text-indigo-600">
            Casa & Estilo
          </RouterLink>
        </div>
      </div>
    </div>
  </footer>
</template>

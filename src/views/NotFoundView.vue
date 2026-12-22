<script setup lang="ts">
import { Compass } from "lucide-vue-next";
</script>

<template>
  <div
    class="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center"
  >
    <div
      class="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600"
    >
      <Compass class="h-7 w-7" />
    </div>
    <p class="mt-5 text-sm font-bold text-indigo-600">Error 404</p>
    <h1 class="mt-1 text-3xl font-extrabold text-slate-900">
      Página no encontrada
    </h1>
    <p class="mt-2 text-sm text-slate-500">
      La dirección que ingresaste no existe o fue movida.
    </p>
    <RouterLink
      to="/"
      class="mt-6 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
    >
      Volver al inicio
    </RouterLink>
  </div>
</template>

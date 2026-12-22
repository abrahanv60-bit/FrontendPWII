<script setup lang="ts">
import { Terminal } from "lucide-vue-next";

export interface DemoAccount {
  label: string;
  roleBadge: string;
  email: string;
  password: string;
}

const isDev = import.meta.env.DEV;

const demoAccounts: DemoAccount[] = [
  {
    label: "Comprador 1 (María)",
    roleBadge: "COMPRADOR",
    email: "comprador1@marketplace.test",
    password: "Comprador123!",
  },
  {
    label: "Comprador 2 (Jorge)",
    roleBadge: "COMPRADOR",
    email: "comprador2@marketplace.test",
    password: "Comprador123!",
  },
  {
    label: "Vendedor TecnoAndina",
    roleBadge: "DUEÑO",
    email: "vendedor.tech@marketplace.test",
    password: "Vendedor123!",
  },
  {
    label: "Vendedor Casa & Estilo",
    roleBadge: "DUEÑO",
    email: "vendedor.moda@marketplace.test",
    password: "Vendedor123!",
  },
  {
    label: "Admin Plataforma",
    roleBadge: "ADMIN",
    email: "admin@marketplace.test",
    password: "Admin123!",
  },
];

defineEmits<{
  select: [account: DemoAccount];
}>();
</script>

<template>
  <div
    v-if="isDev"
    class="mt-6 rounded-2xl border border-slate-200 bg-slate-50/90 p-4"
  >
    <div
      class="flex items-center gap-2 text-xs font-semibold tracking-wide text-slate-600 uppercase"
    >
      <Terminal class="h-3.5 w-3.5 text-indigo-600" />
      Acceso rápido de desarrollo (Seeding Fase 3)
    </div>
    <p class="mt-1 text-xs text-slate-500">
      Hacé clic en una cuenta de prueba para autocompletar sus credenciales:
    </p>

    <div class="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
      <button
        v-for="acc in demoAccounts"
        :key="acc.email"
        type="button"
        class="flex flex-col items-start rounded-xl border border-slate-200 bg-white px-3 py-2 text-left transition hover:border-indigo-300 hover:bg-indigo-50/40"
        @click="$emit('select', acc)"
      >
        <div class="flex w-full items-center justify-between gap-1">
          <span class="truncate text-xs font-semibold text-slate-800">{{
            acc.label
          }}</span>
          <span
            class="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600"
          >
            {{ acc.roleBadge }}
          </span>
        </div>
        <span
          class="mt-0.5 w-full truncate font-mono text-[11px] text-slate-500"
        >
          {{ acc.email }}
        </span>
      </button>
    </div>
  </div>
</template>

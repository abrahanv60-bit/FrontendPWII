<script setup lang="ts">
import { ref } from "vue";
import { CreditCard, Building2, Users, ShieldCheck } from "lucide-vue-next";
import AdminPaymentsTab from "@/components/admin/AdminPaymentsTab.vue";
import AdminCompaniesTab from "@/components/admin/AdminCompaniesTab.vue";
import AdminUsersTab from "@/components/admin/AdminUsersTab.vue";

type AdminTab = "pagos" | "empresas" | "usuarios";

const activeTab = ref<AdminTab>("pagos");
</script>

<template>
  <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
    <div>
      <span
        class="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700"
      >
        <ShieldCheck class="h-3.5 w-3.5" />
        Administración de Plataforma
      </span>
      <h1 class="mt-2 text-2xl font-extrabold text-slate-900">
        Panel de Administrador
      </h1>
      <p class="mt-0.5 text-sm text-slate-500">
        Capturá pagos, verificá empresas vendedoras, ajustá comisiones y
        gestioná cuentas de usuario
      </p>
    </div>

    <!-- Pestañas -->
    <div class="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
      <button
        type="button"
        class="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition"
        :class="
          activeTab === 'pagos'
            ? 'bg-indigo-600 text-white shadow-xs'
            : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-slate-900'
        "
        @click="activeTab = 'pagos'"
      >
        <CreditCard class="h-4 w-4" />
        Pagos
      </button>

      <button
        type="button"
        class="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition"
        :class="
          activeTab === 'empresas'
            ? 'bg-indigo-600 text-white shadow-xs'
            : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-slate-900'
        "
        @click="activeTab = 'empresas'"
      >
        <Building2 class="h-4 w-4" />
        Empresas y Comisiones
      </button>

      <button
        type="button"
        class="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition"
        :class="
          activeTab === 'usuarios'
            ? 'bg-indigo-600 text-white shadow-xs'
            : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-slate-900'
        "
        @click="activeTab = 'usuarios'"
      >
        <Users class="h-4 w-4" />
        Usuarios
      </button>
    </div>

    <div class="mt-6">
      <AdminPaymentsTab v-if="activeTab === 'pagos'" />
      <AdminCompaniesTab v-else-if="activeTab === 'empresas'" />
      <AdminUsersTab v-else />
    </div>
  </div>
</template>

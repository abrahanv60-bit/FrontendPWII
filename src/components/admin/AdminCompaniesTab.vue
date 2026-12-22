<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { Building2, Save } from "lucide-vue-next";
import EmptyState from "@/components/common/EmptyState.vue";
import OrderStatusBadge from "@/components/pedidos/OrderStatusBadge.vue";
import { adminService } from "@/services/adminService";
import { useToastStore } from "@/stores/toastStore";
import type { EmpresaAdmin, EstadoVerificacionEmpresa } from "@/types/admin";
import { ApiError } from "@/types/api";
import { formatShortDate } from "@/utils/format";

const toast = useToastStore();

const empresas = ref<EmpresaAdmin[]>([]);
const loading = ref(true);
const comisionesEdit = reactive<Record<number, number>>({});
const busyKey = ref<string | null>(null);

const estadosVerificacion: EstadoVerificacionEmpresa[] = [
  "PENDIENTE",
  "VERIFICADA",
  "RECHAZADA",
  "BLOQUEADA",
];

async function cargar() {
  loading.value = true;
  try {
    const res = await adminService.getEmpresas();
    empresas.value = res;
    for (const emp of res) {
      comisionesEdit[emp.empresaId] = emp.tasaComisionBase;
    }
  } catch (err) {
    toast.error(
      "No se pudieron cargar las empresas",
      err instanceof ApiError ? err.message : "Intentá nuevamente.",
    );
  } finally {
    loading.value = false;
  }
}

onMounted(cargar);

async function cambiarVerificacion(emp: EmpresaAdmin, event: Event) {
  const nuevoEstado = (event.target as HTMLSelectElement)
    .value as EstadoVerificacionEmpresa;
  if (nuevoEstado === emp.estadoVerificacion) return;

  busyKey.value = `verif-${emp.empresaId}`;
  try {
    const actualizada = await adminService.cambiarVerificacionEmpresa(
      emp.empresaId,
      nuevoEstado,
    );
    empresas.value = empresas.value.map((e) =>
      e.empresaId === emp.empresaId ? actualizada : e,
    );
    toast.success(
      "Verificación actualizada",
      `${emp.nombreComercial} pasó a estado ${nuevoEstado}.`,
    );
  } catch (err) {
    toast.error(
      "Error al actualizar verificación",
      err instanceof ApiError ? err.message : "Intentá nuevamente.",
    );
  } finally {
    busyKey.value = null;
  }
}

async function guardarComision(emp: EmpresaAdmin) {
  const valor = comisionesEdit[emp.empresaId];
  if (valor == null || Number.isNaN(valor) || valor < 0 || valor > 100) {
    toast.warning("La comisión debe estar entre 0% y 100%.");
    return;
  }

  busyKey.value = `com-${emp.empresaId}`;
  try {
    const actualizada = await adminService.cambiarComisionEmpresa(
      emp.empresaId,
      valor,
    );
    empresas.value = empresas.value.map((e) =>
      e.empresaId === emp.empresaId ? actualizada : e,
    );
    comisionesEdit[emp.empresaId] = actualizada.tasaComisionBase;
    toast.success(
      "Comisión actualizada",
      `Nueva tasa base de ${emp.nombreComercial}: ${actualizada.tasaComisionBase}%`,
    );
  } catch (err) {
    toast.error(
      "No se pudo actualizar la comisión",
      err instanceof ApiError ? err.message : "Intentá nuevamente.",
    );
  } finally {
    busyKey.value = null;
  }
}
</script>

<template>
  <div>
    <div v-if="loading" class="h-48 animate-pulse rounded-2xl bg-slate-200" />

    <EmptyState
      v-else-if="empresas.length === 0"
      title="No hay empresas registradas"
    >
      <template #icon><Building2 class="h-6 w-6" /></template>
    </EmptyState>

    <div v-else class="grid gap-4 md:grid-cols-2">
      <div
        v-for="emp in empresas"
        :key="emp.empresaId"
        class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 class="text-base font-extrabold text-slate-900">
              {{ emp.nombreComercial }}
            </h3>
            <p class="text-xs text-slate-500">{{ emp.razonSocial }}</p>
          </div>
          <OrderStatusBadge :codigo="emp.estadoVerificacion" />
        </div>

        <div class="mt-3 space-y-1 text-xs text-slate-600">
          <p>
            NIT / ID Fiscal:
            <span class="font-mono font-semibold text-slate-800">{{
              emp.identificacionFiscal
            }}</span>
          </p>
          <p>
            Email: {{ emp.emailCorporativo }}
            <span v-if="emp.telefonoCorporativo"
              >· {{ emp.telefonoCorporativo }}</span
            >
          </p>
          <p class="text-[11px] text-slate-400">
            Registrada el {{ formatShortDate(emp.creadoEn) }}
          </p>
        </div>

        <div
          class="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2"
        >
          <div>
            <label class="block text-[11px] font-semibold text-slate-700"
              >Estado verificación</label
            >
            <select
              :value="emp.estadoVerificacion"
              :disabled="busyKey === `verif-${emp.empresaId}`"
              class="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
              @change="cambiarVerificacion(emp, $event)"
            >
              <option
                v-for="est in estadosVerificacion"
                :key="est"
                :value="est"
              >
                {{ est }}
              </option>
            </select>
          </div>

          <div>
            <label class="block text-[11px] font-semibold text-slate-700"
              >Comisión base (%)</label
            >
            <form
              class="mt-1 flex gap-1.5"
              @submit.prevent="guardarComision(emp)"
            >
              <input
                v-model.number="comisionesEdit[emp.empresaId]"
                type="number"
                min="0"
                max="100"
                step="0.5"
                class="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                :disabled="busyKey === `com-${emp.empresaId}`"
                class="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                <Save class="h-3.5 w-3.5" />
                Guardar
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

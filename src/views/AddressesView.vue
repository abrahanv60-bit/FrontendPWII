<script setup lang="ts">
import { onMounted, ref } from "vue";
import { MapPin, Plus, Pencil, Trash2, Star } from "lucide-vue-next";
import EmptyState from "@/components/common/EmptyState.vue";
import AddressFormModal from "@/components/direcciones/AddressFormModal.vue";
import { direccionesService } from "@/services/direccionesService";
import { useToastStore } from "@/stores/toastStore";
import type { Direccion } from "@/types/direccion";
import { ApiError } from "@/types/api";

const toast = useToastStore();

const direcciones = ref<Direccion[]>([]);
const loading = ref(true);
const modalOpen = ref(false);
const editTarget = ref<Direccion | null>(null);
const busyId = ref<number | null>(null);

async function cargar() {
  loading.value = true;
  try {
    direcciones.value = await direccionesService.getMias();
  } catch (err) {
    toast.error(
      "Error al cargar direcciones",
      err instanceof ApiError ? err.message : "Intentá nuevamente.",
    );
  } finally {
    loading.value = false;
  }
}

onMounted(cargar);

function abrirNueva() {
  editTarget.value = null;
  modalOpen.value = true;
}

function abrirEdicion(dir: Direccion) {
  editTarget.value = dir;
  modalOpen.value = true;
}

async function onSaved() {
  modalOpen.value = false;
  toast.success(
    "Dirección guardada",
    "Tus direcciones de envío fueron actualizadas.",
  );
  await cargar();
}

async function marcarPrincipal(dir: Direccion) {
  if (dir.esPrincipal) return;
  busyId.value = dir.direccionId;
  try {
    await direccionesService.actualizar(dir.direccionId, {
      alias: dir.alias,
      paisIso: dir.paisIso,
      departamentoEstado: dir.departamentoEstado,
      ciudad: dir.ciudad,
      codigoPostal: dir.codigoPostal,
      lineaDireccion1: dir.lineaDireccion1,
      lineaDireccion2: dir.lineaDireccion2,
      referencia: dir.referencia,
      latitud: dir.latitud,
      longitud: dir.longitud,
      esPrincipal: true,
    });
    toast.success("Dirección principal actualizada");
    await cargar();
  } catch (err) {
    toast.error(
      "No se pudo actualizar",
      err instanceof ApiError ? err.message : "Intentá nuevamente.",
    );
  } finally {
    busyId.value = null;
  }
}

async function eliminar(dir: Direccion) {
  busyId.value = dir.direccionId;
  try {
    await direccionesService.eliminar(dir.direccionId);
    direcciones.value = direcciones.value.filter(
      (d) => d.direccionId !== dir.direccionId,
    );
    toast.info("Dirección eliminada");
  } catch (err) {
    toast.error(
      "No se puede eliminar la dirección",
      err instanceof ApiError ? err.message : "Intentá nuevamente.",
    );
  } finally {
    busyId.value = null;
  }
}
</script>

<template>
  <div class="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-extrabold text-slate-900">Mis direcciones</h1>
        <p class="mt-1 text-sm text-slate-500">
          Administrá tus lugares de entrega frecuentes
        </p>
      </div>

      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        @click="abrirNueva"
      >
        <Plus class="h-4 w-4" />
        Nueva dirección
      </button>
    </div>

    <div v-if="loading" class="mt-8 grid gap-4 sm:grid-cols-2">
      <div
        v-for="n in 2"
        :key="n"
        class="h-36 animate-pulse rounded-2xl bg-slate-200"
      />
    </div>

    <div v-else-if="direcciones.length === 0" class="mt-8">
      <EmptyState
        title="No tenés direcciones registradas"
        description="Agregá tu domicilio u oficina para agilizar tus compras."
        action-label="Agregar dirección"
        @action="abrirNueva"
      >
        <template #icon><MapPin class="h-6 w-6" /></template>
      </EmptyState>
    </div>

    <div v-else class="mt-8 grid gap-4 sm:grid-cols-2">
      <div
        v-for="dir in direcciones"
        :key="dir.direccionId"
        class="flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs"
        :class="
          dir.esPrincipal
            ? 'border-indigo-300 ring-1 ring-indigo-600/15'
            : 'border-slate-200'
        "
      >
        <div>
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <MapPin class="h-4 w-4 text-indigo-600" />
              <h3 class="text-sm font-bold text-slate-900">
                {{ dir.alias || "Dirección" }}
              </h3>
            </div>
            <span
              v-if="dir.esPrincipal"
              class="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700"
            >
              Principal
            </span>
          </div>

          <p class="mt-2 text-sm text-slate-700">{{ dir.lineaDireccion1 }}</p>
          <p v-if="dir.lineaDireccion2" class="text-xs text-slate-500">
            {{ dir.lineaDireccion2 }}
          </p>
          <p class="mt-1 text-xs font-medium text-slate-600">
            {{ dir.ciudad }}, {{ dir.departamentoEstado }} · CP
            {{ dir.codigoPostal }} ({{ dir.paisIso }})
          </p>
          <p v-if="dir.referencia" class="mt-1 text-xs text-slate-400">
            Ref: {{ dir.referencia }}
          </p>
        </div>

        <div
          class="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3"
        >
          <button
            v-if="!dir.esPrincipal"
            type="button"
            :disabled="busyId === dir.direccionId"
            class="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 disabled:opacity-50"
            @click="marcarPrincipal(dir)"
          >
            <Star class="h-3.5 w-3.5" />
            Hacer principal
          </button>
          <span v-else class="text-[11px] text-slate-400"
            >Predeterminada para checkout</span
          >

          <div class="flex items-center gap-1.5">
            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              @click="abrirEdicion(dir)"
            >
              <Pencil class="h-3.5 w-3.5" />
              Editar
            </button>
            <button
              type="button"
              :disabled="busyId === dir.direccionId"
              class="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-50"
              @click="eliminar(dir)"
            >
              <Trash2 class="h-3.5 w-3.5" />
              Eliminar
            </button>
          </div>
        </div>
      </div>
    </div>

    <AddressFormModal
      :open="modalOpen"
      :initial="editTarget"
      @close="modalOpen = false"
      @saved="onSaved"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { Users, Search, UserCheck, UserX } from "lucide-vue-next";
import EmptyState from "@/components/common/EmptyState.vue";
import OrderStatusBadge from "@/components/pedidos/OrderStatusBadge.vue";
import { adminService } from "@/services/adminService";
import { useAuthStore } from "@/stores/authStore";
import { useToastStore } from "@/stores/toastStore";
import type { EstadoCuentaUsuario, UsuarioAdmin } from "@/types/admin";
import { ApiError } from "@/types/api";
import { formatDateTime } from "@/utils/format";

const authStore = useAuthStore();
const toast = useToastStore();

const usuarios = ref<UsuarioAdmin[]>([]);
const loading = ref(true);
const search = ref("");
const busyUserId = ref<number | null>(null);

const usuariosFiltrados = computed(() => {
  const q = search.value.trim().toLowerCase();
  const ordenados = [...usuarios.value].sort(
    (a, b) => a.usuarioId - b.usuarioId,
  );
  if (!q) return ordenados;
  return ordenados.filter(
    (u) =>
      u.email.toLowerCase().includes(q) ||
      `${u.nombres} ${u.apellidos}`.toLowerCase().includes(q),
  );
});

async function cargar() {
  loading.value = true;
  try {
    usuarios.value = await adminService.getUsuarios();
  } catch (err) {
    toast.error(
      "No se pudieron cargar los usuarios",
      err instanceof ApiError ? err.message : "Intentá nuevamente.",
    );
  } finally {
    loading.value = false;
  }
}

onMounted(cargar);

async function cambiarEstado(
  u: UsuarioAdmin,
  nuevoEstado: EstadoCuentaUsuario,
) {
  if (u.usuarioId === authStore.user?.usuarioId) {
    toast.warning(
      "No podés suspender tu propia sesión activa de administrador.",
    );
    return;
  }

  busyUserId.value = u.usuarioId;
  try {
    await adminService.cambiarEstadoUsuario(u.usuarioId, nuevoEstado);
    u.estado = nuevoEstado;
    toast.success(
      "Estado de usuario actualizado",
      `${u.email} ahora se encuentra ${nuevoEstado}.`,
    );
  } catch (err) {
    toast.error(
      "Error al actualizar usuario",
      err instanceof ApiError ? err.message : "Intentá nuevamente.",
    );
  } finally {
    busyUserId.value = null;
  }
}
</script>

<template>
  <div class="space-y-4">
    <div
      class="flex flex-col justify-between gap-3 sm:flex-row sm:items-center"
    >
      <div class="relative max-w-md flex-1">
        <Search
          class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
        />
        <input
          v-model="search"
          type="search"
          placeholder="Buscar por nombre o email..."
          class="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3.5 pl-10 text-xs focus:border-indigo-500 focus:outline-none"
        />
      </div>
      <p class="text-xs font-medium text-slate-500">
        {{ usuariosFiltrados.length }} usuarios
      </p>
    </div>

    <div v-if="loading" class="h-48 animate-pulse rounded-2xl bg-slate-200" />

    <EmptyState
      v-else-if="usuariosFiltrados.length === 0"
      title="No se encontraron usuarios"
    >
      <template #icon><Users class="h-6 w-6" /></template>
    </EmptyState>

    <div
      v-else
      class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
    >
      <div class="overflow-x-auto">
        <table class="min-w-full divide-y divide-slate-200 text-left text-xs">
          <thead
            class="bg-slate-50 text-[11px] font-bold tracking-wider text-slate-500 uppercase"
          >
            <tr>
              <th class="px-4 py-3">Usuario</th>
              <th class="px-4 py-3">Roles Plataforma</th>
              <th class="px-4 py-3">Estado</th>
              <th class="px-4 py-3">Último acceso</th>
              <th class="px-4 py-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr
              v-for="u in usuariosFiltrados"
              :key="u.usuarioId"
              class="hover:bg-slate-50/70"
            >
              <td class="px-4 py-3">
                <p class="font-bold text-slate-900">
                  {{ u.nombres }} {{ u.apellidos }}
                </p>
                <p class="font-mono text-[11px] text-slate-500">
                  {{ u.email }}
                </p>
              </td>
              <td class="px-4 py-3">
                <div v-if="u.roles.length > 0" class="flex flex-wrap gap-1">
                  <span
                    v-for="r in u.roles"
                    :key="r.rolId"
                    class="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700"
                  >
                    {{ r.nombreRol }}
                  </span>
                </div>
                <span v-else class="text-[11px] text-slate-400"
                  >Rol empresa / usuario</span
                >
              </td>
              <td class="px-4 py-3">
                <OrderStatusBadge :codigo="u.estado" />
              </td>
              <td class="px-4 py-3 text-slate-500">
                {{ formatDateTime(u.ultimoAcceso) }}
              </td>
              <td class="px-4 py-3 text-right">
                <span
                  v-if="u.usuarioId === authStore.user?.usuarioId"
                  class="text-[11px] font-semibold text-slate-400"
                >
                  Tu cuenta
                </span>
                <button
                  v-else-if="u.estado === 'ACTIVO'"
                  type="button"
                  :disabled="busyUserId === u.usuarioId"
                  class="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                  @click="cambiarEstado(u, 'SUSPENDIDO')"
                >
                  <UserX class="h-3.5 w-3.5" />
                  Suspender
                </button>
                <button
                  v-else
                  type="button"
                  :disabled="busyUserId === u.usuarioId"
                  class="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
                  @click="cambiarEstado(u, 'ACTIVO')"
                >
                  <UserCheck class="h-3.5 w-3.5" />
                  Activar
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

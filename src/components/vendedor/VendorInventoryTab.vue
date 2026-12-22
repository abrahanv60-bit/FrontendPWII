<script setup lang="ts">
import { computed, reactive, ref, watch } from "vue";
import { Boxes, PlusCircle, Search, AlertTriangle } from "lucide-vue-next";
import EmptyState from "@/components/common/EmptyState.vue";
import { vendedorService } from "@/services/vendedorService";
import { useToastStore } from "@/stores/toastStore";
import type {
  Almacen,
  InventarioItem,
  TipoMovimientoInventario,
} from "@/types/vendedor";
import { ApiError } from "@/types/api";

const props = defineProps<{
  tiendaId: number;
  empresaId: number;
}>();

const toast = useToastStore();

interface VarianteMeta {
  sku: string;
  nombreProducto: string;
  atributosTexto: string;
}

const inventarios = ref<InventarioItem[]>([]);
const almacenes = ref<Almacen[]>([]);
const variantesMeta = ref<Record<number, VarianteMeta>>({});
const loading = ref(true);
const filtroTexto = ref("");

const activeInvId = ref<number | null>(null);
const submittingMov = ref(false);
const movForm = reactive<{
  tipoMovimiento: TipoMovimientoInventario;
  cantidad: number;
  motivo: string;
}>({
  tipoMovimiento: "ENTRADA",
  cantidad: 10,
  motivo: "Reposición de mercadería",
});

const almacenesMap = computed(() => {
  const m = new Map<number, Almacen>();
  for (const a of almacenes.value) m.set(a.almacenId, a);
  return m;
});

const filas = computed(() => {
  const q = filtroTexto.value.trim().toLowerCase();
  return inventarios.value
    .filter((inv) => {
      // Mostrar las variantes que pertenecen a esta tienda (o del almacén de la empresa)
      const meta = variantesMeta.value[inv.varianteId];
      if (!meta) return false;
      if (!q) return true;
      return (
        meta.sku.toLowerCase().includes(q) ||
        meta.nombreProducto.toLowerCase().includes(q)
      );
    })
    .map((inv) => ({
      inv,
      meta: variantesMeta.value[inv.varianteId]!,
      almacenNombre:
        almacenesMap.value.get(inv.almacenId)?.nombre ??
        `Almacén #${inv.almacenId}`,
      alertaBajoStock: inv.stockDisponible <= inv.stockMinimo,
    }));
});

async function cargar() {
  loading.value = true;
  try {
    const [invs, alms, prods] = await Promise.all([
      vendedorService.getInventarios(),
      vendedorService.getAlmacenesEmpresa(props.empresaId),
      vendedorService.getProductosDeTienda(props.tiendaId, 1, 100),
    ]);

    const mapa: Record<number, VarianteMeta> = {};
    for (const p of prods.items) {
      for (const v of p.variantes) {
        mapa[v.varianteId] = {
          sku: v.sku,
          nombreProducto: p.nombre,
          atributosTexto: v.atributos
            .map((a) => `${a.atributoNombre}: ${a.valor}`)
            .join(" · "),
        };
      }
    }
    variantesMeta.value = mapa;
    almacenes.value = alms;
    inventarios.value = invs;
  } catch (err) {
    toast.error(
      "Error al cargar inventario",
      err instanceof ApiError ? err.message : "Intentá nuevamente.",
    );
  } finally {
    loading.value = false;
  }
}

watch(() => [props.tiendaId, props.empresaId], cargar, { immediate: true });

function abrirMovimiento(inventarioId: number) {
  if (activeInvId.value === inventarioId) {
    activeInvId.value = null;
    return;
  }
  activeInvId.value = inventarioId;
  movForm.tipoMovimiento = "ENTRADA";
  movForm.cantidad = 10;
  movForm.motivo = "Reposición de stock";
}

async function guardarMovimiento(inv: InventarioItem) {
  if (
    movForm.cantidad === 0 ||
    (movForm.cantidad < 0 && movForm.tipoMovimiento !== "AJUSTE")
  ) {
    toast.warning(
      "La cantidad debe ser mayor a 0 (solo AJUSTE admite valores negativos).",
    );
    return;
  }

  submittingMov.value = true;
  try {
    await vendedorService.registrarMovimiento({
      inventarioId: inv.inventarioId,
      tipoMovimiento: movForm.tipoMovimiento,
      cantidad: movForm.cantidad,
      motivo: movForm.motivo.trim() || null,
    });
    toast.success(
      "Movimiento registrado",
      "El stock se actualizó correctamente.",
    );
    activeInvId.value = null;
    inventarios.value = await vendedorService.getInventarios();
  } catch (err) {
    toast.error(
      "No se pudo registrar el movimiento",
      err instanceof ApiError ? err.message : "Intentá nuevamente.",
    );
  } finally {
    submittingMov.value = false;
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
          v-model="filtroTexto"
          type="search"
          placeholder="Filtrar por producto o SKU..."
          class="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3.5 pl-10 text-xs focus:border-indigo-500 focus:outline-none"
        />
      </div>
      <p class="text-xs font-medium text-slate-500">
        {{ filas.length }} variantes con inventario
      </p>
    </div>

    <div v-if="loading" class="h-56 animate-pulse rounded-2xl bg-slate-200" />

    <EmptyState
      v-else-if="filas.length === 0"
      title="No se encontraron registros de inventario"
      description="Verificá el filtro de búsqueda o los productos de tu tienda."
    >
      <template #icon><Boxes class="h-6 w-6" /></template>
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
              <th class="px-4 py-3">Producto / Variante</th>
              <th class="px-4 py-3">SKU</th>
              <th class="px-4 py-3">Almacén</th>
              <th class="px-4 py-3 text-right">Disponible</th>
              <th class="px-4 py-3 text-right">Reservado</th>
              <th class="px-4 py-3 text-right">Mínimo</th>
              <th class="px-4 py-3 text-right">Acción</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <template
              v-for="{ inv, meta, almacenNombre, alertaBajoStock } in filas"
              :key="inv.inventarioId"
            >
              <tr class="hover:bg-slate-50/70">
                <td class="px-4 py-3">
                  <p class="font-bold text-slate-900">
                    {{ meta.nombreProducto }}
                  </p>
                  <p
                    v-if="meta.atributosTexto"
                    class="text-[11px] text-slate-500"
                  >
                    {{ meta.atributosTexto }}
                  </p>
                </td>
                <td class="px-4 py-3 font-mono font-semibold text-slate-700">
                  {{ meta.sku }}
                </td>
                <td class="px-4 py-3 text-slate-600">{{ almacenNombre }}</td>
                <td class="px-4 py-3 text-right">
                  <span
                    class="inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-bold"
                    :class="
                      alertaBajoStock
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-emerald-50 text-emerald-700'
                    "
                  >
                    <AlertTriangle v-if="alertaBajoStock" class="h-3 w-3" />
                    {{ inv.stockDisponible }}
                  </span>
                </td>
                <td class="px-4 py-3 text-right font-semibold text-indigo-700">
                  {{ inv.stockReservado }}
                </td>
                <td class="px-4 py-3 text-right text-slate-500">
                  {{ inv.stockMinimo }}
                </td>
                <td class="px-4 py-3 text-right">
                  <button
                    type="button"
                    class="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 font-semibold text-indigo-700 transition hover:bg-indigo-100"
                    @click="abrirMovimiento(inv.inventarioId)"
                  >
                    <PlusCircle class="h-3.5 w-3.5" />
                    Movimiento
                  </button>
                </td>
              </tr>

              <!-- Fila expandible para registrar movimiento -->
              <tr
                v-if="activeInvId === inv.inventarioId"
                class="bg-indigo-50/40"
              >
                <td colspan="7" class="px-4 py-3.5">
                  <form
                    class="flex flex-wrap items-end gap-3"
                    @submit.prevent="guardarMovimiento(inv)"
                  >
                    <div>
                      <label
                        class="block text-[11px] font-semibold text-slate-700"
                        >Tipo</label
                      >
                      <select
                        v-model="movForm.tipoMovimiento"
                        class="mt-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold"
                      >
                        <option value="ENTRADA">ENTRADA (+ stock)</option>
                        <option value="SALIDA">SALIDA (- stock)</option>
                        <option value="AJUSTE">AJUSTE (+/- stock)</option>
                        <option value="DEVOLUCION">DEVOLUCIÓN (+ stock)</option>
                      </select>
                    </div>

                    <div>
                      <label
                        class="block text-[11px] font-semibold text-slate-700"
                        >Cantidad</label
                      >
                      <input
                        v-model.number="movForm.cantidad"
                        type="number"
                        class="mt-1 w-24 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold"
                      />
                    </div>

                    <div class="min-w-[200px] flex-1">
                      <label
                        class="block text-[11px] font-semibold text-slate-700"
                        >Motivo</label
                      >
                      <input
                        v-model="movForm.motivo"
                        type="text"
                        maxlength="255"
                        placeholder="Ej: Ingreso de lote o ajuste por conteo físico"
                        class="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
                      />
                    </div>

                    <div class="flex gap-2">
                      <button
                        type="submit"
                        :disabled="submittingMov"
                        class="rounded-xl bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                      >
                        {{ submittingMov ? "Guardando..." : "Confirmar" }}
                      </button>
                      <button
                        type="button"
                        class="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600"
                        @click="activeInvId = null"
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

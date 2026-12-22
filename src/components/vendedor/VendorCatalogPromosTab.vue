<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { Tag, Plus, Ban, ExternalLink, ImageOff, PackagePlus } from 'lucide-vue-next'
import OrderStatusBadge from '@/components/pedidos/OrderStatusBadge.vue'
import CreateProductModal from '@/components/vendedor/CreateProductModal.vue'
import { vendedorService } from '@/services/vendedorService'
import { useToastStore } from '@/stores/toastStore'
import type { Producto } from '@/types/catalogo'
import type { Promocion } from '@/types/vendedor'
import { ApiError } from '@/types/api'
import { formatMoney, formatPriceRange, formatShortDate } from '@/utils/format'

const props = defineProps<{
  tiendaId: number
  empresaId: number
}>()

const toast = useToastStore()

const productos = ref<Producto[]>([])
const promociones = ref<Promocion[]>([])
const loading = ref(true)

const modalProductoOpen = ref(false)
const togglingProdId = ref<number | null>(null)

const showFormCupon = ref(false)
const savingCupon = ref(false)
const disablingPromoId = ref<number | null>(null)

function defaultFechaFin(): string {
  const d = new Date()
  d.setMonth(d.getMonth() + 3)
  return d.toISOString().slice(0, 10)
}

const cuponForm = reactive({
  codigoCupon: '',
  nombre: '',
  tipoDescuento: 'PORCENTAJE' as 'PORCENTAJE' | 'MONTO_FIJO' | 'ENVIO_GRATIS',
  valorDescuento: 10,
  montoMinimoCompra: 30,
  usosMaximos: 100,
  fechaFin: defaultFechaFin(),
})

async function cargar() {
  loading.value = true
  try {
    const [prodsRes, promosRes] = await Promise.all([
      vendedorService.getProductosDeTienda(props.tiendaId, 1, 50),
      vendedorService.getPromocionesDeTienda(props.tiendaId),
    ])
    productos.value = prodsRes.items
    promociones.value = promosRes
  } catch (err) {
    toast.error(
      'No se pudo cargar catálogo y promociones',
      err instanceof ApiError ? err.message : 'Intentá nuevamente.',
    )
  } finally {
    loading.value = false
  }
}

watch(() => props.tiendaId, cargar, { immediate: true })

function onProductoCreado(nuevo: Producto) {
  modalProductoOpen.value = false
  productos.value = [nuevo, ...productos.value]
  toast.success(
    'Producto creado con éxito',
    `${nuevo.nombre} ya tiene ${nuevo.variantes.length} variante(s) y ${nuevo.stockTotalDisponible} u. disponibles.`,
  )
}

async function alternarEstadoProducto(prod: Producto) {
  const siguienteEstado = prod.estado === 'PUBLICADO' ? 'BORRADOR' : 'PUBLICADO'
  togglingProdId.value = prod.productoId
  try {
    const actualizado = await vendedorService.actualizarProducto(prod.productoId, {
      marcaId: prod.marcaId,
      nombre: prod.nombre,
      slug: prod.slug,
      descripcionCorta: prod.descripcionCorta,
      descripcionLarga: prod.descripcionLarga,
      tipoProducto: (prod.tipoProducto as 'FISICO' | 'DIGITAL' | 'SERVICIO') || 'FISICO',
      estado: siguienteEstado,
    })
    productos.value = productos.value.map((p) =>
      p.productoId === prod.productoId ? actualizado : p,
    )
    toast.success('Estado actualizado', `${prod.nombre} ahora está en estado ${siguienteEstado}.`)
  } catch (err) {
    toast.error(
      'No se pudo actualizar el producto',
      err instanceof ApiError ? err.message : 'Intentá nuevamente.',
    )
  } finally {
    togglingProdId.value = null
  }
}

async function crearCupon() {
  if (!cuponForm.nombre.trim()) {
    toast.warning('Ingresá un nombre descriptivo para la promoción.')
    return
  }
  if (!cuponForm.codigoCupon.trim()) {
    toast.warning('Ingresá un código de cupón (ej. PROMO20).')
    return
  }

  savingCupon.value = true
  try {
    const inicio = new Date()
    inicio.setMinutes(inicio.getMinutes() - 5)
    const fin = new Date(`${cuponForm.fechaFin}T23:59:59Z`)

    const creada = await vendedorService.crearPromocion({
      tiendaId: props.tiendaId,
      nombre: cuponForm.nombre.trim(),
      codigoCupon: cuponForm.codigoCupon.trim().toUpperCase(),
      tipoDescuento: cuponForm.tipoDescuento,
      valorDescuento: cuponForm.tipoDescuento === 'ENVIO_GRATIS' ? 0 : cuponForm.valorDescuento,
      montoMinimoCompra: cuponForm.montoMinimoCompra >= 0 ? cuponForm.montoMinimoCompra : 0,
      fechaInicio: inicio.toISOString(),
      fechaFin: fin.toISOString(),
      usosMaximos: cuponForm.usosMaximos > 0 ? cuponForm.usosMaximos : null,
      activa: true,
    })

    promociones.value = [creada, ...promociones.value]
    showFormCupon.value = false
    cuponForm.codigoCupon = ''
    cuponForm.nombre = ''
    toast.success('Cupón creado', `Código ${creada.codigoCupon} listo para usar en el checkout.`)
  } catch (err) {
    toast.error(
      'Error al crear cupón',
      err instanceof ApiError ? err.message : 'Intentá nuevamente.',
    )
  } finally {
    savingCupon.value = false
  }
}

async function desactivarCupon(promo: Promocion) {
  disablingPromoId.value = promo.promocionId
  try {
    const actualizada = await vendedorService.desactivarPromocion(promo.promocionId)
    promociones.value = promociones.value.map((p) =>
      p.promocionId === promo.promocionId ? actualizada : p,
    )
    toast.info('Cupón desactivado', `${promo.codigoCupon ?? promo.nombre} ya no está activo.`)
  } catch (err) {
    toast.error(
      'No se pudo desactivar el cupón',
      err instanceof ApiError ? err.message : 'Intentá nuevamente.',
    )
  } finally {
    disablingPromoId.value = null
  }
}
</script>

<template>
  <div class="space-y-8">
    <!-- Sección 1: Productos de la tienda -->
    <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <h2 class="text-base font-bold text-slate-900">
            Productos de la tienda ({{ productos.length }})
          </h2>
          <p class="text-xs text-slate-500">
            Creá productos nuevos con variantes y stock inicial o gestioná su publicación
          </p>
        </div>

        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          @click="modalProductoOpen = true"
        >
          <PackagePlus class="h-4 w-4" />
          Añadir producto
        </button>
      </div>

      <div v-if="loading" class="p-5">
        <div class="h-32 animate-pulse rounded-xl bg-slate-100" />
      </div>

      <div v-else class="overflow-x-auto">
        <table class="min-w-full divide-y divide-slate-200 text-left text-xs">
          <thead class="bg-slate-50 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
            <tr>
              <th class="px-4 py-3">Producto</th>
              <th class="px-4 py-3">Estado</th>
              <th class="px-4 py-3">Precio</th>
              <th class="px-4 py-3 text-right">Variantes</th>
              <th class="px-4 py-3 text-right">Stock disp.</th>
              <th class="px-4 py-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="prod in productos" :key="prod.productoId" class="hover:bg-slate-50/70">
              <td class="px-4 py-3">
                <div class="flex items-center gap-3">
                  <img
                    v-if="prod.imagenPortadaUrl"
                    :src="prod.imagenPortadaUrl"
                    :alt="prod.nombre"
                    class="h-10 w-10 shrink-0 rounded-lg object-cover ring-1 ring-slate-200"
                  />
                  <div
                    v-else
                    class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400"
                  >
                    <ImageOff class="h-4 w-4" />
                  </div>
                  <div class="min-w-0">
                    <p class="truncate font-bold text-slate-900">{{ prod.nombre }}</p>
                    <p class="truncate text-[11px] text-slate-400">{{ prod.marcaNombre ?? prod.slug }}</p>
                  </div>
                </div>
              </td>
              <td class="px-4 py-3">
                <OrderStatusBadge
                  :codigo="prod.estado === 'PUBLICADO' ? 'ACTIVO' : prod.estado"
                  :label="prod.estado"
                />
              </td>
              <td class="px-4 py-3 font-semibold text-slate-800">
                {{ formatPriceRange(prod.precioDesde, prod.precioHasta) }}
              </td>
              <td class="px-4 py-3 text-right text-slate-600">{{ prod.variantes.length }}</td>
              <td class="px-4 py-3 text-right font-bold text-slate-900">
                {{ prod.stockTotalDisponible }}
              </td>
              <td class="px-4 py-3 text-right">
                <div class="inline-flex items-center gap-2">
                  <button
                    type="button"
                    :disabled="togglingProdId === prod.productoId"
                    class="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                    @click="alternarEstadoProducto(prod)"
                  >
                    {{ prod.estado === 'PUBLICADO' ? 'Pasar a borrador' : 'Publicar' }}
                  </button>

                  <RouterLink
                    :to="`/productos/${prod.productoId}`"
                    class="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
                  >
                    Ficha
                    <ExternalLink class="h-3 w-3" />
                  </RouterLink>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Sección 2: Cupones y Promociones -->
    <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2">
          <Tag class="h-5 w-5 text-indigo-600" />
          <div>
            <h2 class="text-base font-bold text-slate-900">Cupones y promociones de la tienda</h2>
            <p class="text-xs text-slate-500">
              Creá códigos promocionales exclusivos para tus productos
            </p>
          </div>
        </div>

        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
          @click="showFormCupon = !showFormCupon"
        >
          <Plus class="h-4 w-4" />
          {{ showFormCupon ? 'Cerrar formulario' : 'Crear cupón' }}
        </button>
      </div>

      <!-- Formulario de nuevo cupón -->
      <form
        v-if="showFormCupon"
        class="mt-4 grid gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 sm:grid-cols-3"
        @submit.prevent="crearCupon"
      >
        <div>
          <label class="block text-[11px] font-semibold text-slate-700">Código del cupón</label>
          <input
            v-model="cuponForm.codigoCupon"
            type="text"
            maxlength="40"
            placeholder="Ej: FLASH20"
            class="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs uppercase focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div class="sm:col-span-2">
          <label class="block text-[11px] font-semibold text-slate-700">Nombre de la campaña</label>
          <input
            v-model="cuponForm.nombre"
            type="text"
            maxlength="120"
            placeholder="Ej: 20% de descuento de fin de semana"
            class="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label class="block text-[11px] font-semibold text-slate-700">Tipo de descuento</label>
          <select
            v-model="cuponForm.tipoDescuento"
            class="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
          >
            <option value="PORCENTAJE">Porcentaje (%)</option>
            <option value="MONTO_FIJO">Monto fijo (USD)</option>
            <option value="ENVIO_GRATIS">Envío gratis</option>
          </select>
        </div>

        <div>
          <label class="block text-[11px] font-semibold text-slate-700">Valor descuento</label>
          <input
            v-model.number="cuponForm.valorDescuento"
            type="number"
            min="0"
            step="0.5"
            :disabled="cuponForm.tipoDescuento === 'ENVIO_GRATIS'"
            class="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs disabled:bg-slate-100"
          />
        </div>

        <div>
          <label class="block text-[11px] font-semibold text-slate-700">Compra mínima (USD)</label>
          <input
            v-model.number="cuponForm.montoMinimoCompra"
            type="number"
            min="0"
            step="1"
            class="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
          />
        </div>

        <div>
          <label class="block text-[11px] font-semibold text-slate-700">Usos máximos</label>
          <input
            v-model.number="cuponForm.usosMaximos"
            type="number"
            min="1"
            class="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
          />
        </div>

        <div>
          <label class="block text-[11px] font-semibold text-slate-700">Válido hasta</label>
          <input
            v-model="cuponForm.fechaFin"
            type="date"
            class="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
          />
        </div>

        <div class="flex items-end">
          <button
            type="submit"
            :disabled="savingCupon"
            class="w-full rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {{ savingCupon ? 'Guardando...' : 'Guardar cupón' }}
          </button>
        </div>
      </form>

      <!-- Lista de promociones -->
      <div v-if="loading" class="mt-4 h-24 animate-pulse rounded-xl bg-slate-100" />
      <p v-else-if="promociones.length === 0" class="mt-4 text-xs text-slate-500">
        Esta tienda no tiene cupones creados todavía.
      </p>
      <div v-else class="mt-4 grid gap-3 sm:grid-cols-2">
        <div
          v-for="promo in promociones"
          :key="promo.promocionId"
          class="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5 text-xs"
        >
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <span class="rounded bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-white">
                {{ promo.codigoCupon ?? 'AUTO' }}
              </span>
              <span
                class="rounded-md px-2 py-0.5 text-[10px] font-bold"
                :class="
                  promo.vigente
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-slate-100 text-slate-500'
                "
              >
                {{ promo.vigente ? 'VIGENTE' : promo.activa ? 'FUERA DE FECHA' : 'INACTIVA' }}
              </span>
            </div>
            <p class="mt-1.5 truncate font-semibold text-slate-800">{{ promo.nombre }}</p>
            <p class="mt-0.5 text-[11px] text-slate-500">
              {{
                promo.tipoDescuento === 'PORCENTAJE'
                  ? `${promo.valorDescuento}% OFF`
                  : promo.tipoDescuento === 'MONTO_FIJO'
                    ? `${formatMoney(promo.valorDescuento)} OFF`
                    : 'Envío gratis'
              }}
              · Mín. {{ formatMoney(promo.montoMinimoCompra ?? 0) }} · Usos: {{ promo.usosActuales }}/{{
                promo.usosMaximos ?? '∞'
              }}
              · Vence {{ formatShortDate(promo.fechaFin) }}
            </p>
          </div>

          <button
            v-if="promo.activa"
            type="button"
            :disabled="disablingPromoId === promo.promocionId"
            class="inline-flex shrink-0 items-center gap-1 rounded-xl border border-rose-200 px-2.5 py-1.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
            @click="desactivarCupon(promo)"
          >
            <Ban class="h-3.5 w-3.5" />
            Desactivar
          </button>
        </div>
      </div>
    </section>

    <CreateProductModal
      :open="modalProductoOpen"
      :tienda-id="tiendaId"
      :empresa-id="empresaId"
      @close="modalProductoOpen = false"
      @created="onProductoCreado"
    />
  </div>
</template>

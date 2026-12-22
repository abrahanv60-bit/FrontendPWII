<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { X, PackagePlus, Plus, Trash2, AlertCircle, Sparkles } from 'lucide-vue-next'
import { catalogoService } from '@/services/catalogoService'
import { vendedorService } from '@/services/vendedorService'
import type { Atributo, CategoriaArbol, Marca, Producto } from '@/types/catalogo'
import type { Almacen, NuevaVarianteInput } from '@/types/vendedor'
import { ApiError } from '@/types/api'

const props = defineProps<{
  open: boolean
  tiendaId: number
  empresaId: number
}>()

const emit = defineEmits<{
  close: []
  created: [producto: Producto]
}>()

const categoriasArbol = ref<CategoriaArbol[]>([])
const marcas = ref<Marca[]>([])
const atributosCatalogo = ref<Atributo[]>([])
const almacenes = ref<Almacen[]>([])

const loadingCatalogos = ref(false)
const saving = ref(false)
const errorMsg = ref<string | null>(null)
const slugEditedManually = ref(false)

interface CategoriaOption {
  id: number
  padreId: number | null
  label: string
}

const categoriasOpciones = computed<CategoriaOption[]>(() =>
  categoriasArbol.value.flatMap((raiz) => [
    { id: raiz.categoriaId, padreId: null, label: raiz.nombre },
    ...raiz.subcategorias.map((sub) => ({
      id: sub.categoriaId,
      padreId: raiz.categoriaId,
      label: `— ${sub.nombre} (${raiz.nombre})`,
    })),
  ]),
)

function crearVarianteVacia(esDefault = false, index = 1): NuevaVarianteInput {
  return {
    sku: '',
    precio: 49.9,
    precioComparacion: null,
    pesoKg: 0.5,
    esDefault,
    stockInicial: 20,
    stockMinimo: 5,
    atributos: atributosCatalogo.value[0]
      ? [{ atributoId: atributosCatalogo.value[0].atributoId, valor: index === 1 ? 'Negro' : 'Blanco' }]
      : [],
  }
}

const form = reactive({
  nombre: '',
  slug: '',
  marcaId: '' as number | '',
  categoriaId: '' as number | '',
  tipoProducto: 'FISICO' as 'FISICO' | 'DIGITAL' | 'SERVICIO',
  estado: 'PUBLICADO' as 'PUBLICADO' | 'BORRADOR',
  descripcionCorta: '',
  descripcionLarga: '',
  almacenId: null as number | null,
  imagenesUrls: [''],
  variantes: [] as NuevaVarianteInput[],
})

function toSlug(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 200)
}

watch(
  () => form.nombre,
  (val) => {
    if (!slugEditedManually.value) {
      form.slug = toSlug(val)
    }
  },
)

async function inicializarModal() {
  errorMsg.value = null
  slugEditedManually.value = false
  form.nombre = ''
  form.slug = ''
  form.marcaId = ''
  form.categoriaId = ''
  form.tipoProducto = 'FISICO'
  form.estado = 'PUBLICADO'
  form.descripcionCorta = ''
  form.descripcionLarga = ''
  form.imagenesUrls = ['']

  loadingCatalogos.value = true
  try {
    const [cats, mks, attrs, alms] = await Promise.all([
      catalogoService.getCategoriasArbol(true),
      catalogoService.getMarcas(true),
      vendedorService.getAtributos(),
      vendedorService.getAlmacenesEmpresa(props.empresaId),
    ])
    categoriasArbol.value = cats
    marcas.value = mks
    atributosCatalogo.value = attrs
    almacenes.value = alms.filter((a) => a.activo)

    const primeraSub = cats[0]?.subcategorias[0]?.categoriaId ?? cats[0]?.categoriaId ?? ''
    form.categoriaId = primeraSub
    form.almacenId = almacenes.value[0]?.almacenId ?? null
    form.variantes = [crearVarianteVacia(true, 1)]
  } catch (err) {
    errorMsg.value =
      err instanceof ApiError ? err.message : 'No se pudieron cargar las listas del catálogo.'
  } finally {
    loadingCatalogos.value = false
  }
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) inicializarModal()
  },
)

function agregarImagen() {
  form.imagenesUrls.push('')
}

function quitarImagen(idx: number) {
  if (form.imagenesUrls.length <= 1) {
    form.imagenesUrls[0] = ''
    return
  }
  form.imagenesUrls.splice(idx, 1)
}

function usarImagenDemo(idx: number) {
  const seed = form.slug || `prod-${Date.now().toString(36)}`
  form.imagenesUrls[idx] = `https://picsum.photos/seed/${seed}-${idx + 1}/800/800`
}

function agregarVariante() {
  form.variantes.push(crearVarianteVacia(false, form.variantes.length + 1))
}

function quitarVariante(idx: number) {
  if (form.variantes.length <= 1) return
  const eraDefault = form.variantes[idx]?.esDefault
  form.variantes.splice(idx, 1)
  if (eraDefault && form.variantes[0]) {
    form.variantes[0].esDefault = true
  }
}

function marcarVarianteDefault(idx: number) {
  form.variantes.forEach((v, i) => {
    v.esDefault = i === idx
  })
}

function agregarAtributoAVariante(variante: NuevaVarianteInput) {
  const usados = new Set(variante.atributos.map((a) => a.atributoId))
  const libre = atributosCatalogo.value.find((a) => !usados.has(a.atributoId))
  if (!libre) return
  variante.atributos.push({ atributoId: libre.atributoId, valor: '' })
}

function quitarAtributoDeVariante(variante: NuevaVarianteInput, idx: number) {
  variante.atributos.splice(idx, 1)
}

function validarFormulario(): string | null {
  if (!form.nombre.trim()) return 'Ingresá el nombre del producto.'
  const slugLimpio = toSlug(form.slug)
  if (!slugLimpio || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slugLimpio)) {
    return 'El slug solo admite minúsculas, números y guiones (ej: mi-producto).'
  }
  form.slug = slugLimpio

  if (!form.categoriaId) return 'Seleccioná una categoría para el producto.'
  if (!form.descripcionCorta.trim()) return 'Ingresá una descripción corta.'
  if (form.variantes.length === 0) return 'El producto debe tener al menos una variante.'

  const skus = new Set<string>()
  for (let i = 0; i < form.variantes.length; i++) {
    const v = form.variantes[i]!
    const sku = v.sku.trim().toUpperCase()
    if (!sku) return `Ingresá el SKU de la variante #${i + 1}.`
    if (skus.has(sku)) return `El SKU "${sku}" está repetido entre las variantes.`
    skus.add(sku)
    v.sku = sku

    if (v.precio == null || Number.isNaN(v.precio) || v.precio < 0) {
      return `El precio de la variante "${sku}" no es válido.`
    }
    if (v.stockInicial < 0) {
      return `El stock inicial de la variante "${sku}" no puede ser negativo.`
    }

    const attrsUsados = new Set<number>()
    for (const a of v.atributos) {
      if (attrsUsados.has(a.atributoId)) {
        return `La variante "${sku}" tiene un atributo repetido.`
      }
      attrsUsados.add(a.atributoId)
    }
  }

  return null
}

async function onSubmit() {
  errorMsg.value = null
  const err = validarFormulario()
  if (err) {
    errorMsg.value = err
    return
  }

  const catOpt = categoriasOpciones.value.find((c) => c.id === Number(form.categoriaId))

  saving.value = true
  try {
    const productoCreado = await vendedorService.crearProductoCompleto({
      tiendaId: props.tiendaId,
      marcaId: form.marcaId ? Number(form.marcaId) : null,
      nombre: form.nombre,
      slug: form.slug,
      descripcionCorta: form.descripcionCorta,
      descripcionLarga: form.descripcionLarga || null,
      tipoProducto: form.tipoProducto,
      estado: form.estado,
      categoriaPrincipalId: Number(form.categoriaId),
      categoriaPadreId: catOpt?.padreId ?? null,
      imagenesUrls: form.imagenesUrls,
      almacenId: form.almacenId,
      variantes: form.variantes,
    })

    emit('created', productoCreado)
  } catch (e) {
    errorMsg.value =
      e instanceof ApiError ? e.message : 'Ocurrió un error al crear el producto.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/55 p-4 py-8 backdrop-blur-xs"
      @click.self="emit('close')"
    >
      <div class="w-full max-w-3xl rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-7">
        <!-- Cabecera -->
        <div class="flex items-center justify-between border-b border-slate-100 pb-4">
          <div class="flex items-center gap-3">
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <PackagePlus class="h-5 w-5" />
            </div>
            <div>
              <h2 class="text-lg font-extrabold text-slate-900">Añadir nuevo producto</h2>
              <p class="text-xs text-slate-500">
                Creá el producto con sus imágenes, variantes y stock inicial en un solo paso
              </p>
            </div>
          </div>

          <button
            type="button"
            class="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            @click="emit('close')"
          >
            <X class="h-5 w-5" />
          </button>
        </div>

        <div
          v-if="errorMsg"
          class="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-700"
        >
          <AlertCircle class="mt-0.5 h-4 w-4 shrink-0" />
          <span>{{ errorMsg }}</span>
        </div>

        <div v-if="loadingCatalogos" class="py-12 text-center text-xs text-slate-500">
          Cargando categorías, marcas y almacenes...
        </div>

        <form v-else class="mt-5 space-y-6" @submit.prevent="onSubmit">
          <!-- 1. Datos generales -->
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="block text-xs font-semibold text-slate-700">Nombre del producto *</label>
              <input
                v-model="form.nombre"
                type="text"
                maxlength="200"
                placeholder="Ej: Mouse Inalámbrico Voltix M9"
                class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-700">Slug URL *</label>
              <input
                v-model="form.slug"
                type="text"
                maxlength="220"
                placeholder="mouse-inalambrico-voltix-m9"
                class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
                @input="slugEditedManually = true"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-700">Categoría *</label>
              <select
                v-model="form.categoriaId"
                class="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
              >
                <option value="" disabled>Seleccionar categoría...</option>
                <option v-for="c in categoriasOpciones" :key="c.id" :value="c.id">
                  {{ c.label }}
                </option>
              </select>
            </div>

            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label class="block text-xs font-semibold text-slate-700">Marca</label>
                <select
                  v-model="form.marcaId"
                  class="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">Sin marca</option>
                  <option v-for="m in marcas" :key="m.marcaId" :value="m.marcaId">
                    {{ m.nombre }}
                  </option>
                </select>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700">Estado inicial</label>
                <select
                  v-model="form.estado"
                  class="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="PUBLICADO">PUBLICADO</option>
                  <option value="BORRADOR">BORRADOR</option>
                </select>
              </div>
            </div>

            <div class="sm:col-span-2">
              <label class="block text-xs font-semibold text-slate-700">Descripción corta *</label>
              <input
                v-model="form.descripcionCorta"
                type="text"
                maxlength="500"
                placeholder="Resumen atractivo que se muestra en la ficha del producto..."
                class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div class="sm:col-span-2">
              <label class="block text-xs font-semibold text-slate-700">
                Descripción detallada <span class="font-normal text-slate-400">(opcional)</span>
              </label>
              <textarea
                v-model="form.descripcionLarga"
                rows="2"
                placeholder="Especificaciones técnicas, materiales, garantía..."
                class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <!-- 2. Imágenes -->
          <div class="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <div class="flex items-center justify-between">
              <div>
                <h3 class="text-xs font-bold text-slate-900">Imágenes del producto</h3>
                <p class="text-[11px] text-slate-500">La primera URL será la imagen de portada</p>
              </div>
              <button
                type="button"
                class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                @click="agregarImagen"
              >
                <Plus class="h-3.5 w-3.5" />
                Añadir URL
              </button>
            </div>

            <div class="mt-3 space-y-2">
              <div
                v-for="(_, idx) in form.imagenesUrls"
                :key="idx"
                class="flex items-center gap-2"
              >
                <img
                  v-if="form.imagenesUrls[idx]?.trim()"
                  :src="form.imagenesUrls[idx]"
                  alt="Preview"
                  class="h-9 w-9 shrink-0 rounded-lg object-cover ring-1 ring-slate-200"
                />
                <input
                  v-model="form.imagenesUrls[idx]"
                  type="url"
                  placeholder="https://images.unsplash.com/... o https://picsum.photos/..."
                  class="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="button"
                  title="Generar imagen de prueba automática"
                  class="inline-flex shrink-0 items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                  @click="usarImagenDemo(idx)"
                >
                  <Sparkles class="h-3.5 w-3.5" />
                  Demo
                </button>
                <button
                  v-if="form.imagenesUrls.length > 1"
                  type="button"
                  class="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  @click="quitarImagen(idx)"
                >
                  <Trash2 class="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <!-- 3. Variantes y Stock inicial -->
          <div class="rounded-2xl border border-slate-200 p-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 class="text-xs font-bold text-slate-900">
                  Variantes y Stock inicial ({{ form.variantes.length }})
                </h3>
                <p class="text-[11px] text-slate-500">
                  Definí SKU, precio, atributos (Color, Talla, Capacidad) y unidades disponibles
                </p>
              </div>

              <div class="flex items-center gap-2">
                <select
                  v-if="almacenes.length > 1"
                  v-model="form.almacenId"
                  class="rounded-xl border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                >
                  <option v-for="a in almacenes" :key="a.almacenId" :value="a.almacenId">
                    {{ a.nombre }}
                  </option>
                </select>

                <button
                  type="button"
                  class="inline-flex items-center gap-1 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                  @click="agregarVariante"
                >
                  <Plus class="h-3.5 w-3.5" />
                  Otra variante
                </button>
              </div>
            </div>

            <div class="mt-3.5 space-y-3.5">
              <div
                v-for="(v, vIdx) in form.variantes"
                :key="vIdx"
                class="rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5"
              >
                <div class="flex items-center justify-between gap-2">
                  <label class="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-800">
                    <input
                      type="radio"
                      name="variante-default"
                      :checked="v.esDefault"
                      class="text-indigo-600 focus:ring-indigo-500"
                      @change="marcarVarianteDefault(vIdx)"
                    />
                    Variante #{{ vIdx + 1 }}
                    <span
                      v-if="v.esDefault"
                      class="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700"
                    >
                      Principal
                    </span>
                  </label>

                  <button
                    v-if="form.variantes.length > 1"
                    type="button"
                    class="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
                    @click="quitarVariante(vIdx)"
                  >
                    <Trash2 class="h-3.5 w-3.5" />
                    Quitar
                  </button>
                </div>

                <div class="mt-3 grid gap-2.5 sm:grid-cols-5">
                  <div>
                    <label class="block text-[11px] font-semibold text-slate-600">SKU *</label>
                    <input
                      v-model="v.sku"
                      type="text"
                      maxlength="60"
                      placeholder="VX-M9-NEG"
                      class="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs uppercase focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label class="block text-[11px] font-semibold text-slate-600">Precio (USD) *</label>
                    <input
                      v-model.number="v.precio"
                      type="number"
                      min="0"
                      step="0.01"
                      class="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label class="block text-[11px] font-semibold text-slate-600">Precio antes</label>
                    <input
                      v-model.number="v.precioComparacion"
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="Opcional"
                      class="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label class="block text-[11px] font-semibold text-slate-600">Stock inicial</label>
                    <input
                      v-model.number="v.stockInicial"
                      type="number"
                      min="0"
                      step="1"
                      class="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-emerald-700 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label class="block text-[11px] font-semibold text-slate-600">Peso (kg)</label>
                    <input
                      v-model.number="v.pesoKg"
                      type="number"
                      min="0"
                      step="0.05"
                      class="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>

                <!-- Atributos de la variante -->
                <div class="mt-3 border-t border-slate-200/70 pt-2.5">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="text-[11px] font-semibold text-slate-600">Atributos:</span>

                    <div
                      v-for="(attr, aIdx) in v.atributos"
                      :key="aIdx"
                      class="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1"
                    >
                      <select
                        v-model.number="attr.atributoId"
                        class="rounded-lg bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 focus:outline-none"
                      >
                        <option
                          v-for="catAttr in atributosCatalogo"
                          :key="catAttr.atributoId"
                          :value="catAttr.atributoId"
                        >
                          {{ catAttr.nombre }}{{ catAttr.unidadMedida ? ` (${catAttr.unidadMedida})` : '' }}
                        </option>
                      </select>
                      <input
                        v-model="attr.valor"
                        type="text"
                        placeholder="Valor..."
                        class="w-24 rounded-lg border border-slate-200 px-2 py-1 text-[11px] focus:border-indigo-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        class="p-1 text-slate-400 hover:text-rose-600"
                        @click="quitarAtributoDeVariante(v, aIdx)"
                      >
                        <X class="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <button
                      v-if="v.atributos.length < atributosCatalogo.length"
                      type="button"
                      class="inline-flex items-center gap-1 rounded-lg border border-dashed border-slate-300 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:border-indigo-400 hover:text-indigo-600"
                      @click="agregarAtributoAVariante(v)"
                    >
                      <Plus class="h-3 w-3" />
                      Atributo
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Acciones finales -->
          <div class="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              :disabled="saving"
              class="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              @click="emit('close')"
            >
              Cancelar
            </button>
            <button
              type="submit"
              :disabled="saving"
              class="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
            >
              <PackagePlus class="h-4 w-4" />
              {{ saving ? 'Creando producto, variantes y stock...' : 'Crear producto' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

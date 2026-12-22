<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import { useRouter } from "vue-router";
import {
  CreditCard,
  Store,
  Tag,
  Truck,
  CheckCircle2,
  X,
  AlertCircle,
  Lock,
  ShoppingCart,
} from "lucide-vue-next";
import AddressSelector from "@/components/direcciones/AddressSelector.vue";
import OrderConfirmationCard from "@/components/checkout/OrderConfirmationCard.vue";
import EmptyState from "@/components/common/EmptyState.vue";
import { direccionesService } from "@/services/direccionesService";
import { checkoutService } from "@/services/checkoutService";
import { useCartStore } from "@/stores/cartStore";
import { useToastStore } from "@/stores/toastStore";
import type { Direccion } from "@/types/direccion";
import type {
  MetodoPago,
  PagoResponse,
  PedidoResponse,
  ValidarCuponResponse,
} from "@/types/checkout";
import { ApiError } from "@/types/api";
import { formatMoney } from "@/utils/format";

const COSTO_ENVIO_DOMICILIO = 5.0;

interface TiendaCheckoutState {
  modoEntrega: "DOMICILIO" | "RETIRO";
  cuponInput: string;
  cuponAplicado: ValidarCuponResponse | null;
  validandoCupon: boolean;
  errorCupon: string | null;
}

const router = useRouter();
const cartStore = useCartStore();
const toast = useToastStore();

const direcciones = ref<Direccion[]>([]);
const direccionSeleccionadaId = ref<number | null>(null);
const loadingDirecciones = ref(true);

const metodosPago = ref<MetodoPago[]>([]);
const metodoPagoSeleccionadoId = ref<number | null>(null);
const loadingMetodos = ref(true);

const opcionesTienda = reactive<Record<number, TiendaCheckoutState>>({});

const cuponGlobalInput = ref("");
const cuponGlobalAplicado = ref<ValidarCuponResponse | null>(null);
const validandoGlobal = ref(false);
const errorCuponGlobal = ref<string | null>(null);

const comentarioInicial = ref("");
const submitting = ref(false);
const checkoutError = ref<string | null>(null);

// Estado posterior a confirmar la compra
const pedidoConfirmado = ref<PedidoResponse | null>(null);
const pagoConfirmado = ref<PagoResponse | null>(null);
const metodoConfirmadoNombre = ref("");

function asegurarEstadoTiendas() {
  for (const g of cartStore.gruposPorTienda) {
    if (!opcionesTienda[g.tiendaId]) {
      opcionesTienda[g.tiendaId] = {
        modoEntrega: "DOMICILIO",
        cuponInput: "",
        cuponAplicado: null,
        validandoCupon: false,
        errorCupon: null,
      };
    }
  }
}

watch(
  () => cartStore.gruposPorTienda,
  () => asegurarEstadoTiendas(),
  { immediate: true },
);

onMounted(async () => {
  if (!cartStore.loadedOnce) {
    await cartStore.fetchCart().catch(() => undefined);
  }
  asegurarEstadoTiendas();

  const [dirsResult, metodosResult] = await Promise.allSettled([
    direccionesService.getMias(),
    checkoutService.getMetodosPagoActivos(),
  ]);

  if (dirsResult.status === "fulfilled") {
    direcciones.value = dirsResult.value;
    const principal =
      dirsResult.value.find((d) => d.esPrincipal) ?? dirsResult.value[0];
    direccionSeleccionadaId.value = principal?.direccionId ?? null;
  }
  loadingDirecciones.value = false;

  if (metodosResult.status === "fulfilled") {
    metodosPago.value = metodosResult.value;
    metodoPagoSeleccionadoId.value =
      metodosResult.value[0]?.metodoPagoId ?? null;
  }
  loadingMetodos.value = false;
});

function costoEnvioDeTienda(tiendaId: number): number {
  return opcionesTienda[tiendaId]?.modoEntrega === "RETIRO"
    ? 0
    : COSTO_ENVIO_DOMICILIO;
}

const costoEnvioGeneral = computed(() =>
  cartStore.gruposPorTienda.reduce(
    (acc, g) => acc + costoEnvioDeTienda(g.tiendaId),
    0,
  ),
);

const descuentoTiendasTotal = computed(() =>
  cartStore.gruposPorTienda.reduce((acc, g) => {
    const aplicado = opcionesTienda[g.tiendaId]?.cuponAplicado;
    return acc + (aplicado?.descuentoCalculado ?? 0);
  }, 0),
);

const baseParaCuponGlobal = computed(() =>
  Math.max(
    0,
    Math.round((cartStore.subtotal - descuentoTiendasTotal.value) * 100) / 100,
  ),
);

const descuentoGlobal = computed(
  () => cuponGlobalAplicado.value?.descuentoCalculado ?? 0,
);

const descuentoTotal = computed(
  () =>
    Math.round((descuentoTiendasTotal.value + descuentoGlobal.value) * 100) /
    100,
);

const totalAPagar = computed(() =>
  Math.max(
    0,
    Math.round(
      (cartStore.subtotal + costoEnvioGeneral.value - descuentoTotal.value) *
        100,
    ) / 100,
  ),
);

async function revalidarCuponGlobalSiAplica() {
  if (!cuponGlobalAplicado.value?.codigoCupon) return;
  try {
    cuponGlobalAplicado.value = await checkoutService.validarCupon({
      codigoCupon: cuponGlobalAplicado.value.codigoCupon,
      subtotalCompra: baseParaCuponGlobal.value,
      costoEnvio: costoEnvioGeneral.value,
      tiendaId: null,
    });
    errorCuponGlobal.value = null;
  } catch (err) {
    cuponGlobalAplicado.value = null;
    errorCuponGlobal.value =
      err instanceof ApiError
        ? err.message
        : "El cupón global dejó de cumplir las condiciones.";
  }
}

async function cambiarModoEntrega(
  tiendaId: number,
  modo: "DOMICILIO" | "RETIRO",
) {
  const st = opcionesTienda[tiendaId];
  if (!st || st.modoEntrega === modo) return;
  st.modoEntrega = modo;

  if (st.cuponAplicado?.codigoCupon) {
    await aplicarCuponTienda(tiendaId);
  } else {
    await revalidarCuponGlobalSiAplica();
  }
}

async function aplicarCuponTienda(tiendaId: number) {
  const st = opcionesTienda[tiendaId];
  const grupo = cartStore.gruposPorTienda.find((g) => g.tiendaId === tiendaId);
  if (!st || !grupo) return;

  const codigo = (st.cuponInput || st.cuponAplicado?.codigoCupon || "")
    .trim()
    .toUpperCase();
  if (!codigo) {
    st.errorCupon = "Ingresá un código de cupón.";
    return;
  }

  st.validandoCupon = true;
  st.errorCupon = null;
  try {
    const res = await checkoutService.validarCupon({
      codigoCupon: codigo,
      subtotalCompra: grupo.subtotalTienda,
      costoEnvio: costoEnvioDeTienda(tiendaId),
      tiendaId,
    });
    st.cuponAplicado = res;
    st.cuponInput = res.codigoCupon ?? codigo;
    toast.success(
      "Cupón aplicado",
      `${res.nombre} (-${formatMoney(res.descuentoCalculado)})`,
    );
    await revalidarCuponGlobalSiAplica();
  } catch (err) {
    st.cuponAplicado = null;
    st.errorCupon =
      err instanceof ApiError ? err.message : "No se pudo validar el cupón.";
  } finally {
    st.validandoCupon = false;
  }
}

async function quitarCuponTienda(tiendaId: number) {
  const st = opcionesTienda[tiendaId];
  if (!st) return;
  st.cuponAplicado = null;
  st.cuponInput = "";
  st.errorCupon = null;
  await revalidarCuponGlobalSiAplica();
}

async function aplicarCuponGlobal() {
  const codigo = cuponGlobalInput.value.trim().toUpperCase();
  if (!codigo) {
    errorCuponGlobal.value = "Ingresá un código de cupón global.";
    return;
  }

  validandoGlobal.value = true;
  errorCuponGlobal.value = null;
  try {
    const res = await checkoutService.validarCupon({
      codigoCupon: codigo,
      subtotalCompra: baseParaCuponGlobal.value,
      costoEnvio: costoEnvioGeneral.value,
      tiendaId: null,
    });
    cuponGlobalAplicado.value = res;
    cuponGlobalInput.value = res.codigoCupon ?? codigo;
    toast.success(
      "Cupón global aplicado",
      `${res.nombre} (-${formatMoney(res.descuentoCalculado)})`,
    );
  } catch (err) {
    cuponGlobalAplicado.value = null;
    errorCuponGlobal.value =
      err instanceof ApiError ? err.message : "Cupón global inválido.";
  } finally {
    validandoGlobal.value = false;
  }
}

function quitarCuponGlobal() {
  cuponGlobalAplicado.value = null;
  cuponGlobalInput.value = "";
  errorCuponGlobal.value = null;
}

async function onDireccionCreada(nueva: Direccion) {
  direcciones.value = await direccionesService.getMias();
  direccionSeleccionadaId.value = nueva.direccionId;
  toast.success("Dirección agregada", "La seleccionamos para tu entrega.");
}

async function confirmarCompra() {
  checkoutError.value = null;

  if (!direccionSeleccionadaId.value) {
    checkoutError.value =
      "Seleccioná o creá una dirección de entrega antes de continuar.";
    return;
  }

  if (!metodoPagoSeleccionadoId.value) {
    checkoutError.value = "Seleccioná un método de pago.";
    return;
  }

  if (cartStore.hasUnavailableItems) {
    checkoutError.value =
      "Tu carrito contiene productos sin stock suficiente. Volvé al carrito para ajustarlos.";
    return;
  }

  const metodo = metodosPago.value.find(
    (m) => m.metodoPagoId === metodoPagoSeleccionadoId.value,
  );

  submitting.value = true;
  try {
    const pedido = await checkoutService.ejecutarCheckout({
      direccionId: direccionSeleccionadaId.value,
      moneda: "USD",
      promocionId: cuponGlobalAplicado.value?.promocionId ?? null,
      codigoCuponGlobal: cuponGlobalAplicado.value?.codigoCupon ?? null,
      comentarioInicial: comentarioInicial.value.trim() || null,
      opcionesPorTienda: cartStore.gruposPorTienda.map((g) => {
        const st = opcionesTienda[g.tiendaId];
        return {
          tiendaId: g.tiendaId,
          costoEnvio: costoEnvioDeTienda(g.tiendaId),
          promocionTiendaId: st?.cuponAplicado?.promocionId ?? null,
          codigoCuponTienda: st?.cuponAplicado?.codigoCupon ?? null,
        };
      }),
    });

    let pago: PagoResponse | null = null;
    if (pedido.totalGeneral > 0) {
      const sufijo = Date.now().toString(36).toUpperCase();
      pago = await checkoutService.registrarPago({
        pedidoId: pedido.pedidoId,
        metodoPagoId: metodoPagoSeleccionadoId.value,
        transaccionExternaId: `WEB-${pedido.numeroPedido}-${sufijo}`,
        monto: pedido.totalGeneral,
        moneda: pedido.moneda,
      });
    }

    metodoConfirmadoNombre.value = metodo?.nombre ?? "Pago registrado";
    pedidoConfirmado.value = pedido;
    pagoConfirmado.value = pago;

    await cartStore.fetchCart().catch(() => cartStore.reset());
    window.scrollTo({ top: 0, behavior: "smooth" });
    toast.success(
      "¡Pedido creado con éxito!",
      `Número de pedido: ${pedido.numeroPedido}`,
    );
  } catch (err) {
    checkoutError.value =
      err instanceof ApiError
        ? err.message
        : "Ocurrió un error al procesar tu compra.";
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
    <!-- Estado 1: Confirmación post-checkout -->
    <OrderConfirmationCard
      v-if="pedidoConfirmado"
      :pedido="pedidoConfirmado"
      :pago="pagoConfirmado"
      :metodo-pago-nombre="metodoConfirmadoNombre"
    />

    <!-- Estado 2: Carrito vacío -->
    <div v-else-if="cartStore.loadedOnce && cartStore.isEmpty" class="py-6">
      <EmptyState
        title="No tenés productos para hacer checkout"
        description="Agregá productos a tu carrito antes de finalizar la compra."
        action-label="Ir al catálogo"
        @action="router.push('/productos')"
      >
        <template #icon><ShoppingCart class="h-6 w-6" /></template>
      </EmptyState>
    </div>

    <!-- Estado 3: Formulario de Checkout -->
    <template v-else>
      <div class="mb-6">
        <h1 class="text-2xl font-extrabold text-slate-900">Finalizar compra</h1>
        <p class="mt-1 text-sm text-slate-500">
          Revisá tu dirección, aplicá tus cupones y elegí cómo pagar
        </p>
      </div>

      <div
        v-if="checkoutError"
        class="mb-6 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700"
      >
        <AlertCircle class="mt-0.5 h-4 w-4 shrink-0" />
        <span>{{ checkoutError }}</span>
      </div>

      <div class="grid gap-8 lg:grid-cols-3">
        <!-- Columna principal (pasos 1, 2, 3) -->
        <div class="space-y-6 lg:col-span-2">
          <!-- Paso 1: Dirección -->
          <AddressSelector
            v-model="direccionSeleccionadaId"
            :direcciones="direcciones"
            :loading="loadingDirecciones"
            @created="onDireccionCreada"
          />

          <!-- Paso 2: Resumen y opciones por tienda -->
          <div class="rounded-2xl border border-slate-200 bg-white p-5">
            <div class="flex items-center gap-2">
              <Truck class="h-5 w-5 text-indigo-600" />
              <h2 class="text-base font-bold text-slate-900">
                2. Envío y cupones por tienda ({{
                  cartStore.gruposPorTienda.length
                }})
              </h2>
            </div>

            <div class="mt-4 space-y-5">
              <div
                v-for="grupo in cartStore.gruposPorTienda"
                :key="grupo.tiendaId"
                class="rounded-2xl border border-slate-200 p-4"
              >
                <div
                  class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3"
                >
                  <div class="flex items-center gap-2">
                    <Store class="h-4 w-4 text-indigo-600" />
                    <span class="text-sm font-bold text-slate-900">{{
                      grupo.nombreTienda
                    }}</span>
                  </div>
                  <span class="text-xs font-semibold text-slate-600">
                    Subtotal: {{ formatMoney(grupo.subtotalTienda) }}
                  </span>
                </div>

                <!-- Ítems compactos -->
                <ul class="mt-3 space-y-2">
                  <li
                    v-for="item in grupo.items"
                    :key="item.carritoDetalleId"
                    class="flex items-center justify-between gap-3 text-xs"
                  >
                    <div class="flex min-w-0 items-center gap-2.5">
                      <img
                        v-if="item.imagenUrl"
                        :src="item.imagenUrl"
                        :alt="item.nombreProducto"
                        class="h-10 w-10 shrink-0 rounded-lg object-cover ring-1 ring-slate-200"
                      />
                      <div class="min-w-0">
                        <p class="truncate font-semibold text-slate-800">
                          {{ item.cantidad }} × {{ item.nombreProducto }}
                        </p>
                        <p class="font-mono text-[11px] text-slate-400">
                          SKU: {{ item.sku }}
                        </p>
                      </div>
                    </div>
                    <span class="shrink-0 font-bold text-slate-900">
                      {{ formatMoney(item.subtotalLinea) }}
                    </span>
                  </li>
                </ul>

                <!-- Modo de entrega y cupón de tienda -->
                <div
                  v-if="opcionesTienda[grupo.tiendaId]"
                  class="mt-4 grid gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2"
                >
                  <div>
                    <p class="text-[11px] font-semibold text-slate-600">
                      Modalidad de entrega
                    </p>
                    <div class="mt-1.5 flex gap-2">
                      <button
                        type="button"
                        class="flex-1 rounded-xl border px-3 py-2 text-xs font-semibold transition"
                        :class="
                          opcionesTienda[grupo.tiendaId]?.modoEntrega ===
                          'DOMICILIO'
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                            : 'border-slate-200 text-slate-600 hover:border-slate-300'
                        "
                        @click="cambiarModoEntrega(grupo.tiendaId, 'DOMICILIO')"
                      >
                        Envío ({{ formatMoney(COSTO_ENVIO_DOMICILIO) }})
                      </button>
                      <button
                        type="button"
                        class="flex-1 rounded-xl border px-3 py-2 text-xs font-semibold transition"
                        :class="
                          opcionesTienda[grupo.tiendaId]?.modoEntrega ===
                          'RETIRO'
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                            : 'border-slate-200 text-slate-600 hover:border-slate-300'
                        "
                        @click="cambiarModoEntrega(grupo.tiendaId, 'RETIRO')"
                      >
                        Retiro ($0,00)
                      </button>
                    </div>
                  </div>

                  <div>
                    <p class="text-[11px] font-semibold text-slate-600">
                      Cupón de la tienda
                    </p>
                    <div
                      v-if="opcionesTienda[grupo.tiendaId]?.cuponAplicado"
                      class="mt-1.5 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs"
                    >
                      <div class="min-w-0">
                        <p class="truncate font-bold text-emerald-800">
                          {{
                            opcionesTienda[grupo.tiendaId]?.cuponAplicado
                              ?.codigoCupon
                          }}
                          (-{{
                            formatMoney(
                              opcionesTienda[grupo.tiendaId]?.cuponAplicado
                                ?.descuentoCalculado,
                            )
                          }})
                        </p>
                      </div>
                      <button
                        type="button"
                        class="ml-2 text-emerald-700 hover:text-emerald-900"
                        aria-label="Quitar cupón de tienda"
                        @click="quitarCuponTienda(grupo.tiendaId)"
                      >
                        <X class="h-4 w-4" />
                      </button>
                    </div>

                    <form
                      v-else
                      class="mt-1.5 flex gap-1.5"
                      @submit.prevent="aplicarCuponTienda(grupo.tiendaId)"
                    >
                      <input
                        v-model="opcionesTienda[grupo.tiendaId]!.cuponInput"
                        type="text"
                        placeholder="Ej: TECH15 o MODA10"
                        class="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs uppercase focus:border-indigo-500 focus:outline-none"
                      />
                      <button
                        type="submit"
                        :disabled="
                          opcionesTienda[grupo.tiendaId]?.validandoCupon
                        "
                        class="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                      >
                        {{
                          opcionesTienda[grupo.tiendaId]?.validandoCupon
                            ? "..."
                            : "Aplicar"
                        }}
                      </button>
                    </form>
                    <p
                      v-if="opcionesTienda[grupo.tiendaId]?.errorCupon"
                      class="mt-1 text-[11px] font-medium text-rose-600"
                    >
                      {{ opcionesTienda[grupo.tiendaId]?.errorCupon }}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Paso 3: Método de pago y notas -->
          <div class="rounded-2xl border border-slate-200 bg-white p-5">
            <div class="flex items-center gap-2">
              <CreditCard class="h-5 w-5 text-indigo-600" />
              <h2 class="text-base font-bold text-slate-900">
                3. Método de pago
              </h2>
            </div>

            <div v-if="loadingMetodos" class="mt-4 grid gap-3 sm:grid-cols-3">
              <div
                v-for="n in 3"
                :key="n"
                class="h-20 animate-pulse rounded-xl bg-slate-100"
              />
            </div>

            <div v-else class="mt-4 grid gap-3 sm:grid-cols-3">
              <button
                v-for="metodo in metodosPago"
                :key="metodo.metodoPagoId"
                type="button"
                class="flex flex-col items-start rounded-xl border p-3.5 text-left transition"
                :class="
                  metodoPagoSeleccionadoId === metodo.metodoPagoId
                    ? 'border-indigo-600 bg-indigo-50/40 ring-2 ring-indigo-600/20'
                    : 'border-slate-200 hover:border-indigo-300'
                "
                @click="metodoPagoSeleccionadoId = metodo.metodoPagoId"
              >
                <div class="flex w-full items-center justify-between gap-1">
                  <span class="text-xs font-bold text-slate-900">{{
                    metodo.nombre
                  }}</span>
                  <CheckCircle2
                    v-if="metodoPagoSeleccionadoId === metodo.metodoPagoId"
                    class="h-4 w-4 shrink-0 text-indigo-600"
                  />
                </div>
                <span class="mt-1 text-[11px] text-slate-500">{{
                  metodo.proveedor
                }}</span>
              </button>
            </div>

            <div class="mt-5">
              <label class="block text-xs font-semibold text-slate-700">
                Notas para la entrega
                <span class="font-normal text-slate-400">(opcional)</span>
              </label>
              <textarea
                v-model="comentarioInicial"
                rows="2"
                maxlength="500"
                placeholder="Ej: Dejar en recepción o llamar al llegar..."
                class="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <!-- Columna derecha: Cupón global + Resumen final -->
        <aside class="lg:col-span-1">
          <div class="sticky top-24 space-y-4">
            <!-- Cupón global -->
            <div class="rounded-2xl border border-slate-200 bg-white p-5">
              <div class="flex items-center gap-2">
                <Tag class="h-4 w-4 text-indigo-600" />
                <h3 class="text-sm font-bold text-slate-900">
                  Cupón global del marketplace
                </h3>
              </div>

              <div
                v-if="cuponGlobalAplicado"
                class="mt-3 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs"
              >
                <div class="min-w-0">
                  <p class="font-bold text-emerald-800">
                    {{ cuponGlobalAplicado.codigoCupon }}
                  </p>
                  <p class="truncate text-[11px] text-emerald-700">
                    {{ cuponGlobalAplicado.nombre }}
                  </p>
                </div>
                <button
                  type="button"
                  class="ml-2 text-emerald-700 hover:text-emerald-900"
                  aria-label="Quitar cupón global"
                  @click="quitarCuponGlobal"
                >
                  <X class="h-4 w-4" />
                </button>
              </div>

              <form
                v-else
                class="mt-3 flex gap-2"
                @submit.prevent="aplicarCuponGlobal"
              >
                <input
                  v-model="cuponGlobalInput"
                  type="text"
                  placeholder="Ej: BIENVENIDO10"
                  class="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs uppercase focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="submit"
                  :disabled="validandoGlobal"
                  class="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                >
                  {{ validandoGlobal ? "..." : "Validar" }}
                </button>
              </form>

              <p
                v-if="errorCuponGlobal"
                class="mt-1.5 text-xs font-medium text-rose-600"
              >
                {{ errorCuponGlobal }}
              </p>
            </div>

            <!-- Totales y botón confirmar -->
            <div
              class="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs"
            >
              <h2 class="text-base font-bold text-slate-900">
                Resumen del pedido
              </h2>

              <div class="mt-4 space-y-2.5 text-sm">
                <div class="flex justify-between text-slate-600">
                  <span>Subtotal ({{ cartStore.totalItems }} u.)</span>
                  <span class="font-semibold text-slate-900">{{
                    formatMoney(cartStore.subtotal)
                  }}</span>
                </div>

                <div class="flex justify-between text-slate-600">
                  <span>Envío total</span>
                  <span class="font-semibold text-slate-900">{{
                    formatMoney(costoEnvioGeneral)
                  }}</span>
                </div>

                <div
                  v-if="descuentoTiendasTotal > 0"
                  class="flex justify-between text-xs font-semibold text-emerald-700"
                >
                  <span>Descuento cupones tienda</span>
                  <span>-{{ formatMoney(descuentoTiendasTotal) }}</span>
                </div>

                <div
                  v-if="descuentoGlobal > 0"
                  class="flex justify-between text-xs font-semibold text-emerald-700"
                >
                  <span
                    >Cupón global ({{ cuponGlobalAplicado?.codigoCupon }})</span
                  >
                  <span>-{{ formatMoney(descuentoGlobal) }}</span>
                </div>

                <div
                  class="flex justify-between border-t border-slate-200 pt-3 text-lg font-extrabold text-slate-900"
                >
                  <span>Total a pagar</span>
                  <span>{{ formatMoney(totalAPagar) }}</span>
                </div>
              </div>

              <button
                type="button"
                :disabled="
                  submitting ||
                  !direccionSeleccionadaId ||
                  !metodoPagoSeleccionadoId
                "
                class="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                @click="confirmarCompra"
              >
                <Lock class="h-4 w-4" />
                <span>{{
                  submitting
                    ? "Procesando pedido y pago..."
                    : "Confirmar y pagar"
                }}</span>
              </button>

              <RouterLink
                to="/carrito"
                class="mt-3 block text-center text-xs font-semibold text-slate-500 hover:text-indigo-600"
              >
                Volver al carrito
              </RouterLink>
            </div>
          </div>
        </aside>
      </div>
    </template>
  </div>
</template>

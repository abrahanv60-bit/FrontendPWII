<script setup lang="ts">
import {
  CheckCircle2,
  CreditCard,
  Store,
  ShoppingBag,
  ClipboardList,
} from "lucide-vue-next";
import type { PagoResponse, PedidoResponse } from "@/types/checkout";
import { formatMoney } from "@/utils/format";

defineProps<{
  pedido: PedidoResponse;
  pago: PagoResponse | null;
  metodoPagoNombre: string;
}>();
</script>

<template>
  <div class="mx-auto max-w-2xl py-6">
    <div
      class="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
    >
      <div
        class="bg-gradient-to-r from-emerald-600 to-teal-600 px-6 py-8 text-center text-white"
      >
        <div
          class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-xs"
        >
          <CheckCircle2 class="h-8 w-8 text-white" />
        </div>
        <h1 class="mt-4 text-2xl font-extrabold">¡Compra confirmada!</h1>
        <p class="mt-1 text-sm text-emerald-50">
          Reservamos tu stock y registramos tu pedido correctamente.
        </p>
        <div
          class="mt-4 inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-1.5 font-mono text-sm font-bold"
        >
          {{ pedido.numeroPedido }}
        </div>
      </div>

      <div class="space-y-6 p-6 sm:p-8">
        <!-- Resumen de pago -->
        <div
          class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4"
        >
          <div class="flex items-center gap-3">
            <div
              class="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"
            >
              <CreditCard class="h-5 w-5" />
            </div>
            <div>
              <p class="text-xs font-medium text-slate-500">Método de pago</p>
              <p class="text-sm font-bold text-slate-900">
                {{ metodoPagoNombre }}
              </p>
              <p
                v-if="pago?.transaccionExternaId"
                class="font-mono text-[11px] text-slate-500"
              >
                Ref: {{ pago.transaccionExternaId }}
              </p>
            </div>
          </div>

          <div class="text-right">
            <span
              class="inline-flex rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700"
            >
              Pago {{ pago?.estadoPago ?? pedido.estadoNombre }}
            </span>
          </div>
        </div>

        <!-- Subpedidos por tienda -->
        <div>
          <h2 class="text-sm font-bold text-slate-900">
            Sub-pedidos generados ({{ pedido.subpedidos.length }})
          </h2>
          <div class="mt-3 space-y-3">
            <div
              v-for="sub in pedido.subpedidos"
              :key="sub.pedidoEmpresaId"
              class="rounded-2xl border border-slate-200 p-4"
            >
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <Store class="h-4 w-4 text-indigo-600" />
                  <span class="text-sm font-bold text-slate-900">{{
                    sub.tiendaNombre ?? `Tienda #${sub.tiendaId}`
                  }}</span>
                </div>
                <span
                  class="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700"
                >
                  {{ sub.estadoNombre }}
                </span>
              </div>

              <ul
                class="mt-2.5 divide-y divide-slate-100 text-xs text-slate-600"
              >
                <li
                  v-for="det in sub.detalles"
                  :key="det.pedidoDetalleId"
                  class="flex items-center justify-between py-1.5"
                >
                  <span class="truncate pr-2">
                    {{ det.cantidad }} × {{ det.nombreProducto }}
                    <span class="font-mono text-[11px] text-slate-400"
                      >({{ det.sku }})</span
                    >
                  </span>
                  <span class="shrink-0 font-semibold text-slate-800">
                    {{ formatMoney(det.subtotalLinea, pedido.moneda) }}
                  </span>
                </li>
              </ul>

              <div
                class="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-xs"
              >
                <span
                  v-if="sub.promocionTiendaCodigo"
                  class="font-semibold text-emerald-700"
                >
                  Cupón {{ sub.promocionTiendaCodigo }}: -{{
                    formatMoney(sub.descuento, pedido.moneda)
                  }}
                </span>
                <span v-else class="text-slate-400"
                  >Envío: {{ formatMoney(sub.costoEnvio, pedido.moneda) }}</span
                >
                <span class="font-bold text-slate-900">
                  Total tienda:
                  {{ formatMoney(sub.totalSubpedido, pedido.moneda) }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- Totales -->
        <div class="space-y-2 rounded-2xl bg-slate-50 p-4 text-sm">
          <div class="flex justify-between text-slate-600">
            <span>Subtotal</span>
            <span>{{ formatMoney(pedido.subtotal, pedido.moneda) }}</span>
          </div>
          <div class="flex justify-between text-slate-600">
            <span>Envío total</span>
            <span>{{
              formatMoney(pedido.costoEnvioTotal, pedido.moneda)
            }}</span>
          </div>
          <div
            v-if="pedido.descuentoTotal > 0"
            class="flex justify-between font-semibold text-emerald-700"
          >
            <span>
              Descuentos aplicados
              <span v-if="pedido.promocionCodigo"
                >({{ pedido.promocionCodigo }})</span
              >
            </span>
            <span
              >-{{ formatMoney(pedido.descuentoTotal, pedido.moneda) }}</span
            >
          </div>
          <div
            class="flex justify-between border-t border-slate-200 pt-2 text-base font-extrabold text-slate-900"
          >
            <span>Total pagado</span>
            <span>{{ formatMoney(pedido.totalGeneral, pedido.moneda) }}</span>
          </div>
        </div>

        <!-- Acciones -->
        <div class="flex flex-col gap-3 sm:flex-row">
          <RouterLink
            to="/productos"
            class="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <ShoppingBag class="h-4 w-4" />
            Seguir comprando
          </RouterLink>
          <RouterLink
            :to="`/mis-pedidos/${pedido.pedidoId}`"
            class="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <ClipboardList class="h-4 w-4" />
            Ver detalle del pedido
          </RouterLink>
        </div>
      </div>
    </div>
  </div>
</template>

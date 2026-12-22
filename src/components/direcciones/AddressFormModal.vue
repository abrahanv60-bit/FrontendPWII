<script setup lang="ts">
import { reactive, ref, watch } from "vue";
import { X, MapPin, AlertCircle } from "lucide-vue-next";
import type { Direccion, GuardarDireccionRequest } from "@/types/direccion";
import { direccionesService } from "@/services/direccionesService";
import { ApiError } from "@/types/api";

const props = defineProps<{
  open: boolean;
  initial?: Direccion | null;
}>();

const emit = defineEmits<{
  close: [];
  saved: [direccion: Direccion];
}>();

const saving = ref(false);
const errorMsg = ref<string | null>(null);

const form = reactive({
  alias: "",
  paisIso: "BO",
  departamentoEstado: "",
  ciudad: "",
  codigoPostal: "0000",
  lineaDireccion1: "",
  lineaDireccion2: "",
  referencia: "",
  esPrincipal: true,
});

watch(
  () => [props.open, props.initial] as const,
  ([isOpen, init]) => {
    if (!isOpen) return;
    errorMsg.value = null;
    if (init) {
      form.alias = init.alias ?? "";
      form.paisIso = init.paisIso || "BO";
      form.departamentoEstado = init.departamentoEstado;
      form.ciudad = init.ciudad;
      form.codigoPostal = init.codigoPostal;
      form.lineaDireccion1 = init.lineaDireccion1;
      form.lineaDireccion2 = init.lineaDireccion2 ?? "";
      form.referencia = init.referencia ?? "";
      form.esPrincipal = init.esPrincipal;
    } else {
      form.alias = "";
      form.paisIso = "BO";
      form.departamentoEstado = "";
      form.ciudad = "";
      form.codigoPostal = "0000";
      form.lineaDireccion1 = "";
      form.lineaDireccion2 = "";
      form.referencia = "";
      form.esPrincipal = true;
    }
  },
  { immediate: true },
);

function validate(): string | null {
  if (!/^[a-zA-Z]{2}$/.test(form.paisIso.trim())) {
    return "El código de país debe tener 2 letras ISO (ej. BO, AR, CL).";
  }
  if (!form.departamentoEstado.trim())
    return "Ingresá el departamento o estado.";
  if (!form.ciudad.trim()) return "Ingresá la ciudad.";
  if (!form.codigoPostal.trim()) return "Ingresá el código postal (ej. 0000).";
  if (!form.lineaDireccion1.trim())
    return "Ingresá la calle y número en la dirección principal.";
  return null;
}

async function onSubmit() {
  errorMsg.value = null;
  const err = validate();
  if (err) {
    errorMsg.value = err;
    return;
  }

  const payload: GuardarDireccionRequest = {
    alias: form.alias.trim() || null,
    paisIso: form.paisIso.trim().toUpperCase(),
    departamentoEstado: form.departamentoEstado.trim(),
    ciudad: form.ciudad.trim(),
    codigoPostal: form.codigoPostal.trim(),
    lineaDireccion1: form.lineaDireccion1.trim(),
    lineaDireccion2: form.lineaDireccion2.trim() || null,
    referencia: form.referencia.trim() || null,
    esPrincipal: form.esPrincipal,
  };

  saving.value = true;
  try {
    const saved = props.initial
      ? await direccionesService.actualizar(props.initial.direccionId, payload)
      : await direccionesService.crear(payload);
    emit("saved", saved);
  } catch (e) {
    errorMsg.value =
      e instanceof ApiError ? e.message : "No se pudo guardar la dirección.";
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      @click.self="emit('close')"
    >
      <div
        class="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
      >
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2.5">
            <div
              class="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"
            >
              <MapPin class="h-5 w-5" />
            </div>
            <div>
              <h2 class="text-base font-bold text-slate-900">
                {{ initial ? "Editar dirección" : "Nueva dirección de envío" }}
              </h2>
              <p class="text-xs text-slate-500">
                Completá los datos para recibir tus pedidos
              </p>
            </div>
          </div>
          <button
            type="button"
            class="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="Cerrar"
            @click="emit('close')"
          >
            <X class="h-5 w-5" />
          </button>
        </div>

        <div
          v-if="errorMsg"
          class="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700"
        >
          <AlertCircle class="mt-0.5 h-4 w-4 shrink-0" />
          <span>{{ errorMsg }}</span>
        </div>

        <form class="mt-5 space-y-3.5" @submit.prevent="onSubmit">
          <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div class="sm:col-span-2">
              <label class="block text-xs font-semibold text-slate-700">
                Alias
                <span class="font-normal text-slate-400"
                  >(Casa, Oficina...)</span
                >
              </label>
              <input
                v-model="form.alias"
                type="text"
                maxlength="50"
                placeholder="Ej: Casa"
                class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-700"
                >País (ISO 2)</label
              >
              <input
                v-model="form.paisIso"
                type="text"
                maxlength="2"
                placeholder="BO"
                class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm uppercase focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>
          </div>

          <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div>
              <label class="block text-xs font-semibold text-slate-700"
                >Departamento</label
              >
              <input
                v-model="form.departamentoEstado"
                type="text"
                maxlength="100"
                placeholder="Santa Cruz"
                class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-700"
                >Ciudad</label
              >
              <input
                v-model="form.ciudad"
                type="text"
                maxlength="100"
                placeholder="Santa Cruz de la Sierra"
                class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-700"
                >Código postal</label
              >
              <input
                v-model="form.codigoPostal"
                type="text"
                maxlength="20"
                placeholder="0000"
                class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700"
              >Dirección principal</label
            >
            <input
              v-model="form.lineaDireccion1"
              type="text"
              maxlength="200"
              placeholder="Av. San Martín #1450, Barrio Equipetrol"
              class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
          </div>

          <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label class="block text-xs font-semibold text-slate-700">
                Piso / Dpto.
                <span class="font-normal text-slate-400">(opcional)</span>
              </label>
              <input
                v-model="form.lineaDireccion2"
                type="text"
                maxlength="200"
                placeholder="Edificio Sol, Piso 4"
                class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-700">
                Referencia
                <span class="font-normal text-slate-400">(opcional)</span>
              </label>
              <input
                v-model="form.referencia"
                type="text"
                maxlength="255"
                placeholder="Frente a la plaza"
                class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>
          </div>

          <label class="flex cursor-pointer items-center gap-2.5 pt-1">
            <input
              v-model="form.esPrincipal"
              type="checkbox"
              class="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span class="text-xs font-medium text-slate-700">
              Establecer como mi dirección principal
            </span>
          </label>

          <div
            class="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4"
          >
            <button
              type="button"
              class="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              @click="emit('close')"
            >
              Cancelar
            </button>
            <button
              type="submit"
              :disabled="saving"
              class="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {{ saving ? "Guardando..." : "Guardar dirección" }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

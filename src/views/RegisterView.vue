<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import {
  UserPlus,
  Mail,
  Lock,
  User,
  Phone,
  AlertCircle,
} from "lucide-vue-next";
import { useAuthStore } from "@/stores/authStore";
import { useToastStore } from "@/stores/toastStore";
import { ApiError } from "@/types/api";

const router = useRouter();
const authStore = useAuthStore();
const toast = useToastStore();

const nombres = ref("");
const apellidos = ref("");
const email = ref("");
const telefono = ref("");
const password = ref("");
const confirmPassword = ref("");
const errorMsg = ref<string | null>(null);

function validate(): string | null {
  if (!nombres.value.trim()) return "Ingresá tu nombre.";
  if (!apellidos.value.trim()) return "Ingresá tus apellidos.";
  const trimmedEmail = email.value.trim();
  if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    return "Ingresá un correo electrónico válido.";
  }
  if (password.value.length < 6) {
    return "La contraseña debe tener al menos 6 caracteres.";
  }
  if (password.value !== confirmPassword.value) {
    return "Las contraseñas no coinciden.";
  }
  return null;
}

async function onSubmit() {
  errorMsg.value = null;
  const validationError = validate();
  if (validationError) {
    errorMsg.value = validationError;
    return;
  }

  try {
    const usuario = await authStore.register({
      nombres: nombres.value.trim(),
      apellidos: apellidos.value.trim(),
      email: email.value.trim(),
      telefono: telefono.value.trim() || null,
      password: password.value,
    });
    toast.success(
      `¡Bienvenido/a, ${usuario.nombres}!`,
      "Tu cuenta fue creada con éxito.",
    );
    await router.push("/");
  } catch (err) {
    errorMsg.value =
      err instanceof ApiError
        ? err.message
        : "No se pudo completar el registro. Intentá nuevamente.";
  }
}
</script>

<template>
  <div class="mx-auto max-w-lg px-4 py-10 sm:py-14">
    <div
      class="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
    >
      <div class="flex items-center gap-3">
        <div
          class="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 text-white"
        >
          <UserPlus class="h-5 w-5" />
        </div>
        <div>
          <h1 class="text-xl font-bold text-slate-900">Crear cuenta</h1>
          <p class="text-xs text-slate-500">
            Comprá en todas las tiendas verificadas del marketplace
          </p>
        </div>
      </div>

      <div
        v-if="errorMsg"
        class="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700"
      >
        <AlertCircle class="mt-0.5 h-4 w-4 shrink-0" />
        <span>{{ errorMsg }}</span>
      </div>

      <form class="mt-6 space-y-4" novalidate @submit.prevent="onSubmit">
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              for="reg-nombres"
              class="block text-xs font-semibold text-slate-700"
            >
              Nombres
            </label>
            <div class="relative mt-1.5">
              <User
                class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              />
              <input
                id="reg-nombres"
                v-model="nombres"
                type="text"
                autocomplete="given-name"
                placeholder="María"
                class="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              for="reg-apellidos"
              class="block text-xs font-semibold text-slate-700"
            >
              Apellidos
            </label>
            <div class="relative mt-1.5">
              <User
                class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              />
              <input
                id="reg-apellidos"
                v-model="apellidos"
                type="text"
                autocomplete="family-name"
                placeholder="Gutiérrez"
                class="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              for="reg-email"
              class="block text-xs font-semibold text-slate-700"
            >
              Correo electrónico
            </label>
            <div class="relative mt-1.5">
              <Mail
                class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              />
              <input
                id="reg-email"
                v-model="email"
                type="email"
                autocomplete="email"
                placeholder="tu@correo.com"
                class="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              for="reg-telefono"
              class="block text-xs font-semibold text-slate-700"
            >
              Teléfono
              <span class="font-normal text-slate-400">(opcional)</span>
            </label>
            <div class="relative mt-1.5">
              <Phone
                class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              />
              <input
                id="reg-telefono"
                v-model="telefono"
                type="tel"
                autocomplete="tel"
                placeholder="+591 70000000"
                class="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              for="reg-password"
              class="block text-xs font-semibold text-slate-700"
            >
              Contraseña
            </label>
            <div class="relative mt-1.5">
              <Lock
                class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              />
              <input
                id="reg-password"
                v-model="password"
                type="password"
                autocomplete="new-password"
                placeholder="Mínimo 6 caracteres"
                class="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              for="reg-confirm"
              class="block text-xs font-semibold text-slate-700"
            >
              Confirmar contraseña
            </label>
            <div class="relative mt-1.5">
              <Lock
                class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              />
              <input
                id="reg-confirm"
                v-model="confirmPassword"
                type="password"
                autocomplete="new-password"
                placeholder="Repetí tu contraseña"
                class="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          :disabled="authStore.loading"
          class="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span>{{
            authStore.loading ? "Creando cuenta..." : "Crear mi cuenta"
          }}</span>
        </button>
      </form>

      <p class="mt-5 text-center text-xs text-slate-600">
        ¿Ya tenés cuenta?
        <RouterLink
          to="/login"
          class="font-semibold text-indigo-600 hover:text-indigo-700"
        >
          Iniciá sesión
        </RouterLink>
      </p>
    </div>
  </div>
</template>

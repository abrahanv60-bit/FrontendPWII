<script setup lang="ts">
import { ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { LogIn, Mail, Lock, AlertCircle } from "lucide-vue-next";
import DevQuickLogin, {
  type DemoAccount,
} from "@/components/auth/DevQuickLogin.vue";
import { useAuthStore } from "@/stores/authStore";
import { useToastStore } from "@/stores/toastStore";
import { ApiError } from "@/types/api";

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();
const toast = useToastStore();

const email = ref("");
const password = ref("");
const errorMsg = ref<string | null>(null);

function fillDemo(account: DemoAccount) {
  email.value = account.email;
  password.value = account.password;
  errorMsg.value = null;
}

function validate(): string | null {
  const trimmedEmail = email.value.trim();
  if (!trimmedEmail) return "Ingresá tu correo electrónico.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    return "El formato del correo electrónico no es válido.";
  }
  if (!password.value) return "Ingresá tu contraseña.";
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
    const usuario = await authStore.login({
      email: email.value.trim(),
      password: password.value,
    });
    toast.success(
      `¡Hola, ${usuario.nombres}!`,
      "Sesión iniciada correctamente.",
    );
    const redirect =
      typeof route.query.redirect === "string" ? route.query.redirect : "/";
    await router.push(redirect);
  } catch (err) {
    errorMsg.value =
      err instanceof ApiError
        ? err.message
        : "No se pudo iniciar sesión. Intentá nuevamente.";
  }
}
</script>

<template>
  <div class="mx-auto max-w-md px-4 py-10 sm:py-14">
    <div
      class="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
    >
      <div class="flex items-center gap-3">
        <div
          class="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 text-white"
        >
          <LogIn class="h-5 w-5" />
        </div>
        <div>
          <h1 class="text-xl font-bold text-slate-900">Iniciar sesión</h1>
          <p class="text-xs text-slate-500">
            Accedé a tu cuenta de AndinaMarket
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
        <div>
          <label
            for="login-email"
            class="block text-xs font-semibold text-slate-700"
          >
            Correo electrónico
          </label>
          <div class="relative mt-1.5">
            <Mail
              class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
            />
            <input
              id="login-email"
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
            for="login-password"
            class="block text-xs font-semibold text-slate-700"
          >
            Contraseña
          </label>
          <div class="relative mt-1.5">
            <Lock
              class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
            />
            <input
              id="login-password"
              v-model="password"
              type="password"
              autocomplete="current-password"
              placeholder="••••••••"
              class="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          :disabled="authStore.loading"
          class="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span>{{ authStore.loading ? "Ingresando..." : "Ingresar" }}</span>
        </button>
      </form>

      <p class="mt-5 text-center text-xs text-slate-600">
        ¿Todavía no tenés cuenta?
        <RouterLink
          to="/register"
          class="font-semibold text-indigo-600 hover:text-indigo-700"
        >
          Crear cuenta gratis
        </RouterLink>
      </p>

      <DevQuickLogin @select="fillDemo" />
    </div>
  </div>
</template>

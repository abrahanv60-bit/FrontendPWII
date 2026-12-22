import { computed, ref } from "vue";
import { defineStore } from "pinia";
import type {
  AuthResponse,
  AuthUsuario,
  LoginRequest,
  RegisterRequest,
} from "@/types/auth";
import { authService } from "@/services/authService";
import { setOnUnauthorizedHandler } from "@/services/http";
import {
  clearStoredAuth,
  getOrCreateGuestSessionToken,
  getStoredAuthToken,
  getStoredAuthUser,
  rotateGuestSessionToken,
  saveStoredAuth,
  updateStoredAuthUser,
} from "@/services/session";
import { useCartStore } from "./cartStore";
import { useWishlistStore } from "./wishlistStore";

const ADMIN_ROLE_NAMES = new Set([
  "ADMIN",
  "ADMINISTRADOR",
  "SUPERADMIN",
  "SUPER_ADMIN",
  "PLATFORM_ADMIN",
  "SOPORTE",
]);

export const useAuthStore = defineStore("auth", () => {
  const token = ref<string | null>(getStoredAuthToken());
  const user = ref<AuthUsuario | null>(
    token.value ? getStoredAuthUser() : null,
  );
  const initialized = ref(false);
  const loading = ref(false);

  // Garantiza que exista X-Token-Sesion para visitantes invitados desde el primer arranque
  getOrCreateGuestSessionToken();

  const isAuthenticated = computed(() => Boolean(token.value && user.value));

  const fullName = computed(() => {
    if (!user.value) return "";
    return `${user.value.nombres} ${user.value.apellidos}`.trim();
  });

  const initials = computed(() => {
    if (!user.value) return "?";
    const first = user.value.nombres?.trim().charAt(0) ?? "";
    const last = user.value.apellidos?.trim().charAt(0) ?? "";
    return (
      `${first}${last}`.toUpperCase() ||
      user.value.email.charAt(0).toUpperCase()
    );
  });

  const normalizedRoles = computed(() =>
    (user.value?.roles ?? []).map((r) => r.trim().toUpperCase()),
  );

  const isAdmin = computed(() =>
    normalizedRoles.value.some((r) => ADMIN_ROLE_NAMES.has(r)),
  );

  const isSeller = computed(
    () =>
      (user.value?.empresasIds?.length ?? 0) > 0 ||
      normalizedRoles.value.some(
        (r) => r === "DUENO_EMPRESA" || r === "GESTOR_TIENDA",
      ),
  );

  const primaryRoleLabel = computed(() => {
    if (isAdmin.value) return "Admin Plataforma";
    if (normalizedRoles.value.includes("DUENO_EMPRESA"))
      return "Dueño de Empresa";
    if (normalizedRoles.value.includes("GESTOR_TIENDA"))
      return "Gestor de Tienda";
    if (isSeller.value) return "Vendedor";
    return "Comprador";
  });

  async function syncShoppingStateAfterAuth(): Promise<void> {
    const cartStore = useCartStore();
    const wishlistStore = useWishlistStore();
    await Promise.allSettled([
      cartStore.fetchCart(),
      wishlistStore.fetchWishlist(),
    ]);
  }

  function applyAuthResponse(res: AuthResponse): void {
    token.value = res.token;
    user.value = res.usuario;
    saveStoredAuth(res.token, res.expiraEn, res.usuario);
    // Rotamos el token de invitado tras la fusión para que una futura sesión anónima empiece limpia
    rotateGuestSessionToken();
  }

  function clearSession(): void {
    token.value = null;
    user.value = null;
    clearStoredAuth();
    useWishlistStore().reset();
  }

  setOnUnauthorizedHandler(() => {
    clearSession();
  });

  async function initialize(): Promise<void> {
    if (initialized.value) return;
    initialized.value = true;

    const cartStore = useCartStore();

    if (!token.value) {
      clearSession();
      await cartStore.fetchCart().catch(() => undefined);
      return;
    }

    try {
      const freshUser = await authService.me();
      user.value = freshUser;
      updateStoredAuthUser(freshUser);
      await syncShoppingStateAfterAuth();
    } catch {
      clearSession();
      await cartStore.fetchCart().catch(() => undefined);
    }
  }

  async function login(payload: LoginRequest): Promise<AuthUsuario> {
    loading.value = true;
    try {
      const response = await authService.login(payload);
      applyAuthResponse(response);
      await syncShoppingStateAfterAuth();
      return response.usuario;
    } finally {
      loading.value = false;
    }
  }

  async function register(payload: RegisterRequest): Promise<AuthUsuario> {
    loading.value = true;
    try {
      const response = await authService.register(payload);
      applyAuthResponse(response);
      await syncShoppingStateAfterAuth();
      return response.usuario;
    } finally {
      loading.value = false;
    }
  }

  function logout(): void {
    clearSession();
    rotateGuestSessionToken();
    useCartStore().reset();
  }

  return {
    token,
    user,
    initialized,
    loading,
    isAuthenticated,
    fullName,
    initials,
    isAdmin,
    isSeller,
    primaryRoleLabel,
    initialize,
    login,
    register,
    logout,
  };
});

import { createRouter, createWebHistory } from "vue-router";
import PublicLayout from "@/layouts/PublicLayout.vue";
import { useAuthStore } from "@/stores/authStore";
import { useToastStore } from "@/stores/toastStore";

declare module "vue-router" {
  interface RouteMeta {
    title?: string;
    /** Solo visitantes (redirige a Home si ya hay sesión). */
    guestOnly?: boolean;
    /** Requiere sesión iniciada. */
    requiresAuth?: boolean;
    /** Requiere rol de vendedor/empresa (DUENO_EMPRESA / GESTOR_TIENDA). */
    requiresVendor?: boolean;
    /** Requiere rol de administrador de plataforma (ADMIN). */
    requiresAdmin?: boolean;
  }
}

const router = createRouter({
  history: createWebHistory(),
  scrollBehavior(to, from, saved) {
    if (saved) return saved;
    if (to.path === from.path) return false;
    return { top: 0 };
  },
  routes: [
    {
      path: "/",
      component: PublicLayout,
      children: [
        {
          path: "",
          name: "home",
          component: () => import("@/views/HomeView.vue"),
          meta: { title: "Inicio" },
        },
        {
          path: "productos",
          name: "catalogo",
          component: () => import("@/views/CatalogView.vue"),
          meta: { title: "Catálogo" },
        },
        {
          path: "productos/:id(\\d+)",
          name: "producto-detalle",
          component: () => import("@/views/ProductDetailView.vue"),
          meta: { title: "Producto" },
        },
        {
          path: "tiendas/:slug",
          name: "tienda",
          component: () => import("@/views/StoreView.vue"),
          meta: { title: "Tienda" },
        },
        {
          path: "carrito",
          name: "carrito",
          component: () => import("@/views/CartView.vue"),
          meta: { title: "Carrito de compras" },
        },
        {
          path: "lista-deseos",
          name: "lista-deseos",
          component: () => import("@/views/WishlistView.vue"),
          meta: { title: "Lista de deseos", requiresAuth: true },
        },
        {
          path: "direcciones",
          name: "direcciones",
          component: () => import("@/views/AddressesView.vue"),
          meta: { title: "Mis direcciones", requiresAuth: true },
        },
        {
          path: "checkout",
          name: "checkout",
          component: () => import("@/views/CheckoutView.vue"),
          meta: { title: "Finalizar compra", requiresAuth: true },
        },
        {
          path: "mis-pedidos",
          name: "mis-pedidos",
          component: () => import("@/views/MyOrdersView.vue"),
          meta: { title: "Mis pedidos", requiresAuth: true },
        },
        {
          path: "mis-pedidos/:id(\\d+)",
          name: "pedido-detalle",
          component: () => import("@/views/OrderDetailView.vue"),
          meta: { title: "Detalle de pedido", requiresAuth: true },
        },
        {
          path: "vendedor",
          name: "panel-vendedor",
          component: () => import("@/views/VendorDashboardView.vue"),
          meta: {
            title: "Panel de Vendedor",
            requiresAuth: true,
            requiresVendor: true,
          },
        },
        {
          path: "admin",
          name: "panel-admin",
          component: () => import("@/views/AdminDashboardView.vue"),
          meta: {
            title: "Panel Admin",
            requiresAuth: true,
            requiresAdmin: true,
          },
        },
        {
          path: "login",
          name: "login",
          component: () => import("@/views/LoginView.vue"),
          meta: { title: "Iniciar sesión", guestOnly: true },
        },
        {
          path: "register",
          name: "register",
          component: () => import("@/views/RegisterView.vue"),
          meta: { title: "Crear cuenta", guestOnly: true },
        },
        {
          path: ":pathMatch(.*)*",
          name: "not-found",
          component: () => import("@/views/NotFoundView.vue"),
          meta: { title: "No encontrado" },
        },
      ],
    },
  ],
});

router.beforeEach(async (to) => {
  const auth = useAuthStore();
  await auth.initialize();

  if (to.meta.guestOnly && auth.isAuthenticated) {
    return { path: "/" };
  }

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { path: "/login", query: { redirect: to.fullPath } };
  }

  if (to.meta.requiresAdmin && !auth.isAdmin) {
    useToastStore().warning(
      "Acceso restringido",
      "Se requiere rol de Administrador de Plataforma para acceder a esa sección.",
    );
    return { path: "/" };
  }

  if (to.meta.requiresVendor && !auth.isSeller) {
    useToastStore().warning(
      "Acceso restringido",
      "Esta sección está reservada para dueños de empresa o gestores de tienda.",
    );
    return { path: "/" };
  }

  return true;
});

router.afterEach((to) => {
  document.title = to.meta.title
    ? `${to.meta.title} · AndinaMarket`
    : "AndinaMarket";
});

export default router;

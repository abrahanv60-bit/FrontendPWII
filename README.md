# AndinaMarket — Frontend

Interfaz web del marketplace **AndinaMarket**, desarrollada con **Vue 3**, **TypeScript** y **Tailwind CSS v4**, conectada a la API REST en .NET 10 (`ProyectoBackend`).

---

## Stack Tecnológico

- **Framework:** Vue 3 (Composition API + `<script setup>`)
- **Lenguaje:** TypeScript
- **Build Tool:** Vite (con proxy integrado hacia `/api`)
- **Estilos:** Tailwind CSS v4
- **Estado Global:** Pinia (`authStore`, `cartStore`, `wishlistStore`, `toastStore`)
- **Enrutamiento:** Vue Router (con *guards* por autenticación y roles)

---

## Funcionalidades Principales

- **Público:** Home, catálogo con búsqueda, filtros por categoría/tienda y paginación, detalle de producto con selector de variantes y vista por tienda.
- **Comprador:** Carrito de compras (invitado y autenticado con fusión automática al iniciar sesión), lista de deseos, gestión de direcciones, checkout transaccional con cupones y pagos, historial de pedidos con línea de tiempo de envíos y cancelación pre-despacho.
- **Panel Vendedor (`/vendedor`):** Gestión de pedidos y envíos, control de inventario y movimientos de stock, administración de productos y cupones.
- **Panel Admin (`/admin`):** Captura/aprobación de pagos, verificación y comisiones de empresas, y gestión de usuarios.

---

## Estructura del Proyecto

```text
src/
├── assets/        # Estilos globales (Tailwind CSS)
├── components/    # Componentes reutilizables por dominio (admin, auth, catalog, checkout, common, direcciones, layout, pedidos, vendedor)
├── layouts/       # Plantillas de diseño (PublicLayout)
├── router/        # Rutas y guards de autenticación/roles
├── services/      # Cliente HTTP (JWT + X-Token-Sesion) y servicios por módulo
├── stores/        # Stores globales de Pinia
├── types/         # Interfaces TypeScript sincronizadas con los DTOs del backend
├── utils/         # Utilidades de formato (moneda, fechas)
└── views/         # Vistas principales de la aplicación

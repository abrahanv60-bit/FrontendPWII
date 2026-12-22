export interface Categoria {
  categoriaId: number;
  categoriaPadreId: number | null;
  nombre: string;
  slug: string;
  nivel: number;
  activa: boolean;
}

export interface CategoriaArbol {
  categoriaId: number;
  nombre: string;
  slug: string;
  nivel: number;
  activa: boolean;
  subcategorias: CategoriaArbol[];
}

export interface Marca {
  marcaId: number;
  nombre: string;
  slug: string;
  logoUrl: string | null;
  activa: boolean;
}

export interface Atributo {
  atributoId: number;
  nombre: string;
  tipoDato: 'TEXTO' | 'NUMERO' | 'COLOR_HEX' | string;
  unidadMedida: string | null;
}

export interface ProductoCategoria {
  productoId: number;
  categoriaId: number;
  categoriaNombre: string;
  esPrincipal: boolean;
}

export interface ProductoImagen {
  imagenId: number;
  productoId: number;
  varianteId: number | null;
  url: string;
  textoAlternativo: string | null;
  orden: number;
  esPortada: boolean;
}

export interface VarianteAtributo {
  varianteId: number;
  atributoId: number;
  valor: string;
  atributoNombre: string;
  tipoDato: string;
  unidadMedida: string | null;
}

export interface ProductoVariante {
  varianteId: number;
  productoId: number;
  sku: string;
  codigoBarras: string | null;
  precio: number;
  precioComparacion: number | null;
  pesoKg: number | null;
  esDefault: boolean;
  activa: boolean;
  stockDisponible: number;
  atributos: VarianteAtributo[];
}

export interface Producto {
  productoId: number;
  tiendaId: number;
  tiendaNombre: string | null;
  tiendaSlug: string | null;
  marcaId: number | null;
  marcaNombre: string | null;
  nombre: string;
  slug: string;
  descripcionCorta: string;
  descripcionLarga: string | null;
  tipoProducto: string;
  estado: string;
  imagenPortadaUrl: string | null;
  precioDesde: number | null;
  precioHasta: number | null;
  varianteDefaultId: number | null;
  stockTotalDisponible: number;
  creadoEn: string;
  categorias: ProductoCategoria[];
  imagenes: ProductoImagen[];
  variantes: ProductoVariante[];
}

export interface ProductosFiltro {
  q?: string;
  categoriaId?: number;
  tiendaId?: number;
  marcaId?: number;
  estado?: string;
  page?: number;
  pageSize?: number;
}

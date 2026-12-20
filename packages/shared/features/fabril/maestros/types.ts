// packages/shared/features/fabril/maestros/types.ts
// Tipos del dominio Maestros (Catálogos base: Categoría, Aroma, Presentación, Color)
// Single Responsibility: Solo definiciones de tipos y configuración declarativa.

export interface MaestroBase {
  id: number;
  nombre: string;
  descripcion?: string | null;
  activo: boolean;
  fecha_creacion: string;
  fecha_actualizacion: string;
}

export interface Categoria extends MaestroBase {}
export interface Aroma extends MaestroBase {}
export interface Presentacion extends MaestroBase {}
export interface Color extends MaestroBase {}

export type MaestroTipo = 'categorias' | 'aromas' | 'presentaciones' | 'colores';

export interface MaestroConfig {
  titulo: string;
  endpoint: string;
  campos: readonly string[];
  tipo: MaestroTipo;
}

// Configuración centralizada (DRY): un solo lugar para título, endpoint y campos.
// Open/Closed: añadir nuevo maestro = añadir entrada aquí, sin tocar lógica.
export const MAESTROS_CONFIG: Record<MaestroTipo, MaestroConfig> = {
  categorias: {
    titulo: 'Categorías',
    endpoint: 'inventario/categorias',
    campos: ['nombre', 'descripcion', 'activo'] as const,
    tipo: 'categorias',
  },
  aromas: {
    titulo: 'Aromas',
    endpoint: 'produccion/aromas',
    campos: ['nombre', 'descripcion', 'activo'] as const,
    tipo: 'aromas',
  },
  presentaciones: {
    titulo: 'Presentaciones',
    endpoint: 'produccion/presentaciones',
    campos: ['nombre', 'descripcion', 'activo'] as const,
    tipo: 'presentaciones',
  },
  colores: {
    titulo: 'Colores',
    endpoint: 'produccion/colores',
    campos: ['nombre', 'descripcion', 'activo'] as const,
    tipo: 'colores',
  },
} as const;

// Tipo unión de todos los maestros para tipado genérico
export type CualquierMaestro = Categoria | Aroma | Presentacion | Color;

// Helper para obtener config por tipo
export const getMaestroConfig = (tipo: MaestroTipo): MaestroConfig => MAESTROS_CONFIG[tipo];

// Columnas de tabla genéricas (se usan en MaestroTable)
export interface ColumnaTabla {
  key: string;
  header: string;
  render?: (item: CualquierMaestro) => React.ReactNode;
  width?: string;
}

export const COLUMNAS_MAESTRO: ColumnaTabla[] = [
  { key: 'nombre', header: 'Nombre', width: '35%' },
  { key: 'descripcion', header: 'Descripción', width: '40%' },
  { key: 'activo', header: 'Estado', width: '15%' },
  { key: 'acciones', header: 'Acciones', width: '10%' },
];
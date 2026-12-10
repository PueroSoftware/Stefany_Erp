# Documento Técnico — Slider Comercial de Aromas (Flip Card)

## 1. Objetivo
Implementar un carrusel horizontal en la pantalla de inicio (`Inicio`) que muestre **los 25 aromas** de la tabla `produccion.Aroma`, con su foto real y un efecto "volteo naipe" (flip 3D) que revele la descripción del aroma.

- Web (hover): voltea automáticamente
- Móvil (tap): toggle manual

---

## 2. Arquitectura

### 2.1 Flujo de datos
```
Usuario abre Inicio
       ↓
CarouselAromas monta
       ↓
useEffect → GET /api/produccion/aromas/ (paginado 20/page)
       ↓
Recorre todas las páginas → array Aroma[25]
       ↓
FlatList renderiza 25 tarjetas
       ↓
Cada tarjeta:
  - Front: Image(uri: ../assets/sliders/<slug>/<slug>-1.jpg)
  - Back:  Texto (nombre + descripción)
  - Flip:  CSS transform rotateY(180deg) + backface-visibility
```

### 2.2 Endpoints usados
| Método | Endpoint | Respuesta |
|---|---|---|
| GET | `/api/produccion/aromas/` | `{count, next, previous, results: Aroma[]}` |

`Aroma = { id_aroma, nombre, descripcion, activo }`

---

## 3. Estructura de archivos

```
frontend/
├── src/
│   ├── assets/sliders/                    # 109 imágenes (fuente local)
│   │   ├── aloe_vera/aloe_vera-1.jpg..4.jpg
│   │   ├── arroz/arroz-1.jpg..7.jpg
│   │   ├── ... (25 carpetas = 25 aromas BD)
│   │
│   ├── componentes/
│   │   ├── CarouselAromas.tsx            # Componente principal (NUEVO)
│   │   └── index.tsx                      # export { CarouselAromas }
│   │
│   ├── pantallas/
│   │   └── Inicio.tsx                     # Consume CarouselAromas (ACTUALIZADO)
│   │
│   └── servicio/
│       └── api.ts                         # Axios + BASE_URL + interceptors
```

---

## 4. Componente `CarouselAromas`

### Props
```tsx
interface CarouselAromasProps {
  autoPlay?: boolean;      // default: true (solo web)
  intervalMs?: number;     // default: 5000 ms
  showTitle?: boolean;     // default: true
}
```

### Estados internos
| Estado | Tipo | Descripción |
|---|---|---|
| `aromas` | `Aroma[]` | 25 items de la API |
| `loading` | `boolean` | Spinner mientras carga |
| `currentIndex` | `number` | Índice visible (dots) |
| `flipped` | `Set<number>` | Índices volteados (hover/tap) |

### Flip logic (CSS-in-JS via StyleSheet)
```tsx
// Cara frontal
faceFront: { position: 'absolute', width: '100%', height: '100%', backfaceVisibility: 'hidden' }

// Cara trasera
faceBack: { 
  position: 'absolute', 
  width: '100%', 
  height: '100%', 
  backfaceVisibility: 'hidden', 
  transform: [{ rotateY: '180deg' }] 
}

// Contenedor animado
card: { transform: [{ perspective: 1000 }], transitionDuration: 600 }
cardFlipped: { transform: [{ perspective: 1000 }, { rotateY: '180deg' }] }
```

### Triggers
| Plataforma | Evento | Acción |
|---|---|---|
| Web | `onMouseEnter` | `setFlipped(add index)` |
| Web | `onMouseLeave` | `setFlipped(delete index)` |
| Móvil | `onPress` | `toggleFlip(index)` |

---

## 5. Convención de imágenes

| Origen (Drive) | Destino (repo) | Uso en slider |
|---|---|---|
| `arroz1.jpg` | `sliders/arroz/arroz-1.jpg` | `../assets/sliders/arroz/arroz-1.jpg` |
| `aloe1.jpeg` | `sliders/aloe_vera/aloe_vera-2.jpg` | `../assets/sliders/aloe_vera/aloe_vera-1.jpg` |

- **Siempre se usa la `-1.jpg`** como portada del aroma en el slider.
- Las demás (`-2`, `-3`…) disponibles para futura galería de detalle.

---

## 6. Fallback de descripciones

La BD tiene `descripcion: ""` en todos los registros. El componente incluye un mapa hardcodeado:

```ts
const DESCRIPCIONES: Record<string, string> = {
  aloe_vera: "Calmante y regenerador, ideal para pieles sensibles.",
  carbon_activo: "Detox profundo, absorbe impurezas y exceso de grasa.",
  // ... 25 entradas
};
```

**Prioridad:** `item.descripcion` (BD) → `DESCRIPCIONES[slug]` → "Jabón artesanal natural."

---

## 7. Integración en `Inicio.tsx`

```tsx
<ScrollView>
  <Hero marca="Tienda Jabones" tagline="Jabones artesanales naturales..." />
  <CarouselAromas autoPlay={true} intervalMs={5000} showTitle={true} />
  <CTA text="Ver catálogo completo" />
</ScrollView>
```

---

## 8. TypeScript & Lint

```bash
cd frontend && npx tsc --noEmit
# OK — 0 errores
```

---

## 9. Despliegue (Web)

```bash
cd frontend
npx expo start --web --port 8081
# Sirve en http://localhost:8081
# Bundle generado por Metro (react-native-web)
```

**Nota:** El error de DevTools sandbox (`chrome-sandbox`) es solo warning; no afecta al bundle.

---

## 10. Pendientes técnicos

| # | Tarea | Bloqueante |
|---|---|---|
| 1 | Poblar `descripcion` en BD (25 filas) | Admin Django o migración `RunSQL` |
| 2 | Conectar CTA → `CatalogoScreen` | Navegación (ContextoNavegacion) |
| 3 | Icono footer → fabril | URL destino (`tujabones.vercel.app` da 404) |
| 4 | Pipeline WebP + R2 (`sync_r2`) | 5 vars `R2_*` en `.env` |
| 5 | Tests e2e slider (Detox/Playwright) | — |

---

## 11. Referencias

- BITACORA: `docs/BITACORA.md` (entrada 2026-12-08)
- API aromas: `backend/produccion/views.py` → `AromaViewSet`
- Serializer: `backend/produccion/serializers.py` → `AromaSerializer`
- Estilos globales: `frontend/src/tema/colores.ts`, `tipografia.ts`

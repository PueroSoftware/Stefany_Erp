# Checklist — Camino B: Sistema de Diseño Profesional (CSS)
**Objetivo:** Reemplazar Bootstrap 5.2.3 + plantilla "New Age" (263 KB) por un sistema propio basado en tokens Figma (~9 KB).

**Estado actual (2026-12-09):** **Fase 1-2 completadas** — Sistema base + Hero editorial Shikō desplegado en producción (`main` branch, commit `e5f902a`).

---

## FASE 0 — Preparación (30 min) ✅ **COMPLETADA**

- [x] Clonar repo `github.com/PueroSoftware/Tajmeel_Stefany`
- [x] Rama `main` (deploy directo a Vercel)
- [x] Backup CSS antiguos (`styles.css`, `home-styles.css`, `about-styles.css`, `galeria.css`, `contacto.css`, `vcard.css`)
- [x] Auditoría: 169 clases reales usadas en 10 páginas HTML

---

## FASE 1 — Tokens + Paleta Shikō Beauty (2 h) ✅ **COMPLETADA**

### 1.1 Tokens en `css/base.css` @layer tokens
- [x] **Paleta 10 tokens crema→espresso** (Shikō + terracota acento):
  - `--brand-50:#FAF7F5` (fondo) → `--brand-900:#2D0D09` (footer/texto)
  - `--brand-600:#823B25` terracota = acento único (badges, hover, enlaces)
- [x] **Semánticos mapeados:** `--color-primary:var(--brand-700)`, `--color-accent:var(--brand-600)`, `--color-light:var(--brand-50)`, `--color-text:var(--brand-900)`, `--color-text-soft:var(--brand-800)`, `--color-muted:var(--brand-400)`
- [x] **Tipografía:** `--font-body:Mulish` + `--font-head:Cormorant Garamond` (serif editorial)
- [x] **Espaciado escala 8px base:** `--space-6:4rem` (64px) → `--space-8:10rem` (160px hero)
- [x] **Tokens tipografía editorial:** `--text-display`, `--text-display-2`, `--text-lead`, `--text-base` (15px/1.7)
- [x] **Radios, sombras, z-index, breakpoints, contenedor, transiciones** — actualizados

### 1.2 Verificación
- [x] Un solo `:root` en `base.css` (antes 3 archivos con tokens)
- [x] 0 colores hex sueltos fuera de tokens
- [x] **Dark mode ELIMINADO** — no existía tema real, rompía en móvil

---

## FASE 2 — Base & Reset Editorial (1 h) ✅ **COMPLETADA**

### 2.1 `css/base.css` @layer reset
- [x] Box-sizing global, scroll-behavior, scroll-padding-top
- [x] **Body editorial:** `font: var(--text-base) var(--font-body)` = 15px / 1.7 Mulish
- [x] **Headings clamp() serif:** `h1/.display-1: clamp(3rem,8vw,7rem)/1.05 weight 400`, `h2/.display-2: clamp(2rem,4vw,3.5rem)/1.15 weight 600`, `h3-h6` escalados
- [x] **Lead token:** `.lead/.text-lead: clamp(1.125rem,2vw,1.375rem)/1.5 weight 300 muted`
- [x] Focus-visible accesible, `::selection` con `--color-primary`
- [x] Imágenes fluidas, botones/inputs heredan fuente

### 2.2 Dark mode
- [x] **Eliminado** `@media (prefers-color-scheme: dark)` (3 variables sueltas que rompían)

---

## FASE 3 — Layout Hero Full-Bleed + Secciones (3 h) ✅ **COMPLETADA**

### 3.1 Hero editorial (`css/base.css` @layer layout)
- [x] `.masthead`: `min-height:100vh`, flex center, `padding-top:var(--space-8)` desktop / `var(--space-6)` mobile
- [x] `.masthead-bg`: absolute inset z-index 0, `<picture>` 3 fuentes (desktop 1920×1080 16:9, mobile 1080×1350 4:5, fallback 1200×800 3:2), `object-fit:cover`
- [x] `.masthead-content`: relative z-index 10, texto centrado (`.display-1` + `.lead` + `.btn-home`)
- [x] **Eliminados:** `.masthead-device-mockup`, `.video-circle-container`, `.circle` → `display:none`

### 3.2 Secciones + Footer
- [x] `section { padding-top:var(--space-6); padding-bottom:var(--space-6); }`
- [x] `section + section { border-top:1px solid var(--color-muted); }` (separador automático)
- [x] `.content-grid { gap:var(--space-6); }`
- [x] `footer { padding:var(--space-5) 0; }` (mínimo Shikō: 1 línea centrada)

---

## FASE 4 — Home Page: Hero + Featured Grid (2 h) ✅ **COMPLETADA**

### 4.1 `css/pages/home.css` — Reescrito completo
- [x] **Hero:** solo overlay `::after` (gradiente legibilidad) + responsive `.masthead-content`
- [x] **Productos Destacados (NUEVO):** `.featured-products` + `.featured-grid` (4→2→1 cols)
  - `.featured-card`: tarjeta editorial estática (img 1:1 `object-fit:cover`, `h3` serif, `p` muted)
  - Hover: `translateY(-4px)` + `var(--shadow-lg)` — **sin JS, accesible**
  - 4 tarjetas reales: Floral, Maracuyá, Lavanda, Vainilla (imágenes `assets/vcard/`)
- [x] **Mantenidos funcionales:** carrusel aromas horizontal, contacto flotante, modal, canvas, app badges
- [x] **Eliminados:** slider hero, video círculo, cta dual, animaciones fade-slide

### 4.2 `index.html` — Estructura nueva
- [x] `<header class="masthead">` con `<picture>` responsive + `.masthead-content`
- [x] `<section class="featured-products">` con grid 4 tarjetas editoriales
- [x] Features simplificado (4 pilares, sin videos, iconos `.text-gradient`)
- [x] Velas: imagen + texto (orden mobile-first `order-lg`)
- [x] Navbar: transparente → sólida al scroll (JS inline + CSS transition)
- [x] Placeholders hero generados: 4 WebP con dimensiones visibles

---

## FASE 5 — Placeholders + Documentación (1 h) ✅ **COMPLETADA**

### 5.1 Placeholders hero (`assets/img/`)
- [x] `hero-desktop.webp` 1920×1080 (16:9)
- [x] `hero-mobile.webp` 1080×1350 (4:5)
- [x] `hero-fallback.webp` 1200×800 (3:2)
- [x] `og-image.webp` 1200×628 (1.91:1)
- [x] Generados con Python/PIL: fondo `#F3EEEA`, texto dimensiones, diagonales sutiles
- [x] **Listos para reemplazar** con master 2400×2400 en Photoshop (ver `PROMPTS_HERO_IMAGES.md`)

### 5.2 Documentación actualizada
- [x] `docs/BITACORA.md` — entrada 2026-12-09 completa
- [x] `docs/TECNICO_CSS_DESIGN_SYSTEM.md` — tokens, reset, layout, home.css actualizados
- [x] `docs/CHECKLIST_CAMINO_B_DESIGN_SYSTEM.md` — este archivo
- [x] `PROMPTS_HERO_IMAGES.md` — prompts Midjourney/DALL-E/Photoshop AI + specs recortes

---

## FASE 6 — Próximas (Pendientes)

### 6.1 Fase 3 — Navbar refinada (30 min)
- [ ] Mover JS scroll a `js/scripts.js` (separación concerns)
- [ ] Mejorar transición: `backdrop-filter: blur(8px)` en estado scrolled
- [ ] Aria-expanded en toggler móvil

### 6.2 Fase 4 — Secciones asimétricas `/galeria` ✅ **COMPLETADA** (2026-12-10)
- [x] Hero masthead full-bleed (reutiliza hero images existentes, 60vh)
- [x] 5 secciones por familia (Clásicos, Frutales, Herbales, Cereales y Tierra, Tipo Perfume)
- [x] Layout asimétrico 60/40 alternando lados (imagen ↔ texto)
- [x] Columna texto `max-width: 45ch` (legibilidad editorial)
- [x] Lista aromas con bullets terracota, grid 2 cols tablet
- [x] Botón secundario por familia → vcard correspondiente
- [x] Footer actualizado: logo Pucusoft nuevo, link `pucusoft.pages.dev`, clase `.footer-logo`
- [x] Navbar idéntica a home (transparente → sólida al scroll)

### 6.3 Fase 4b — Secciones asimétricas `/about` (pendiente)
- [ ] `/about`: filas alternadas (imagen full-bleed izquierda → texto derecha → siguiente inversa)
- [ ] Texto en columna estrecha `max-width: 45ch`

### 6.4 Fase 5 — Tarjetas producto `/vcard1-5` editoriales (3 h)
- [ ] Grid responsive: 1 col móvil / 2 tablet / 3-4 desktop
- [ ] Tarjeta: foto 1:1 o 4:5 **grande** (sin slider interno)
- [ ] Nombre serif mediano + 1 frase descriptiva body pequeño
- [ ] Precio + botón discreto (secundario)
- [ ] JSON-LD `Product`/`ItemList` mantenido

### 6.5 Fase 6 — Footer mínimo real (15 min)
- [ ] 1 línea centrada: `© 2025 Pucusoft · tajmeelstefany@email.com · @stepha7554`
- [ ] Eliminar badge Pucusoft, redes redundantes

### 6.6 Fase 7 — Fotos reales hero (cuando estén listas)
- [ ] Master 2400×2400 px, 300 dpi, fondo `#FAF7F5`, producto centrado zona segura 1680×1680
- [ ] Recortes automáticos → sobrescribir 4 placeholders
- [ ] `git add assets/img/*.webp && git commit -m "Hero photos reales" && git push`

---

## MÉTRICAS OBJETIVO (Estado actual vs Target)

| Métrica | Antes (Bootstrap) | Actual (Fase 1-2) | Target Final |
|---|---|---|---|
| CSS total (gzipped) | ~45 KB | **~12 KB** | **< 8 KB** |
| Peticiones CSS | 3 archivos + 4 CDN | **2 archivos** (base + page) | **1-2 archivos** |
| `!important` | 1.443 | **<20** | **0** |
| Colores hex únicos | 114 | **0** (solo en tokens) | **0** |
| Librerías iconos | 2 (FA + BI) | **1** (Bootstrap Icons) | **1** |
| z-index valores | 12 arbitrarios | **6 semánticos** | **6** |
| Espaciado base | 4px | **8px** (editorial) | **8px** |
| Tipografía body | 16px/1.5 | **15px/1.7** | **15px/1.7** |
| Hero | Slider + video | **Full-bleed estático** | **Full-bleed estático** |

---

## TESTING VISUAL (Completado Fase 1-2)

- [x] Mobile 375px — hero clamp(), grid 1 col, navbar hamburguesa
- [x] Tablet 768px — hero, grid 2 cols, navbar completa
- [x] Desktop 1440px — hero 100vh, grid 4 cols, navbar scroll sólida
- [x] Accesibilidad: contraste AAA textos/botones, AA acentos, focus visible, alt imágenes
- [x] Performance: `loading="eager"` + `fetchpriority="high"` hero, WebP todas las imágenes

---

## ENTREGABLES — Estado

| Archivo | Estado | Commit |
|---|---|---|
| `css/base.css` | ✅ Completo (tokens, reset, util, layout, comp, .footer-logo) | `8871697` |
| `css/pages/home.css` | ✅ Completo (hero, featured-grid, sliders) | `e5f902a` |
| `css/pages/about.css` | ✅ Mínimo (logo, slogan, misión/visión) | `e5f902a` |
| `css/pages/galeria.css` | ✅ **Editorial Shikō** (5 familias, layout asimétrico, sin sliders) | `8128b48` |
| `css/pages/contacto.css` | ✅ Formulario | `e5f902a` |
| `css/pages/vcard.css` | ✅ Grid 2×2 tarjetas | `e5f902a` |
| `index.html` | ✅ Hero + featured-grid + navbar scroll + footer actualizado | `8871697` |
| `about.html` | ✅ Fonts actualizadas | `e5f902a` |
| `galeria.html` | ✅ **Editorial completa** (hero + 5 familias + footer) | `8128b48` |
| `contacto.html` | ✅ Fonts + bootstrap-icons | `e5f902a` |
| `gracias.html` | ✅ Fonts | `e5f902a` |
| `vcard1-5.html` | ✅ Fonts + bootstrap-icons | `e5f902a` |
| `assets/img/hero-*.webp` | ✅ 4 placeholders + 1 JPG optimizados (172 KB total) | `1941437` |
| `assets/img/LogoPucusoft.webp` | ✅ Logo footer nuevo (120×120, 7 KB) | `8871697` |
| `PROMPTS_HERO_IMAGES.md` | ✅ Prompts + specs | `e5f902a` |
| `js/scripts.js` | ⚠️ Navbar scroll inline + slider population (Fase 3) | `a64c20a` |

---

## BLOQUEANTES CONOCIDOS

- [ ] Repo landing distinto al ERP (`PueroSoftware/Tajmeel_Stefany`) — **OK, trabajo directo en ese repo**
- [ ] Botón "Tienda" → WhatsApp (decidido, funcional)
- [ ] Imágenes galería/vcard: ya en WebP, optimizadas
- [ ] **Fotos hero reales** — esperando master 2400×2400 del fotógrafo/diseñador

---

## PRÓXIMO HITO

**Cuando tengas las fotos hero:** Reemplazar 4 placeholders en `assets/img/` → `git add assets/img/*.webp && git commit -m "Hero photos reales" && git push` → Vercel auto-deploy.

Luego: **Fase 4** (secciones asimétricas about/galeria) → **Fase 5** (vcards editoriales).

---

**Fecha inicio Fase 1-2:** 2026-12-09  
**Fecha fin Fase 1-2:** 2026-12-09 (desplegado en producción)  
**Responsable:** Tú + Agente

---

## LO QUE ACABAS DE APRENDER (Resumen Fase 1-2)

1. **Hero full-bleed CSS**: `position:absolute; inset:0; z-index:0` + `object-fit:cover` + `<picture>` responsive = 0 JS, máximo rendimiento, CLS 0
2. **Spacing scale 8px base**: `--space-6:4rem` a `--space-8:10rem` crea "aire editorial" sin media queries complejas
3. **Tipografía clamp() + serif**: `clamp(3rem,8vw,7rem)/1.05` en Cormorant Garamond weight 400 = headline que respira y escala fluido
4. **Grid estático > Slider**: 4 tarjetas `.featured-card` con hover `translateY(-4px)` comunican variedad sin JS, accesibles, 0 CLS
5. **Navbar scroll state**: CSS `transition:background,box-shadow` + JS `window.scrollY>60` = progresiva, no brusca
6. **Placeholders con dimensiones visibles** = comunicación clara al fotógrafo ("aquí va 1920×1080")
7. **Eliminar dark mode roto** > arreglar dark mode falso — decisión pragmática
8. **Separar base/pages** = escalable: `base.css` global reusable, `pages/*.css` overrides específicos
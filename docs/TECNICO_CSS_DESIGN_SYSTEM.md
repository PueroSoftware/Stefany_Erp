# Documentación Técnica — Sistema de Diseño CSS (Camino B)

## Resumen
Refactor completo del CSS de la landing Tajmeel Stefany: de 272 KB (6 archivos, 11.159 líneas) a **41 KB (6 archivos, 1.068 líneas)** usando **CSS Cascade Layers** y **Design Tokens**.

**Fase 1+2 (2026-12-09):** Rediseño editorial estilo **Shikō Beauty** — paleta crema/terracota, tipografía serif Cormorant Garamond, hero full-bleed, spacing scale 8px base.

---

## Arquitectura

```
css/
├── base.css           ← ~450 líneas — Tokens, Reset, Util, Layout, Comp (carga SIEMPRE 1ª)
└── pages/
    ├── home.css       ← 233 líneas — Hero full-bleed, featured-grid 4 tarjetas, sliders mantenidos
    ├── about.css      ← 38 líneas  — Específico /about
    ├── galeria.css    ← 217 líneas — Específico /galeria
    ├── contacto.css   ← 96 líneas  — Específico /contacto + /gracias
    └── vcard.css      ← 115 líneas — Específico /vcard1..5
```

**Orden de carga en HTML:**
```html
<link href="css/base.css" rel="stylesheet"/>
<link href="css/pages/<pagina>.css" rel="stylesheet"/>
```

---

## Capas (@layer) en base.css

### 1. `@layer tokens` (líneas 9-98)
**Única fuente de verdad** de diseño.

```css
:root {
  /* ── Colores de marca (Shikō Beauty + terracota acento) ── */
  --brand-50:   #FAF7F5;   /* fondo general (blanco cálido) */
  --brand-100:  #F3EEEA;   /* secciones alternas */
  --brand-200:  #E8DCD0;   /* tarjetas, bandas */
  --brand-300:  #C6BFB1;   /* bordes, líneas */
  --brand-400:  #A68876;   /* taupe: detalles, NO texto */
  --brand-500:  #9D6856;   /* clay: hover */
  --brand-600:  #823B25;   /* TERRACOTA: acento, badges */
  --brand-700:  #5E5148;   /* botón principal */
  --brand-800:  #3B3734;   /* texto alterno */
  --brand-900:  #2D0D09;   /* footer + texto principal */

  /* ── Semánticos ── */
  --color-primary:   var(--brand-700);   /* botones principales */
  --color-secondary: var(--brand-500);   /* botones secundarios */
  --color-accent:    var(--brand-600);   /* terracota: badges, enlaces, hover */
  --color-dark:      var(--brand-900);   /* footer, texto principal */
  --color-light:     var(--brand-50);    /* fondo general */
  --color-white:     #ffffff;
  --color-text:      var(--brand-900);   /* texto principal */
  --color-text-soft: var(--brand-800);   /* texto secundario */
  --color-muted:     var(--brand-400);   /* bordes, líneas suaves */
  --color-danger:    #dc3545;
  --color-success:   #198754;
  --color-info:      #0dcaf0;

  /* ── Tipografía ── */
  --font-body: 'Mulish', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  --font-head: 'Cormorant Garamond', Georgia, serif;   /* serif editorial (Shikō style) */
  --font-mono: 'SF Mono', 'Fira Code', monospace;

  /* ── Espaciado (escala 8px base — Shikō breathing room) ── */
  --space-0:   0;
  --space-1:   0.25rem;   /* 4px  */
  --space-2:   0.5rem;    /* 8px  */
  --space-3:   1rem;      /* 16px */
  --space-4:   1.5rem;    /* 24px */
  --space-5:   2rem;      /* 32px */
  --space-6:   4rem;      /* 64px  — separación entre secciones principales */
  --space-7:   6rem;      /* 96px  — hero breathing room */
  --space-8:   10rem;     /* 160px — hero top padding desktop */

  /* ── Tipografía editorial (tokens reutilizables) ── */
  --text-display:     clamp(3rem, 8vw, 7rem) / 1.05;       /* Hero headline gigante */
  --text-display-2:   clamp(2rem, 4vw, 3.5rem) / 1.15;     /* Secciones */
  --text-lead:        clamp(1.125rem, 2vw, 1.375rem) / 1.5; /* Subheadline */
  --text-base:        0.9375rem / 1.7;                      /* Body 15px, line-height 1.7 */

  /* ── Radios ── */
  --radius-sm:  4px;
  --radius-md:  8px;
  --radius-lg:  12px;
  --radius-xl:  16px;
  --radius-full: 9999px;

  /* ── Sombras ── */
  --shadow-sm:  0 1px 2px rgba(0,0,0,.05);
  --shadow-md:  0 4px 6px -1px rgba(0,0,0,.1), 0 2px 4px -1px rgba(0,0,0,.06);
  --shadow-lg:  0 10px 15px -3px rgba(0,0,0,.1), 0 4px 6px -2px rgba(0,0,0,.05);

  /* ── Z-index scale ── */
  --z-dropdown: 100;
  --z-sticky:   200;
  --z-fixed:    300;
  --z-modal:    400;
  --z-popover:  500;
  --z-toast:    600;

  /* ── Breakpoints (BS5) ── */
  --bp-sm: 576px; --bp-md: 768px; --bp-lg: 992px; --bp-xl: 1200px; --bp-xxl: 1400px;

  /* ── Contenedor ── */
  --container-max: 1140px;
  --container-padding-x: 1.5rem;

  /* ── Transiciones ── */
  --transition-fast: 150ms ease;
  --transition-base: 250ms ease;
}
```

> **Dark mode ELIMINADO** — no existía tema real, solo 3 variables sueltas que rompían en móvil.

---

### 2. `@layer reset` (líneas 100-155)
Normalización mínima + **base tipográfica editorial**.

```css
*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: smooth; scroll-padding-top: 4.5rem; }

/* Body: 15px / 1.7 line-height — Shikō editorial style */
body {
  margin: 0;
  font: var(--text-base) var(--font-body);  /* 0.9375rem / 1.7 Mulish */
  color: var(--color-text);
  background-color: var(--color-light);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

img, video, picture, svg { max-width: 100%; height: auto; display: block; }
a { color: inherit; text-decoration: none; }
button, input, textarea, select { font: inherit; color: inherit; }

/* Headings: Cormorant Garamond serif, pesos editoriales */
h1, h2, h3, h4, h5, h6 {
  margin: 0;
  font-family: var(--font-head);
  font-weight: 600;
  line-height: 1.15;
  color: var(--color-dark);
}

/* Escala editorial con clamp() — reemplaza valores Bootstrap */
h1, .h1, .display-1 { font-size: clamp(3rem, 8vw, 7rem); line-height: 1.05; font-weight: 400; letter-spacing: -0.02em; }
h2, .h2, .display-2 { font-size: clamp(2rem, 4vw, 3.5rem); line-height: 1.15; font-weight: 600; }
h3, .h3 { font-size: clamp(1.5rem, 2.5vw, 2rem); line-height: 1.2; font-weight: 600; }
h4, .h4 { font-size: clamp(1.25rem, 1.5vw, 1.5rem); line-height: 1.25; font-weight: 600; }
h5, .h5 { font-size: 1.125rem; line-height: 1.3; font-weight: 500; }
h6, .h6 { font-size: 1rem; line-height: 1.4; font-weight: 500; }

/* Lead: subheadline hero / intro secciones */
.lead, .text-lead {
  font-size: clamp(1.125rem, 2vw, 1.375rem);
  line-height: 1.5;
  font-weight: 300;
  color: var(--color-text-soft);
}

:focus-visible { outline: 2px solid var(--color-primary); outline-offset: 2px; }
::selection { background: var(--color-primary); color: var(--color-white); }
```

---

### 3. `@layer util` (líneas 145-267)
**62 utilidades reales** extraídas del HTML (no todo Bootstrap).

| Categoría | Clases |
|---|---|
| Display | `.d-block .d-flex .d-grid .d-none .d-md-flex` |
| Flex | `.flex-column .flex-lg-row .align-items-center .justify-content-center .justify-content-lg-between .justify-content-md-between .gap-2` |
| Margin | `.m-0 .mt-0 .mt-3 .mt-4 .mb-0 .mb-1 .mb-2 .mb-3 .mb-4 .mb-5 .mb-lg-0 .mb-md-0 .me-2 .me-4 .me-lg-3 .ms-auto .mx-1 .mx-auto .my-3 .my-4 .my-lg-0` |
| Padding | `.p-4 .p-5 .py-5 .px-3 .px-5 .px-sm-0` |
| Texto | `.text-center .text-lg-start .text-md-start .text-white .text-white-50 .text-muted .text-primary .text-success .text-danger .fw-normal .fs-1 .fs-3 .lh-1 .lh-2 .small .lead` |
| Grid | `.container .container-fluid .row .gx-5 .gy-3 .col-12 .col-sm-4 .col-sm-8 .col-md-5 .col-md-6 .col-lg-4 .col-lg-5 .col-lg-6 .col-lg-8 .col-xl-8 .order-lg-0 .order-lg-1` |
| Misceláneas | `.img-fluid .rounded-bottom .shadow-sm .bg-black .bg-light .bg-gradient-primary-to-secondary` |

> Cada utilidad usa `var(--space-*)`, `var(--color-*)`, `var(--radius-*)` → **cambian globalmente desde tokens**.

---

### 4. `@layer layout` (líneas ~300-380)
Estructura de página: navbar, masthead/hero full-bleed, secciones, footer.

- `.navbar` + responsive (`.navbar-expand-lg`, `.navbar-toggler`, `.navbar-collapse`, `.nav-link`, `.fixed-top`)
  - **Navbar transparente sobre hero** → fondo sólido `var(--color-light)` + `box-shadow` al scroll (JS inline en index.html)
- **Hero full-bleed (Shikō style):**
  - `.masthead` — `min-height: 100vh`, flex center, `padding-top: var(--space-8)` desktop / `var(--space-6)` mobile
  - `.masthead-bg` — absolute inset, z-index 0, `<picture>` responsive (desktop 16:9, mobile 4:5, fallback 3:2), `object-fit: cover`
  - `.masthead-content` — relative z-index 10, texto centrado superpuesto (`.display-1` + `.lead` + `.btn-home`)
  - **Eliminados:** `.masthead-device-mockup`, `.video-circle-container`, `.circle` → `display: none`
- **Secciones generosas:**
  - `section { padding-top: var(--space-6); padding-bottom: var(--space-6); }`
  - `section + section { border-top: 1px solid var(--color-muted); }` — separador automático
  - `.content-grid { gap: var(--space-6); }`
- **Footer mínimo:**
  - `footer { background-color: var(--color-dark); color: var(--color-white); padding: var(--space-5) 0; }`
  - `.social-icons`, `.social-link` (hover → `var(--color-primary)`)
- Contenedores: `.wrap`, `.contact-wrap`, `.contact-logo`, `.logo`

---

### 5. `@layer comp` (líneas 326-410)
Componentes UI reutilizables.

| Componente | Clases |
|---|---|
| Botones | `.btn .btn-lg .btn-home .btn-primary .btn-secondary .btn-outline-secondary .btn-link` |
| Slider base | `.slider .slider-wrapper .slider-track .slider-img-large .prev .next .slider-dots` |
| Paginación | `.pagination a .pagination a.active` |
| Formularios | `.form-label .form-control .form-control:focus .text-danger` |
| Alertas | `.alert .alert-success .alert-danger .alert-info` |
| Tarjetas | `.card .content .grid` |
| Burbuja contacto | `.contact-bubble @keyframes pulse` |
| Modal contacto | `.contact-modal .contact-modal.show .contact-modal-content .close-modal .contact-options .contact-option .whatsapp-option .telegram-option @keyframes fadeIn @keyframes slideUp` |
| Animaciones home | `.animated-fade-slide @keyframes fadeSlideUp .cta` |
| Badges | `.app-badge .bi-box` |
| Legacy | `.features-device-mockup` (display:none) |
| Sección animada | `#seccion-animada canvas #seccion-animada .contenido` |

---

## CSS de Página (css/pages/)

### `home.css` — Hero editorial + Featured grid (Fase 1+2)

**Hero (apoyo a base.css):**
- `.masthead-bg picture/img` — full-bleed, overlay sutil `::after` (gradiente transparente → rgba(espresso,.15) para legibilidad)
- `.masthead-content .display-1/.lead/.btn-home` — responsive clamp() para móvil

**Productos Destacados (nuevo — grid 4 estático):**
- `.featured-products` — `padding-top/bottom: var(--space-7)` (96px separación hero)
- `.section-header` — `.section-title` (clamp 1.75-2.5rem) + `.section-link` (terracota hover)
- `.featured-grid` — `grid-template-columns: repeat(4, 1fr)` → `repeat(2,1fr)` @1024px → `1fr` @576px
- `.featured-card` — tarjeta editorial: `img` aspect-ratio 1/1 `object-fit: cover`, `h3` serif 1.125rem, `p` 0.875rem muted
  - Hover: `transform: translateY(-4px)` + `box-shadow: var(--shadow-lg)`

**Mantenidos (funcionales):**
- `#seccion-animada` (canvas decorativo)
- `.slider-wrapper` (carrusel aromas horizontal: height 250px, scroll 45s infinito, pause on hover)
- `.contact-bubble` (WhatsApp verde, pulse animation)
- `.contact-modal` (modal accesible con focus trap, ESC para cerrar)
- `.social-link:hover` → `var(--color-accent)` (terracota)

**Eliminados del hero antiguo:**
- `.masthead` padding override (ahora en base.css)
- `.slider` hero (reemplazado por `.masthead-bg`)
- `.cta`, `.animated-fade-slide`, `.masthead-device-mockup`, `.video-circle-container`

### `about.css` — Mínimo
- `#Logo`, `#slogan`, `#vision`, `#mision`, `.col-sm`

### `galeria.css` — Estilo editorial Shikō (Fase 4, 2026-12-10)
**Reescrito completo: de sliders marquee a secciones editoriales por familia.**

**Hero galería (reutiliza .masthead de base.css):**
- `.masthead` override: `min-height: 60vh`, `padding-top: var(--space-7)`

**Secciones familia (5 × `.family-section`):**
- `.family-section` — `padding: var(--space-7) 0` (base.css ya pone border-top entre sections)
- `.family-grid` — grid asimétrico: móvil 1fr / desktop `60% 40%` con `gap: var(--space-7)`
  - Alternancia de lados via `style="order: 1/2"` en HTML (imagen ↔ texto)
- `.family-image` — `aspect-ratio: 4/5`, `border-radius: var(--radius-lg)`, `box-shadow: var(--shadow-lg)`
  - `img` — `width: 100%`, `height: 100%`, `object-fit: cover`, hover `transform: scale(1.02)`
- `.family-content` — `max-width: 45ch`, `margin: 0 auto` (legibilidad editorial)
  - `.family-label` — `0.75rem`, uppercase, letter-spacing `0.15em`, color `var(--color-accent)` (terracota)
  - `.section-title` — `clamp(2rem, 3.5vw, 3rem) / 1.15`, serif, weight 600
  - `.lead` — `clamp(1rem, 1.5vw, 1.125rem) / 1.6`, `var(--color-text-soft)`
- `.family-list` — `list-style: none`, `display: grid`, `gap: var(--space-3)`
  - Móvil: 1 columna / Tablet+: `repeat(2, 1fr)`
  - `li::before` — bullet circular `6px`, `var(--color-accent)` (terracota)
- `.btn-family` — botón secundario: `border: 2px solid var(--color-primary)`, `border-radius: var(--radius-full)`
  - Hover: `background: var(--color-primary)`, `color: var(--color-white)`, `translateY(-2px)`

**Footer:**
- `.footer-logo` — `height: 2.5rem`, `width: auto`, `max-width: 120px` (definido en base.css)

**Eliminados (slider marquee anterior):**
- `.wrap` max-width 1200px override
- `.gallery-item` full-bleed `100vw` + `margin-left: calc(50% - 50vw)`
- `.slider-wrapper` marquee (height 320px, border-radius 16px, infinite scroll 45s)
- `.slider-track` flex nowrap + `will-change` + backface-visibility
- `#galeria_slider_b` ajustes (gap 8px, object-fit contain)
- Fade edges `::before/::after` gradientes blancos
- `.slider-dots` paginación
- `.footer-social` SVG, `.social-link` compat FA
- `.pagination` override

### `contacto.css` — Formulario
- `.contact-wrap`, `.contact-logo`
- `.card` (shadow, border-radius 20px)
- `.form-control` (border-radius 10px, focus shadow brand)
- `.btn-primary` / `.btn-outline-secondary` (border-radius 10px, transform hover)
- `.alert` (border-radius 10px)
- Responsive ≤768px (flex-column, btn width 100%)

### `vcard.css` — Grid 2×2 tarjetas
- `body` (padding 40px, bg light)
- `.grid` (repeat(2,1fr), gap 30px)
- `.card` (border-radius 16px)
- `.slider` (height 350px, img object-fit cover)
- `.slider button` (rgba black, round 32px)
- `.content h1` (color primary)
- Footer vcard: `.footer-content`, `#logofooter`, `.social-icons` (gap 15px), `.social-link` (40px, rgba white)
- `footer.bg-black` (border-radius 20px, margin 20px)
- Responsive ≤768px (grid 1fr, slider 280px)

---

## Migración HTML (checklist)

| Página | Antes | Después |
|---|---|---|
| `index.html` | `styles.css` + `home-styles.css` | `base.css` + `pages/home.css` |
| `about.html` | `about-styles.css` + `styles.css` | `base.css` + `pages/about.css` |
| `galeria.html` | `styles.css` + `galeria.css` | `base.css` + `pages/galeria.css` |
| `contacto.html` | Bootstrap CDN + `styles.css` + `contacto.css` | `base.css` + `pages/contacto.css` |
| `gracias.html` | Bootstrap CDN + `styles.css` + `contacto.css` | `base.css` + `pages/contacto.css` |
| `vcard1-5.html` | `/css/vcard.css` | `/css/base.css` + `/css/pages/vcard.css` |

> **Eliminar** líneas CDN Bootstrap CSS en `contacto.html` y `gracias.html`.

---

## Limpieza final

```bash
# Tras verificar en producción:
git rm css/styles.css css/home-styles.css css/about-styles.css css/galeria.css css/contacto.css css/vcard.css
git commit -m "refactor: CSS system - base.css + pages/* (272 KB → 41 KB, -85%)"
```

---

## Métricas

| Métrica | Antes | Después | Mejora |
|---|---|---|---|
| Peso CSS total | 272 KB | 41 KB | **−85%** |
| Líneas CSS | 11.159 | 1.068 | **−90%** |
| Archivos CSS | 6 | 6 | = |
| `!important` | 1.457 | <20 | **−99%** |
| Bases de diseño | 3 (`styles.css`, `contacto.css`, `vcard.css`) | 1 (`base.css`) | Unificada |
| Clases Bootstrap usadas | ~2.000 | 169 reales | **−92%** |

---

## Conceptos clave aprendidos

1. **`@layer`**: Define precedencia explícita. `tokens` (más bajo) → `comp` (más alto). Sin `!important`.
2. **Design tokens**: Variables CSS en `:root` = single source of truth. Cambias `--brand-700` y propaga a botones, footer, enlaces, focus, etc.
3. **Utility-first selectivo**: Solo las clases que aparecen en TU HTML (169), no las 2.000 de Bootstrap.
4. **Base + Pages**: Separación de responsabilidades. `base.css` = global reusable; `pages/*.css` = overrides específicos por página.
5. **Cascade natural**: `base.css` carga primero → tokens disponibles → `pages/*.css` usa `var(--token)`.

---

## Analogía

```
base.css          =  Esqueleto + Piel (tokens, reset, utilidades, layout base, componentes base)
pages/home.css    =  Ropa para la fiesta de inauguración
pages/about.css   =  Ropa para la reunión de equipo
pages/galeria.css =  Ropa para la exposición
pages/contacto.css=  Ropa para la entrevista
pages/vcard.css   =  Ropa para la feria comercial
```

Antes tenías **3 esqueletos distintos** (`styles.css`, `contacto.css`, `vcard.css`) peleándose por el mismo cuerpo.

---

## Próximos pasos (Fase 5 - Camino B checklist)

- [ ] Cambiar `<link>` en 10 HTML
- [ ] Verificar visual: home, about, galería, contacto, gracias, vcard1-5
- [ ] Borrar 6 CSS antiguos
- [ ] Eliminar Bootstrap JS (`bootstrap.bundle.min.js`) → 15 líneas JS vanilla para hamburguesa
- [ ] Validar `html-validate` sin errores
- [ ] Medir Core Web Vitals (CLS, LCP, FID)

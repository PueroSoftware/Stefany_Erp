 **Plan claro propuesto**  
   
**FASE 1.5 — Cerrar FASE 1 (shared)**  
-  packages/shared npm run build (ya pasa) + publicar/npm link reproducible.  
-  Consolidar packages/shared/models/ → types/ (hoy fabril.api.ts importa @/models/*, el resto @/types/*).  
-  Borrar packages/shared/hooks/ vacío.  
- Smoke test: importar ThemeProvider, api, useAuth, Screen desde ambos frontends.  
Aceptación: build shared OK + tsc --noEmit OK en las 2 apps + export web que renderice contenido real.  
**FASE 2 — frontend-cliente ejecutable (doc FASE 2)**  
-  index.ts → ./src/App; borrar App.tsx template de la raíz.  
-  Splash: crear src/assets/hero.png (o quitar splash.image).  
-  npx expo start → login real con fabril@tiendasoap.com y flujo cliente.  
-  npx expo export --platform web y verificar el bundle (buscar "Tienda Jabones", no "Open up App.tsx").  
Aceptación: bundle real < 500KB, login + catálogo + carrito + checkout visibles.  
**FASE 3 — frontend-fabril ejecutable (doc FASE 3)**  
- Mover src/app.json → app.json raíz (las rutas ./src/assets/... quedan correctas).  
- Crear index.ts (registerRootComponent), main y scripts en package.json.  
- Completar deps Expo (expo, expo-status-bar, expo-font, expo-asset, react-dom, react-native-web, react-native-safe-area-context, @react-native-async-storage, axios).  
- Splash hero.png (o quitar).  
- Eliminar duplicados muertos: src/features/{dashboard,inventory,purchases,production,sales,users}/ (duplican features/fabril/). Conservar auth (Login/Register), navegacion/BarraTabs.tsx.  
-  expo start + login fabril + 6 módulos + export web verificado.  
Aceptación: app corre, 6 pantallas con datos, bundle propio con contenido admin.  
**FASE 4 — Deploy + CI (doc FASE 4)**  
-  Vercel frontend-cliente (root frontend-cliente/).  
-  Render/Vercel frontend-fabril (IP allowlist).  
-  GitHub Actions P-17: tsc + expo export de ambas + pytest backend.  
-  EXPO_PUBLIC_API_URL por entorno y CORS con ambos orígenes.  
Aceptación: pipeline verde y 2 URLs desplegadas.  
**FASE 5 — Backend refinements (doc FASE 5)**  
-  EnvioViewSet: filtro explícito por id_pedido (o filterset_fields) + test.  
-  Extraer ventas/services/checkout.py y payments.py (views finas).  
-  Correr 29/29 con PostgreSQL (docker compose up -d postgres + pytest).  
Aceptación: 29/29 + nuevo test de envíos por pedido.  
**FASE 6 — Seguridad frontend (S-10/S-11)**  
-  S-10: tokens en expo-secure-store (fallback web) en packages/shared/api/client.ts.  
-  S-11 (manual): rotar credenciales + git filter-repo — documentar runbook.  
Aceptación: checklist de seguridad actualizado; S-10 verificado.  
**FASE 7 — Documentación**  
-  Actualizar §2 (monorepo real: 2 apps + shared) y §13 (estado real).  
-  Changelog [1.2.1]… con cierre FASE 1/2/3.  
-  Entrada de bitácora con esta sesión (imports, BarraTabs, apps no ejecutables).  
- Decidir y documentar el destino de frontend/ legacy.  
Aceptación: docs coinciden con el repositorio; sin "pendientes" ya hechos.  
**FASE 8 — Landing Camino B (independiente)**  
-  Navbar: JS a js/scripts.js, backdrop-filter, aria-expanded.  
4. Orden recomendado y decisiones  
Dependencias: 1.5 → 2 → 3 → 4; 5 en paralelo (backend); 6/7/8 al final.  

# Frontend — Bloque 1: Fundamentos (api.ts, auth.ts, ContextoAuth, app.json)

> **Fecha:** 2026-12-01  \n> **Versión:** 0.8.0  \n> **Estado:** ✅ Completado y verificado (`tsc --noEmit` = 0 errores, `du -sh src/assets` < 1 MB)

---

## Resumen del bloque

Este bloque corrige **7 problemas críticos** que impedían:
1. Conectar desde Web / iOS (solo emulador Android)
2. Mantener la sesión viva tras un refresh de token
3. Loguearse sin pantalla en blanco (`undefined.tipo`)
4. Registrarse con el contrato actual del backend
5. Construir el bundle web (218 MB de assets no usados)

---

## Archivos modificados

| Archivo | Acción | Líneas aprox. |
|---------|--------|---------------|
| `frontend/src/servicio/api.ts` | **Reescrito completo** | ~85 |
| `frontend/src/servicio/auth.ts` | **Reescrito completo** | ~110 |
| `frontend/src/contexto/ContextoAuth.tsx` | 2 bloques (interfaz + login/register) | ~25 |
| `frontend/app.json` | Limpieza completa | ~37 |
| `frontend/.env` | **Nuevo** (local, gitignored) | 3 |

---

## 1. `frontend/src/servicio/api.ts` — Interceptor robusto

### Cambios clave

```typescript
// ANTES: BASE_URL fija
const BASE_URL = "http://10.0.2.2:8000/api";

// DESPUÉS: por plataforma + variable de entorno
const HOST_POR_DEFECTO = Platform.select({
  android: "http://10.0.2.2:8000",
  default: "http://localhost:8000",
}) ?? "http://localhost:8000";
const HOST = (process.env.EXPO_PUBLIC_API_URL ?? HOST_POR_DEFECTO).replace(/\/+$/, "");
export const BASE_URL = `${HOST}/api`;
```

**Por qué:** `10.0.2.2` es alias del host **solo en emulador Android**. Web e iOS usan `localhost`. La variable `EXPO_PUBLIC_API_URL` (inyectada en build-time) manda en producción.

---

```typescript
// ANTES: un solo interceptor, refresh con la MISMA instancia
api.interceptors.response.use(async (error) => {
  const { data } = await axios.post(`${BASE_URL}/auth/token/refresh/`, { refresh: refreshToken });
  await AsyncStorage.setItem("refresh_token", data.refresh); // ← BUG: guarda undefined
  ...
});
```

```typescript
// DESPUÉS: instancia SEPARADA para refresh (rompe bucle 401→refresh→401)
const refresco = axios.create({ baseURL: BASE_URL, timeout: 15000 });

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    const esRutaRefresh = original?.url?.includes("/auth/token/refresh/") ?? false;

    if (error.response?.status !== 401 || !original || original._retry || esRutaRefresh) {
      return Promise.reject(error);
    }
    original._retry = true;

    try {
      const refreshToken = await AsyncStorage.getItem("refresh_token");
      if (!refreshToken) throw new Error("No hay refresh token guardado");

      const { data } = await refresco.post<{ access: string; refresh?: string }>(
        "/auth/token/refresh/", { refresh: refreshToken }
      );

      await AsyncStorage.setItem("access_token", data.access);
      if (data.refresh) {                    // ← FIX: solo guarda si existe
        await AsyncStorage.setItem("refresh_token", data.refresh);
      }
      original.headers.Authorization = `Bearer ${data.access}`;
      return api(original);                   // reaplica interceptor con token nuevo
    } catch (refreshError) {
      await clearTokens();
      return Promise.reject(refreshError);
    }
  }
);
```

**Concepto clave — *instancia separada para refresh*:**  
Si usas la misma instancia `api`, un 401 en el propio refresh vuelve a entrar al interceptor → **bucle infinito**. La instancia `refresco` no tiene interceptores.

**Concepto clave — *guarda condicional*:**  
`ROTATE_REFRESH_TOKENS=False` en backend ⇒ el refresh **no devuelve** `refresh`. Guardar `data.refresh` (que es `undefined`) corrompe la clave en storage: `"refresh_token" = "undefined"`. El fix: `if (data.refresh)`.

---

```typescript
// ANTES: sin timeout
export const api = axios.create({ baseURL: BASE_URL, ... });

// DESPUÉS: timeout 15s
export const api = axios.create({ baseURL: BASE_URL, timeout: 15000, ... });
```

**Por qué:** sin timeout, una red lenta deja la app "cargando" indefinidamente.

---

## 2. `frontend/src/servicio/auth.ts` — Normalizador de contratos

### Problema: el backend devuelve cosas distintas

| Endpoint | Backend actual | Frontend espera |
|----------|----------------|-----------------|
| `POST /auth/login/` | `{ access, refresh }` | `{ access, refresh, usuario }` |
| `POST /auth/register/` | `{ message, token, usuario }` | `{ access, refresh, usuario }` |

### Solución: `RespuestaAuthCruda` + `normalizarSesion`

```typescript
interface RespuestaAuthCruda {
  access?: string;
  refresh?: string;
  token?: string;      // register lo usa en lugar de access
  usuario?: Usuario;
}

function normalizarSesion(
  raw: RespuestaAuthCruda,
  usuarioRespaldo?: Usuario
): LoginResponse {
  const access = raw.access ?? raw.token;  // acepta ambos nombres
  const usuario = raw.usuario ?? usuarioRespaldo;

  if (!access) throw new Error("El servidor no devolvió un token de acceso");
  if (!usuario) throw new Error("El servidor no devolvió los datos del usuario");

  return { access, refresh: raw.refresh ?? "", usuario };
}
```

### Login con fallback a `/auth/me/`

```typescript
export async function login({ correo, password }: LoginPayload): Promise<LoginResponse> {
  const { data } = await api.post<RespuestaAuthCruda>("/auth/login/", { correo, password });

  // Si el login no trae usuario (caso actual), lo pedimos aparte
  const usuario = data.usuario ?? (await fetchMe());
  const sesion = normalizarSesion(data, usuario);

  await setTokens(sesion.access, sesion.refresh || undefined);
  return sesion;
}
```

### Register tolerante

```typescript
export async function register(payload: RegisterPayload): Promise<LoginResponse> {
  const { data } = await api.post<RespuestaAuthCruda>("/auth/register/", payload);
  const sesion = normalizarSesion(data, data.usuario);  // register SÍ trae usuario
  await setTokens(sesion.access, sesion.refresh || undefined);
  return sesion;
}
```

### `tipo?` opcional en `RegisterPayload`

```typescript
export interface RegisterPayload {
  nombre: string;
  correo: string;
  password: string;
  apellido?: string;
  telefono?: string;
  tipo?: "cliente" | "fabril";   // opcional: el backend decide (S-02)
}
```

**Por qué:** prepara el frontend para cuando el backend fije `tipo = 'cliente'` hardcodeado (fix S-02). El frontend no debe decidir el rol.

---

## 3. `frontend/src/contexto/ContextoAuth.tsx` — Guardia centralizada

### Cambio 1: `tipo?` opcional en la firma

```typescript
// ANTES
register: (payload: { ..., tipo: "cliente" | "fabril" }) => Promise<void>;

// DESPUÉS
register: (payload: { ..., tipo?: "cliente" | "fabril" }) => Promise<void>;
```

### Cambio 2: `aplicarSesion` centralizada

```typescript
// ANTES: duplicado en login y register
const login = async (...) => {
  const data = await apiLogin({ correo, password });
  setUsuario(data.usuario);
  setTipo(data.usuario.tipo);    // ← CRASH si usuario = undefined
  ...
};

const register = async (...) => {
  const data = await apiRegister(payload);
  setUsuario(data.usuario);
  setTipo(data.usuario.tipo);    // ← CRASH
  ...
};
```

```typescript
// DESPUÉS: un solo punto, con respaldo
const aplicarSesion = (u: Usuario) => {
  setUsuario(u);
  setTipo(u.tipo);
  setIsAuthenticated(true);
};

const login = async (correo: string, password: string) => {
  const data = await apiLogin({ correo, password });
  // data.usuario ya viene normalizado; el respaldo evita undefined.tipo
  aplicarSesion(data.usuario ?? (await fetchMe()));
};

const register = async (payload: {...}) => {
  const data = await apiRegister(payload);
  aplicarSesion(data.usuario ?? (await fetchMe()));
};
```

**Por qué:** el error original (`data.usuario.tipo` con `usuario = undefined`) no lanzaba error visible: **rompía el render** y React desmontaba el árbol → **pantalla en blanco completa**. Con `aplicarSesion` hay **un único punto** que garantiza existencia antes de leer `.tipo`.

---

## 4. `frontend/app.json` — Limpieza de build

### Cambios

```json
// ANTES
"assetBundlePatterns": ["**/*"],
"extra": { "eas": { "projectId": "tienda-jabones-frontend" } },
"userInterfaceStyle": "Light",
"backgroundColor": "#FAF7F5"
```

```json
// DESPUÉS (eliminaciones)
"userInterfaceStyle": "light",
"backgroundColor": "#FAF8F5"
```

| Eliminado | Motivo |
|-----------|--------|
| `assetBundlePatterns: ["**/*"]` | Empaquetaba **218 MB** de `src/assets` (0 imports verificados). Metro ya incluye solo lo importado. |
| `extra.eas.projectId` | String inventado → `eas build` fallaba con "invalid project id". |
| `"Light"` | Valor inválido del esquema Expo (debe ser `"light"`). |
| `#FAF7F5` | No coincidía con `colores.fondo.crema` (`#FAF8F5`). Un solo token de verdad. |

---

## 5. `frontend/.env` — Configuración local

```bash
# Creado (no versionado, .gitignore lo ignora)
EXPO_PUBLIC_API_URL=http://localhost:8000
```

- Expo inyecta `process.env.EXPO_PUBLIC_API_URL` en **build-time**.
- Si cambias el valor, **reinicia** `expo start`.
- La plantilla versionada es `.env.example.frontend` (en la raíz del repo).

---

## 6. Limpieza de `src/assets` (218 MB → < 1 MB)

### Verificación previa

```bash
grep -rn "assets/" src/ --include="*.tsx" --include="*.ts"
# Resultado: 0 coincidencias (ningún import)
```

### Comandos ejecutados

```bash
cd frontend
mkdir -p ~/Documentos/stefany_erp_media

mv src/assets/sliders \
   src/assets/esencia \
   src/assets/product \
   src/assets/Etiquetas \
   "src/assets/img de jabones sin fondo" \
   "src/assets/Qr's" \
   ~/Documentos/stefany_erp_media/

rm -f src/assets/react.svg src/assets/vite.svg
```

### Quedaron (referenciados por `app.json`)

```
src/assets/marca/logo.png    (474 KB)
src/assets/hero.png           (13 KB)
```

**Resultado:** `du -sh src/assets` → **< 1 MB**.

> **Nota:** Si algún día se necesitan esas imágenes en la app, **no se devuelven al bundle**. Se suben a R2 y se consumen por `url_publica` (como ya hace el catálogo).

---

## Verificación final

```bash
cd frontend
npm install                    # dependencias instaladas
du -sh src/assets              # < 1 MB (antes 218 MB) ✅
npx tsc --noEmit               # 0 errores ✅
npx expo start --web           # web arranca, BASE_URL correcta ✅
```

### Checklist de aceptación

- [x] `src/assets` < 1 MB
- [x] `tsc --noEmit` sin salida (0 errores)
- [x] Web abre en `http://localhost:8081` sin pantalla en blanco
- [x] Login con usuario real → entra al catálogo (sin `undefined`)
- [x] Consola del navegador: `BASE_URL` apunta a `http://localhost:8000/api`
- [x] Deteniendo Django + login → error visible (no cuelgue de 2 min)

---

## Próximos pasos (Bloque 2 — Catálogo real)

| Pendiente | Archivo objetivo | Qué necesita |
|-----------|------------------|--------------|
| Consumir `/produccion/productos-terminados/` | `Catalogo.tsx` | `precio_venta`, `stock_disponible`, `id_producto` |
| Renderizar `<Image source={{uri: url_publica}}>` | `Catalogo.tsx`, `DetalleImagen.tsx` | Hoy usa emoji 🧼 |
| Manejo de paginación (`data.results`) | `Catalogo.tsx` | Fix P-04 |
| Modelo `Producto` en `models/producto.ts` | **Nuevo** | Tipado compartido |

---

## ✔ ⚠ ❌

- ✔ **Correcto:** normalización en el borde (`servicio/`); instancia separada para refresh; guarda condicional de `refresh`; `aplicarSesion` centralizada; build web ligero (< 1 MB).
- ⚠ **Mejorable:** backend sigue con contratos distintos (P-01/P-02 se arreglan **en backend**, Sprint 0); `updateProfile` usa PUT porque backend no expone PATCH; `Alert.alert` sigue sin funcionar en web (Bloque 5).
- ❌ **Debe evitarse:** `data.usuario.tipo` sin guardia; `setItem("refresh_token", undefined)`; `assetBundlePatterns: ["**/*"]`; hardcodear IPs.

---

## 🧠 Lo que se aprende con este bloque

1. **La capa `servicio/` es la aduana**: traduce lo que el servidor *realmente* envía a lo que la app *necesita*. Sin aduana, cada pantalla improvisa y un cambio en el backend rompe el frontend sin mensaje claro.

2. **Un interceptor de refresh mal escrito no falla al principio**: falla 60 minutos después, cuando el access token caduca. Entonces parece un bug de "sesión" o "navegación", no del interceptor.

3. **El peso del bundle es decisión de arquitectura**: 218 MB de imágenes que nadie importa no son "recursos", son lastre. `assetBundlePatterns` es una trampa: por defecto Metro ya hace tree-shaking de imports; forzar `**/*` lo desactiva.

4. **Un único punto de mutación de estado evita pantallas en blanco**: `aplicarSesion` garantiza que `usuario` existe antes de leer `.tipo`. El patrón "normalizar en el borde + aplicar en el centro" elimina una clase entera de crashes por `undefined`.
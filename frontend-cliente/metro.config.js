// frontend-cliente/metro.config.js
// =====================================================================
// CONFIGURACIÓN METRO BUNDLER — Soporte de Fast Refresh en monorepo.
// Resuelve @stefany/shared directamente desde su código fuente (.ts/.tsx)
// para que Expo Web recargue al instante al editar packages/shared o src/.
// =====================================================================

const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const projectRoot = __dirname;
const sharedRoot = path.resolve(projectRoot, "..", "packages", "shared");

const config = getDefaultConfig(projectRoot);

// Mantiene la vigilancia sobre frontend-cliente y packages/shared (sin vigilar backend/.venv)
config.watchFolders = Array.from(
  new Set([...(config.watchFolders || []), sharedRoot])
);

const defaultResolveRequest = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  const resolver = defaultResolveRequest ?? context.resolveRequest;

  // En desarrollo/bundling con Metro, apunta @stefany/shared al código fuente real
  // en lugar de esperar a recompilar packages/shared/dist/index.js.
  if (moduleName === "@stefany/shared") {
    return resolver(context, path.join(sharedRoot, "index.ts"), platform);
  }

  // Traduce los alias "@/*" que usa packages/shared internamente (definidos en su tsconfig.json).
  if (
    moduleName.startsWith("@/") &&
    context.originModulePath &&
    context.originModulePath.startsWith(sharedRoot)
  ) {
    const rutaInterna = moduleName.slice(2);
    return resolver(context, path.join(sharedRoot, rutaInterna), platform);
  }

  return resolver(context, moduleName, platform);
};

module.exports = config;

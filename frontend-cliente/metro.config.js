// frontend-cliente/metro.config.js
// =====================================================================
// CONFIGURACIÓN METRO BUNDLER — Soporte de Fast Refresh en monorepo.
// Resuelve @stefany/shared al código compilado (dist/) y traduce los
// alias "@/*" que usa packages/shared en su código compilado.
// =====================================================================

const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const projectRoot = __dirname;
const sharedRoot = path.resolve(projectRoot, "..", "packages", "shared");
const sharedDistRoot = path.join(sharedRoot, "dist");

const config = getDefaultConfig(projectRoot);

// Mantiene la vigilancia sobre frontend-cliente y packages/shared (sin vigilar backend/.venv)
config.watchFolders = Array.from(
  new Set([...(config.watchFolders || []), sharedRoot])
);

const defaultResolveRequest = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  const resolver = defaultResolveRequest ?? context.resolveRequest;

  // En desarrollo/bundling con Metro, apunta @stefany/shared al código compilado dist/.
  // Esto evita problemas con el transformador de TypeScript en Metro web.
  if (moduleName === "@stefany/shared") {
    return resolver(context, path.join(sharedDistRoot, "index.js"), platform);
  }

  // Traduce los alias "@/*" que usa packages/shared internamente (definidos en su tsconfig.json).
  // Si el archivo de origen está en dist/, el alias debe resolver relativo a dist/.
  if (moduleName.startsWith("@/") && context.originModulePath) {
    const rutaInterna = moduleName.slice(2);
    const baseDir = context.originModulePath.includes(sharedDistRoot)
      ? sharedDistRoot
      : sharedRoot;
    return resolver(context, path.join(baseDir, rutaInterna), platform);
  }

  return resolver(context, moduleName, platform);
};

module.exports = config;
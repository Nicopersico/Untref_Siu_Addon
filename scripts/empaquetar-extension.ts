import fs from "fs";
import path from "path";
import esbuild from "esbuild";

const DIRECTORIO_RAIZ = path.resolve(__dirname, "..");
const DIRECTORIO_DIST = path.join(DIRECTORIO_RAIZ, "dist");
const DIRECTORIO_CHROME = path.join(DIRECTORIO_DIST, "chrome");
const DIRECTORIO_FIREFOX = path.join(DIRECTORIO_DIST, "firefox");
const DIRECTORIO_ICONOS_ORIGEN = path.join(DIRECTORIO_RAIZ, "icons");
const ARCHIVO_ENTRADA = path.join(DIRECTORIO_RAIZ, "app", "extension.ts");
const ARCHIVO_MANIFEST_ORIGEN = path.join(DIRECTORIO_RAIZ, "manifest.json");
const NOMBRE_BUNDLE = "content.js";
const NOMBRE_MANIFEST = "manifest.json";
const NOMBRE_CARPETA_ICONOS = "icons";
const TARGETS_NAVEGADOR: string[] = ["chrome110", "firefox109"];
const FORMATO_BUNDLE = "iife";
const CODIFICACION_UTF8 = "utf8";
const INDENTACION_JSON = 2;
const CONFIGURACION_GECKO = {
  id: "untref-siu-addon@untref.edu.ar",
  strict_min_version: "109.0",
};

function prepararDirectorioLimpio(directorio: string): void {
  if (fs.existsSync(directorio)) {
    fs.rmSync(directorio, { recursive: true, force: true });
  }
  fs.mkdirSync(directorio, { recursive: true });
}

function leerManifestBase(): Record<string, unknown> {
  const contenido = fs.readFileSync(ARCHIVO_MANIFEST_ORIGEN, CODIFICACION_UTF8);
  return JSON.parse(contenido) as Record<string, unknown>;
}

function escribirManifest(
  directorioDestino: string,
  manifest: Record<string, unknown>,
): void {
  const rutaDestino = path.join(directorioDestino, NOMBRE_MANIFEST);
  fs.writeFileSync(
    rutaDestino,
    `${JSON.stringify(manifest, null, INDENTACION_JSON)}\n`,
    CODIFICACION_UTF8,
  );
}

function construirManifestFirefox(
  manifestBase: Record<string, unknown>,
): Record<string, unknown> {
  return {
    ...manifestBase,
    browser_specific_settings: {
      gecko: CONFIGURACION_GECKO,
    },
  };
}

function copiarIconos(directorioDestino: string): void {
  if (!fs.existsSync(DIRECTORIO_ICONOS_ORIGEN)) {
    return;
  }

  const destinoIconos = path.join(directorioDestino, NOMBRE_CARPETA_ICONOS);
  fs.cpSync(DIRECTORIO_ICONOS_ORIGEN, destinoIconos, { recursive: true });
}

async function empaquetarExtension(): Promise<void> {
  prepararDirectorioLimpio(DIRECTORIO_DIST);
  fs.mkdirSync(DIRECTORIO_CHROME, { recursive: true });
  fs.mkdirSync(DIRECTORIO_FIREFOX, { recursive: true });

  const rutaBundleChrome = path.join(DIRECTORIO_CHROME, NOMBRE_BUNDLE);
  const rutaBundleFirefox = path.join(DIRECTORIO_FIREFOX, NOMBRE_BUNDLE);

  await esbuild.build({
    entryPoints: [ARCHIVO_ENTRADA],
    bundle: true,
    outfile: rutaBundleChrome,
    format: FORMATO_BUNDLE,
    target: TARGETS_NAVEGADOR,
    charset: CODIFICACION_UTF8,
  });

  fs.copyFileSync(rutaBundleChrome, rutaBundleFirefox);

  const manifestBase = leerManifestBase();
  escribirManifest(DIRECTORIO_CHROME, manifestBase);
  escribirManifest(DIRECTORIO_FIREFOX, construirManifestFirefox(manifestBase));
  copiarIconos(DIRECTORIO_CHROME);
  copiarIconos(DIRECTORIO_FIREFOX);
}

void empaquetarExtension();

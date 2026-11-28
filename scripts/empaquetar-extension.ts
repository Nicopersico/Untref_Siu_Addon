import fs from "fs";
import path from "path";
import esbuild from "esbuild";

const DIRECTORIO_RAIZ = path.resolve(__dirname, "..");
const DIRECTORIO_DIST = path.join(DIRECTORIO_RAIZ, "dist");
const ARCHIVO_ENTRADA = path.join(
  DIRECTORIO_RAIZ,
  "app",
  "controladores",
  "ControladorExtensionChrome.ts",
);
const ARCHIVO_SALIDA = path.join(DIRECTORIO_DIST, "content.js");
const ARCHIVO_MANIFEST_ORIGEN = path.join(DIRECTORIO_RAIZ, "manifest.json");
const ARCHIVO_MANIFEST_DESTINO = path.join(DIRECTORIO_DIST, "manifest.json");
const TARGET_NAVEGADOR = "chrome110";
const FORMATO_BUNDLE = "iife";

async function empaquetarExtension(): Promise<void> {
  if (!fs.existsSync(DIRECTORIO_DIST)) {
    fs.mkdirSync(DIRECTORIO_DIST, { recursive: true });
  }

  await esbuild.build({
    entryPoints: [ARCHIVO_ENTRADA],
    bundle: true,
    outfile: ARCHIVO_SALIDA,
    format: FORMATO_BUNDLE,
    target: [TARGET_NAVEGADOR],
    charset: "utf8",
  });

  fs.copyFileSync(ARCHIVO_MANIFEST_ORIGEN, ARCHIVO_MANIFEST_DESTINO);
}

void empaquetarExtension();

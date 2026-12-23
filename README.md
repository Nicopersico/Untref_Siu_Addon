# UNTREF SIU Guaraní Addon

Extensión para **Google Chrome** (y navegadores basados en Chromium como Edge/Brave) y **Mozilla Firefox** que mejora la visualización del plan de estudios en **SIU Guaraní UNTREF** (`/grado/plan_estudio`). **Funciona para cualquier carrera presencial de la UNTREF** (no depende de una carrera ni de nombres fijos de materias o agrupamientos):

- **Ordenamiento automático** de materias obligatorias y acordeones de optativas/electivas por año, cuatrimestre y nombre alfabético.
- **Métricas de avance del alumno** (`APROBADAS` y `REGULARIZADAS` con porcentajes), contabilizando `Examen`, `Promoción` y `Equivalencia` como aprobadas y respetando las reglas de cumplimiento de optativas.
- **Diagrama horizontal interactivo** por año y cuatrimestre con tarjetas coloreadas según estado (**Aprobada**, **Regularizada**, **En curso**, **Disponible** y **Pendiente**).
- **Consulta de correlativas** pasando el cursor sobre el botón **`i`** de cada materia (con caché local en el navegador para evitar recargas repetidas).

## Vista previa

![Demostración completa de UNTREF SIU Guaraní Addon](docs/imagenes/demo-extension.gif)

---

## 1. Cómo descargar la extensión

Podés descargar el proyecto directamente desde GitHub:

![Cómo descargar la extensión desde GitHub](docs/imagenes/descargar-github.jpg)

### Opción A — Descarga directa (ZIP)
1. Entrá al repositorio en GitHub: `https://github.com/Nicopersico/Untref_Siu_Addon`.
2. Hacé clic en el botón verde **`<> Code`** (paso **1** en la imagen).
3. Hacé clic en **`Download ZIP`** (paso **2** en la imagen) y descomprimí el archivo descargado en una carpeta de tu computadora.

> **Nota**: Si hay una versión ya empaquetada en la sección **Releases** (panel derecho de GitHub), podés descargar el `.zip` de la release y pasar directamente al paso de instalación de tu navegador sin necesidad de compilar.

### Opción B — Clonar con Git
```bash
git clone https://github.com/Nicopersico/Untref_Siu_Addon.git
cd Untref_Siu_Addon
```

### Generar los paquetes (`dist/chrome` y `dist/firefox`)
Si descargaste el código fuente (Opción A o B), necesitás tener instalado **Node.js** y **Yarn**, y ejecutar una sola vez en la carpeta del proyecto:

```bash
yarn install
yarn build
```

Esto genera automáticamente las dos carpetas listas para instalar:
- `dist/chrome/` → paquete para Google Chrome / Edge / Brave.
- `dist/firefox/` → paquete para Mozilla Firefox (versión 109 o superior).

---

## 2. Instalación en Google Chrome (también Edge y Brave)

![Cómo instalar la extensión en Google Chrome](docs/imagenes/instalar-chrome.jpg)

1. Abrí Google Chrome y escribí **`chrome://extensions`** en la barra de direcciones (paso **1**).
   - *(En Edge usá `edge://extensions`; en Brave usá `brave://extensions`).*
2. Activá el interruptor **`Modo de desarrollador`** en la esquina superior derecha (paso **2**).
3. Hacé clic en **`Cargar descomprimida`** arriba a la izquierda (paso **3**) y seleccioná la carpeta **`dist/chrome`** dentro del proyecto.
4. Verificá que aparezca la tarjeta **UNTREF SIU Guaraní Addon** activada.

> **Importante**: No borres ni muevas la carpeta `dist/chrome` después de cargarla, porque Chrome lee la extensión desde esa ubicación.

---

## 3. Instalación en Mozilla Firefox

![Cómo instalar la extensión en Mozilla Firefox](docs/imagenes/instalar-firefox.jpg)

1. Abrí Mozilla Firefox (versión 109 o superior) y escribí **`about:debugging#/runtime/this-firefox`** en la barra de direcciones (paso **1**).
   - Verificá que en el menú izquierdo esté seleccionado **`Este Firefox`**.
2. En la sección **Complementos temporales**, hacé clic en **`Cargar complemento temporal...`** (paso **2**) y seleccioná el archivo **`dist/firefox/manifest.json`**.
3. Confirmá que **UNTREF SIU Guaraní Addon** aparezca en la lista de complementos cargados (paso **3**).

> **Notas para usuarios de Firefox**:
> - Al cargarse como **complemento temporal**, Firefox la desactiva cuando cerrás el navegador; al volver a abrirlo solo tenés que repetir los pasos 1 y 2.
> - En Manifest V3, Firefox puede pedirte aprobar el permiso para el sitio `autogestion.untref.edu.ar`: si la extensión no se activa sola, hacé clic en el ícono de **Extensiones** (pieza de rompecabezas en la barra superior) y habilitá **Permitir siempre en autogestion.untref.edu.ar**.

---

## 4. Cómo usarla

1. Iniciá sesión en SIU Guaraní UNTREF e ingresá a **Reportes → Plan de estudios** (`https://autogestion.untref.edu.ar/grado/plan_estudio`).
2. Las tablas se ordenarán automáticamente y verás el **panel de métricas** justo debajo del encabezado de tu carrera.
3. Hacé clic en **`Ver diagrama de materias`** para ver el mapa horizontal de la carrera y consultar correlativas pasando el cursor sobre el ícono **`i`** de cada materia.

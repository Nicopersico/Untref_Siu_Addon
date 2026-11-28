import { AdaptadorPlanDeEstudioSiu } from "../adaptadores/AdaptadorPlanDeEstudioSiu";
import { Materia } from "../dominio/Materia";
import { PlanDeEstudio } from "../dominio/PlanDeEstudio";
import { Programa } from "../programa";

interface ParFilaMateria {
  nombre: string;
  filaMateria: HTMLElement;
  filaCorrelatividad: HTMLElement | null;
}

export class ControladorExtensionChrome {
  private static readonly SELECTOR_CONTENEDOR_PLAN = "#info_plan";
  private static readonly SELECTOR_TABLA_ENCABEZADO =
    'table.encabezado, table[summary="Encabezado"]';
  private static readonly SELECTOR_TABLA_PRINCIPAL =
    '#info_plan > table[summary="Materias"] > tbody, table[summary="Materias"] > tbody';
  private static readonly SELECTOR_ACORDEON = ".accordion[data-elemento]";
  private static readonly SELECTOR_TITULO_ACORDEON = ".accordion-toggle";
  private static readonly SELECTOR_TABLA_ACORDEON =
    ".js-optativas table > tbody";
  private static readonly SELECTOR_FILA_MATERIA = "tr.materia";
  private static readonly CLASE_CORRELATIVIDADES = "correlatividades";
  private static readonly ATRIBUTO_ORDENADO = "data-untref-addon-ordenado";
  private static readonly VALOR_ORDENADO = "true";
  private static readonly ATRIBUTO_DISPLAY_ORIGINAL =
    "data-untref-display-original";
  private static readonly ID_PANEL_METRICAS = "untref-addon-metricas-alumno";
  private static readonly ID_BOTON_DIAGRAMA = "untref-addon-boton-diagrama";
  private static readonly ID_CONTENEDOR_DIAGRAMA =
    "untref-addon-diagrama-materias";
  private static readonly ID_PANTALLA_CARGA = "untref-addon-pantalla-carga";
  private static readonly ID_TEXTO_PANTALLA_CARGA =
    "untref-addon-texto-pantalla-carga";
  private static readonly TEXTO_BOTON_VER_DIAGRAMA =
    "Ver diagrama de materias";
  private static readonly TEXTO_BOTON_VOLVER_TABLA =
    "Volver al listado de materias";
  private static readonly PATRON_URL_OPTATIVAS =
    /"url_optativas"\s*:\s*"([^"]+)"/;
  private static readonly PATRON_URL_CORRELATIVAS =
    /"url_correlativas"\s*:\s*"([^"]+)"/;
  private static readonly DEMORA_MINIMA_ENTRE_PETICIONES_MS = 350;
  private static readonly CLAVE_STORAGE_CORRELATIVAS =
    "untref_addon_correlativas_v1";
  private static readonly PORCENTAJE_INICIAL = 0;
  private static readonly PORCENTAJE_COMPLETO = 100;
  private static readonly INTERVALO_ESPERA_PRECARGA_MS = 50;
  private static readonly MAX_INTENTOS_ESPERA_PRECARGA = 40;
  private static readonly ATRIBUTO_CARGADO = "data-cargado";
  private static readonly VALOR_NO_CARGADO = "false";
  private static readonly VALOR_CARGADO = "true";
  private static readonly RUTA_OPTATIVAS_POR_DEFECTO =
    "/grado/plan_estudio/optativas";
  private static readonly RUTA_CORRELATIVAS_POR_DEFECTO =
    "/grado/plan_estudio/correlativas";
  private static readonly CLASE_BOTON_INFO_CORRELATIVAS =
    "untref-addon-btn-correlativas";
  private static readonly CLASE_POPOVER_CORRELATIVAS =
    "untref-addon-popover-correlativas";
  private static readonly ATRIBUTO_NOMBRE_MATERIA = "data-nombre-materia";
  private static readonly TEXTO_SIN_CORRELATIVAS = "Sin correlativas";
  private static readonly TEXTO_CARGANDO_CORRELATIVAS = "Cargando...";
  private static readonly PATRON_BARRAS_ESCAPADAS = /\\\//g;
  private static readonly BARRA_SIMPLE = "/";
  private static readonly PATRON_ESPACIOS_MULTIPLES = /\s+/g;
  private static readonly ESPACIO_SIMPLE = " ";
  private static readonly INDICE_CELDA_NOMBRE = 0;
  private static readonly INDICE_PRIMER_GRUPO = 1;
  private static readonly INDICE_SEGUNDO_GRUPO = 2;
  private static readonly LARGO_MAXIMO_LINEA_TARJETA = 14;
  private static readonly LARGO_PALABRA_CONECTOR = 2;
  private static readonly ROMANOS_SUFIJO: ReadonlyArray<string> = [
    "I",
    "II",
    "III",
    "IV",
    "V",
  ];
  private static readonly ORIGEN_EN_CURSO = "EnCurso";
  private static readonly PATRON_NOMBRE_Y_CODIGO = /^(.*?)\s*(\([^()]+\))$/;

  private ejecutando = false;
  private mostrandoDiagrama = false;
  private datosDiagramaPrecargados = false;
  private programaActual: Programa | null = null;
  private planActual: PlanDeEstudio | null = null;
  private marcaUltimaPeticionRed = 0;
  private colaPeticionesRed: Promise<void> = Promise.resolve();
  private readonly cacheOptativas: Map<string, string> = new Map();
  private readonly cacheCorrelativasRaw: Map<string, string> = new Map();
  private readonly cacheCorrelativasPorMateria: Map<
    string,
    ReadonlyArray<Materia>
  > = new Map();

  public iniciar(): void {
    this.cargarCorrelativasDesdeAlmacenamientoLocal();
    void this.procesarPaginaActual();
    this.observarCambiosDelDom();
  }

  private cargarCorrelativasDesdeAlmacenamientoLocal(): void {
    try {
      const guardado = window.localStorage.getItem(
        ControladorExtensionChrome.CLAVE_STORAGE_CORRELATIVAS,
      );
      if (!guardado) {
        return;
      }

      const entradas = JSON.parse(guardado) as Record<string, string>;
      for (const [idElemento, html] of Object.entries(entradas)) {
        if (typeof html === "string" && html.trim().length > 0) {
          this.cacheCorrelativasRaw.set(idElemento, html);
        }
      }
    } catch {
      // Ignorar si localStorage no esta disponible
    }
  }

  private guardarCorrelativasEnAlmacenamientoLocal(): void {
    try {
      const objeto: Record<string, string> = {};
      for (const [idElemento, html] of this.cacheCorrelativasRaw.entries()) {
        objeto[idElemento] = html;
      }
      window.localStorage.setItem(
        ControladorExtensionChrome.CLAVE_STORAGE_CORRELATIVAS,
        JSON.stringify(objeto),
      );
    } catch {
      // Ignorar si localStorage no esta disponible
    }
  }

  private observarCambiosDelDom(): void {
    const observador = new MutationObserver(() => {
      void this.procesarPaginaActual();
    });

    if (document.body) {
      observador.observe(document.body, {
        childList: true,
        subtree: true,
      });
    }
  }

  private async procesarPaginaActual(): Promise<void> {
    if (this.ejecutando) {
      return;
    }

    const contenedor = this.obtenerContenedorPlan();
    if (!contenedor) {
      return;
    }

    this.ejecutando = true;
    try {
      await this.actualizarOrdenYMetricas(contenedor);
    } finally {
      this.ejecutando = false;
    }
  }

  private obtenerContenedorPlan(): HTMLElement | null {
    return (
      document.querySelector<HTMLElement>(
        ControladorExtensionChrome.SELECTOR_CONTENEDOR_PLAN,
      ) ?? document.body
    );
  }

  private async actualizarOrdenYMetricas(
    contenedor: HTMLElement,
  ): Promise<void> {
    const cuerpoTablaPrincipal = contenedor.querySelector<HTMLElement>(
      ControladorExtensionChrome.SELECTOR_TABLA_PRINCIPAL,
    );
    if (!cuerpoTablaPrincipal) {
      return;
    }

    const necesitaOrdenarPrincipal =
      !this.estaMarcadoComoOrdenado(cuerpoTablaPrincipal);
    const acordeonesPendientes =
      this.obtenerAcordeonesConTablasSinOrdenar(contenedor);
    const existePanelMetricas =
      document.getElementById(
        ControladorExtensionChrome.ID_PANEL_METRICAS,
      ) !== null;

    if (
      !necesitaOrdenarPrincipal &&
      acordeonesPendientes.length === 0 &&
      existePanelMetricas
    ) {
      return;
    }

    const planOrdenado = await this.ejecutarProgramaSobreDom(contenedor, false);

    if (necesitaOrdenarPrincipal) {
      this.reordenarCuerpoDeTabla(
        cuerpoTablaPrincipal,
        planOrdenado.obtenerMaterias(),
      );
    }

    this.reordenarAcordeonesCargados(
      contenedor,
      planOrdenado.obtenerAgrupamientos(),
    );

    this.renderizarPanelMetricasYDiagrama(contenedor, planOrdenado);
  }

  private hayAcordeonesSinCargarEnDom(contenedor: HTMLElement): boolean {
    const acordeones = Array.from(
      contenedor.querySelectorAll<HTMLElement>(
        ControladorExtensionChrome.SELECTOR_ACORDEON,
      ),
    );

    return acordeones.some((acordeon) => {
      const idElemento = acordeon.getAttribute("data-elemento") ?? "";
      const tieneTabla =
        acordeon.querySelector(
          `.js-optativas ${ControladorExtensionChrome.SELECTOR_FILA_MATERIA}`,
        ) !== null;

      return !tieneTabla && !this.cacheOptativas.has(idElemento);
    });
  }

  private mostrarPantallaDeCarga(porcentaje: number): void {
    const porcentajeEntero = Math.min(
      ControladorExtensionChrome.PORCENTAJE_COMPLETO,
      Math.max(
        ControladorExtensionChrome.PORCENTAJE_INICIAL,
        Math.round(porcentaje),
      ),
    );
    const mensaje = `Cargando... ${porcentajeEntero}%`;

    let pantalla = document.getElementById(
      ControladorExtensionChrome.ID_PANTALLA_CARGA,
    );
    if (!pantalla) {
      pantalla = document.createElement("div");
      pantalla.id = ControladorExtensionChrome.ID_PANTALLA_CARGA;
      pantalla.style.cssText =
        "position: fixed; inset: 0; background-color: rgba(255, 255, 255, 0.82); z-index: 999999; display: flex; flex-direction: column; align-items: center; justify-content: center; font-family: Arial, sans-serif;";
      pantalla.innerHTML = `
        <div style="background-color: #ffffff; border: 1px solid #cccccc; border-radius: 8px; padding: 18px 28px; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15); text-align: center;">
          <div style="font-size: 16px; font-weight: bold; color: #1a4d80;" id="${ControladorExtensionChrome.ID_TEXTO_PANTALLA_CARGA}">${mensaje}</div>
        </div>
      `;
      document.body.appendChild(pantalla);
    } else {
      const texto = document.getElementById(
        ControladorExtensionChrome.ID_TEXTO_PANTALLA_CARGA,
      );
      if (texto) {
        texto.textContent = mensaje;
      }
      pantalla.style.display = "flex";
    }
  }

  private ocultarPantallaDeCarga(): void {
    const pantalla = document.getElementById(
      ControladorExtensionChrome.ID_PANTALLA_CARGA,
    );
    if (pantalla) {
      pantalla.style.display = "none";
    }
  }

  private async ejecutarPeticionPausada<T>(
    tarea: () => Promise<T>,
  ): Promise<T> {
    const ejecucionActual = this.colaPeticionesRed.then(async () => {
      const ahora = Date.now();
      const transcurrido = ahora - this.marcaUltimaPeticionRed;
      const esperaNecesaria = Math.max(
        0,
        ControladorExtensionChrome.DEMORA_MINIMA_ENTRE_PETICIONES_MS -
          transcurrido,
      );

      if (this.marcaUltimaPeticionRed > 0 && esperaNecesaria > 0) {
        await new Promise((resolver) => setTimeout(resolver, esperaNecesaria));
      }

      this.marcaUltimaPeticionRed = Date.now();
    });

    this.colaPeticionesRed = ejecucionActual.catch(() => undefined);
    await ejecucionActual;

    return tarea();
  }

  private async ejecutarProgramaSobreDom(
    contenedor: HTMLElement,
    permitirPrecargaPorRed: boolean,
  ): Promise<PlanDeEstudio> {
    const adaptador = new AdaptadorPlanDeEstudioSiu({
      obtenerHtmlOptativasPorElemento: async (idElemento: string) =>
        this.obtenerHtmlOptativas(
          contenedor,
          idElemento,
          permitirPrecargaPorRed,
        ),
      obtenerHtmlCorrelativasPorElemento: async (
        idElemento: string,
        idElementoPadre?: string,
      ) => this.obtenerHtmlCorrelativas(contenedor, idElemento, idElementoPadre),
    });
    const programa = new Programa(adaptador);
    const plan = await programa.consultarPlanDeEstudio(contenedor.innerHTML);
    this.programaActual = programa;
    this.planActual = plan;

    return plan;
  }

  private async obtenerHtmlCorrelativas(
    contenedor: HTMLElement,
    idElemento: string,
    idElementoPadre: string = "",
  ): Promise<string> {
    const enlaceCorrelativas = contenedor.querySelector<HTMLElement>(
      `a.ver_correlatividades[data-elemento="${idElemento}"]`,
    );
    const filaMateria = enlaceCorrelativas?.closest("tr.materia");
    const filaCorrelatividades =
      filaMateria?.nextElementSibling as HTMLElement | null;

    if (
      filaCorrelatividades &&
      filaCorrelatividades.classList.contains(
        ControladorExtensionChrome.CLASE_CORRELATIVIDADES,
      ) &&
      filaCorrelatividades.querySelector("td")
    ) {
      return filaCorrelatividades.innerHTML;
    }

    const enCache = this.cacheCorrelativasRaw.get(idElemento);
    if (enCache !== undefined) {
      return enCache;
    }

    const elementoPadre =
      enlaceCorrelativas?.getAttribute("data-elemento-padre") ??
      idElementoPadre;
    const htmlRemoto = await this.consultarCorrelativasPorRed(
      idElemento,
      elementoPadre,
    );
    if (htmlRemoto.trim().length > 0) {
      this.cacheCorrelativasRaw.set(idElemento, htmlRemoto);
      this.guardarCorrelativasEnAlmacenamientoLocal();
    }
    return htmlRemoto;
  }

  private async consultarCorrelativasPorRed(
    idElemento: string,
    idElementoPadre: string = "",
  ): Promise<string> {
    if (window.location.protocol === "file:") {
      return "";
    }

    const urlCorrelativas =
      this.extraerUrlCorrelativasDeScripts() ||
      `${window.location.origin}${ControladorExtensionChrome.RUTA_CORRELATIVAS_POR_DEFECTO}`;

    return this.ejecutarPeticionPausada(async () => {
      try {
        const cuerpo = new URLSearchParams({
          elemento: idElemento,
          elemento_padre: idElementoPadre,
        });
        const respuesta = await fetch(urlCorrelativas, {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
            "X-Requested-With": "XMLHttpRequest",
            Accept: "application/json, text/javascript, */*; q=0.01",
          },
          body: cuerpo.toString(),
          credentials: "same-origin",
        });
        if (!respuesta.ok) {
          return "";
        }
        return await respuesta.text();
      } catch {
        return "";
      }
    });
  }

  private extraerUrlCorrelativasDeScripts(): string {
    const htmlCompleto = document.documentElement.innerHTML;
    const coincidencia =
      ControladorExtensionChrome.PATRON_URL_CORRELATIVAS.exec(htmlCompleto);
    if (!coincidencia) {
      return "";
    }

    return coincidencia[
      ControladorExtensionChrome.INDICE_PRIMER_GRUPO
    ].replace(
      ControladorExtensionChrome.PATRON_BARRAS_ESCAPADAS,
      ControladorExtensionChrome.BARRA_SIMPLE,
    );
  }

  private async obtenerHtmlOptativas(
    contenedor: HTMLElement,
    idElemento: string,
    permitirPrecargaPorRed: boolean,
  ): Promise<string> {
    const acordeon = contenedor.querySelector<HTMLElement>(
      `.accordion[data-elemento="${idElemento}"]`,
    );
    const contenedorOptativas =
      acordeon?.querySelector<HTMLElement>(".js-optativas");

    if (
      contenedorOptativas &&
      contenedorOptativas.querySelector(
        ControladorExtensionChrome.SELECTOR_FILA_MATERIA,
      )
    ) {
      return contenedorOptativas.innerHTML;
    }

    const enCache = this.cacheOptativas.get(idElemento);
    if (enCache !== undefined) {
      return enCache;
    }

    if (!permitirPrecargaPorRed) {
      return "";
    }

    const htmlRemoto = await this.consultarOptativasPorRed(idElemento);
    if (htmlRemoto.trim().length > 0) {
      const htmlTablaExtraida = this.extraerHtmlDeRespuestaSiu(htmlRemoto);
      if (
        acordeon &&
        contenedorOptativas &&
        htmlTablaExtraida.trim().length > 0
      ) {
        this.inyectarOptativasEnAcordeon(
          acordeon,
          contenedorOptativas,
          htmlTablaExtraida,
        );
      }
      this.cacheOptativas.set(idElemento, htmlRemoto);
      return htmlRemoto;
    }

    if (acordeon && contenedorOptativas) {
      const htmlDesplegado = await this.precargarAcordeonDesdeDom(
        acordeon,
        contenedorOptativas,
      );
      if (htmlDesplegado.trim().length > 0) {
        this.cacheOptativas.set(idElemento, htmlDesplegado);
        return htmlDesplegado;
      }
    }

    this.cacheOptativas.set(idElemento, "");
    return "";
  }

  private extraerHtmlDeRespuestaSiu(respuestaCruda: string): string {
    const texto = respuestaCruda.trim();
    if (texto.startsWith("{") && texto.endsWith("}")) {
      try {
        const paquete = JSON.parse(texto) as {
          cont?: string;
          content?: string;
        };
        return paquete.cont ?? paquete.content ?? "";
      } catch {
        return respuestaCruda;
      }
    }

    return respuestaCruda;
  }

  private inyectarOptativasEnAcordeon(
    acordeon: HTMLElement,
    contenedorOptativas: HTMLElement,
    htmlTabla: string,
  ): void {
    contenedorOptativas.innerHTML = htmlTabla;
    acordeon.setAttribute(
      ControladorExtensionChrome.ATRIBUTO_CARGADO,
      ControladorExtensionChrome.VALOR_CARGADO,
    );
    const enlaceToggle = acordeon.querySelector<HTMLElement>(
      ControladorExtensionChrome.SELECTOR_TITULO_ACORDEON,
    );
    enlaceToggle?.setAttribute("data-toggle", "collapse");
  }

  private async precargarAcordeonDesdeDom(
    acordeon: HTMLElement,
    contenedorOptativas: HTMLElement,
  ): Promise<string> {
    const enlaceToggle = acordeon.querySelector<HTMLElement>(
      ControladorExtensionChrome.SELECTOR_TITULO_ACORDEON,
    );
    const noFueCargado =
      acordeon.getAttribute(ControladorExtensionChrome.ATRIBUTO_CARGADO) ===
      ControladorExtensionChrome.VALOR_NO_CARGADO;

    if (!enlaceToggle || !noFueCargado) {
      return contenedorOptativas.innerHTML;
    }

    acordeon.click();
    enlaceToggle.click();

    for (
      let intento = 0;
      intento < ControladorExtensionChrome.MAX_INTENTOS_ESPERA_PRECARGA;
      intento++
    ) {
      if (
        contenedorOptativas.querySelector(
          ControladorExtensionChrome.SELECTOR_FILA_MATERIA,
        )
      ) {
        break;
      }
      await new Promise((resolver) =>
        setTimeout(
          resolver,
          ControladorExtensionChrome.INTERVALO_ESPERA_PRECARGA_MS,
        ),
      );
    }

    const cuerpoColapsable =
      acordeon.querySelector<HTMLElement>(".accordion-body");
    if (cuerpoColapsable?.classList.contains("in")) {
      enlaceToggle.click();
    }

    return contenedorOptativas.innerHTML;
  }

  private async consultarOptativasPorRed(idElemento: string): Promise<string> {
    if (window.location.protocol === "file:") {
      return "";
    }

    const urlOptativas =
      this.extraerUrlOptativasDeScripts() ||
      `${window.location.origin}${ControladorExtensionChrome.RUTA_OPTATIVAS_POR_DEFECTO}`;

    return this.ejecutarPeticionPausada(async () => {
      try {
        const cuerpo = new URLSearchParams({ elemento: idElemento });
        const respuesta = await fetch(urlOptativas, {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
            "X-Requested-With": "XMLHttpRequest",
            Accept: "application/json, text/javascript, */*; q=0.01",
          },
          body: cuerpo.toString(),
          credentials: "same-origin",
        });
        if (!respuesta.ok) {
          return "";
        }
        return await respuesta.text();
      } catch {
        return "";
      }
    });
  }

  private extraerUrlOptativasDeScripts(): string {
    const htmlCompleto = document.documentElement.innerHTML;
    const coincidencia =
      ControladorExtensionChrome.PATRON_URL_OPTATIVAS.exec(htmlCompleto);
    if (!coincidencia) {
      return "";
    }

    return coincidencia[
      ControladorExtensionChrome.INDICE_PRIMER_GRUPO
    ].replace(
      ControladorExtensionChrome.PATRON_BARRAS_ESCAPADAS,
      ControladorExtensionChrome.BARRA_SIMPLE,
    );
  }

  private renderizarPanelMetricasYDiagrama(
    contenedor: HTMLElement,
    plan: PlanDeEstudio,
  ): void {
    const tablaEncabezado = contenedor.querySelector<HTMLElement>(
      ControladorExtensionChrome.SELECTOR_TABLA_ENCABEZADO,
    );
    if (!tablaEncabezado || !tablaEncabezado.parentElement) {
      return;
    }

    let panel = document.getElementById(
      ControladorExtensionChrome.ID_PANEL_METRICAS,
    );
    if (!panel) {
      panel = document.createElement("div");
      panel.id = ControladorExtensionChrome.ID_PANEL_METRICAS;
      tablaEncabezado.insertAdjacentElement("afterend", panel);
    }

    panel.innerHTML = this.construirHtmlPanelMetricas(plan);

    let contenedorDiagrama = document.getElementById(
      ControladorExtensionChrome.ID_CONTENEDOR_DIAGRAMA,
    );
    if (!contenedorDiagrama) {
      contenedorDiagrama = document.createElement("div");
      contenedorDiagrama.id = ControladorExtensionChrome.ID_CONTENEDOR_DIAGRAMA;
      contenedorDiagrama.style.display = this.mostrandoDiagrama
        ? "block"
        : "none";
      panel.insertAdjacentElement("afterend", contenedorDiagrama);
    }

    contenedorDiagrama.innerHTML = this.construirHtmlDiagramaMaterias(plan);
    this.vincularEventoBotonDiagrama(contenedor);
    this.vincularEventosBotonesCorrelativas(contenedorDiagrama);
  }

  private vincularEventosBotonesCorrelativas(
    contenedorDiagrama: HTMLElement,
  ): void {
    const botonesInfo = Array.from(
      contenedorDiagrama.querySelectorAll<HTMLElement>(
        `.${ControladorExtensionChrome.CLASE_BOTON_INFO_CORRELATIVAS}`,
      ),
    );

    for (const boton of botonesInfo) {
      const popover = boton.parentElement?.querySelector<HTMLElement>(
        `.${ControladorExtensionChrome.CLASE_POPOVER_CORRELATIVAS}`,
      );
      const nombreMateria =
        boton.getAttribute(
          ControladorExtensionChrome.ATRIBUTO_NOMBRE_MATERIA,
        ) ?? "";
      if (!popover || nombreMateria.length === 0) {
        continue;
      }

      boton.addEventListener("mouseenter", () => {
        popover.style.display = "block";
      });

      boton.parentElement?.addEventListener("mouseleave", () => {
        popover.style.display = "none";
      });
    }
  }

  private construirHtmlContenidoPopoverCorrelativas(
    materia: Materia,
  ): string {
    const correlativas =
      this.cacheCorrelativasPorMateria.get(materia.obtenerNombre()) ??
      materia.obtenerCorrelativas();

    if (correlativas.length === 0) {
      return `<div style="color: #666; font-weight: normal;">${ControladorExtensionChrome.TEXTO_SIN_CORRELATIVAS}</div>`;
    }

    const itemsHtml = correlativas
      .map((correlativa) => {
        const estiloTachado = correlativa.estaAprobada()
          ? "text-decoration: line-through; color: #2e7d32;"
          : "color: #333;";
        return `<div style="padding: 2px 0; white-space: nowrap; ${estiloTachado}">• ${correlativa.obtenerNombre()}</div>`;
      })
      .join("");

    return `
      <div style="font-weight: bold; border-bottom: 1px solid #eee; padding-bottom: 3px; margin-bottom: 4px; color: #222;">Correlativas</div>
      ${itemsHtml}
    `;
  }

  private vincularEventoBotonDiagrama(contenedor: HTMLElement): void {
    const boton = document.getElementById(
      ControladorExtensionChrome.ID_BOTON_DIAGRAMA,
    );
    if (!boton) {
      return;
    }

    boton.addEventListener("click", () => {
      void this.alternarModoDiagrama(contenedor);
    });
  }

  private async alternarModoDiagrama(contenedor: HTMLElement): Promise<void> {
    if (!this.mostrandoDiagrama && !this.datosDiagramaPrecargados) {
      this.ejecutando = true;
      this.mostrarPantallaDeCarga(ControladorExtensionChrome.PORCENTAJE_INICIAL);
      try {
        const planActualizado = await this.ejecutarProgramaSobreDom(
          contenedor,
          true,
        );
        this.reordenarAcordeonesCargados(
          contenedor,
          planActualizado.obtenerAgrupamientos(),
        );
        await this.precargarTodasLasCorrelativasDelPlan(planActualizado);
        this.datosDiagramaPrecargados = true;
        this.mostrandoDiagrama = true;
        this.renderizarPanelMetricasYDiagrama(contenedor, planActualizado);
        this.aplicarVisibilidadModoDiagrama(contenedor);
        return;
      } finally {
        this.ocultarPantallaDeCarga();
        this.ejecutando = false;
      }
    }

    this.mostrandoDiagrama = !this.mostrandoDiagrama;
    this.aplicarVisibilidadModoDiagrama(contenedor);
  }

  private async precargarTodasLasCorrelativasDelPlan(
    plan: PlanDeEstudio,
  ): Promise<void> {
    if (!this.programaActual) {
      return;
    }

    const materiasDeAgrupamientos = plan
      .obtenerAgrupamientos()
      .flatMap((grupo) => grupo.obtenerMaterias());
    const todasLasMaterias = [
      ...plan.obtenerMaterias(),
      ...materiasDeAgrupamientos,
    ];
    const materiasConCorrelativas = todasLasMaterias.filter(
      (materia) => materia.obtenerIdElemento().length > 0,
    );
    const total = materiasConCorrelativas.length;

    for (let indice = 0; indice < total; indice++) {
      const materia = materiasConCorrelativas[indice];
      const porcentaje =
        ((indice + 1) / total) * ControladorExtensionChrome.PORCENTAJE_COMPLETO;
      this.mostrarPantallaDeCarga(porcentaje);
      const correlativas =
        await this.programaActual.consultarCorrelativasDeMateria(
          plan,
          materia.obtenerNombre(),
        );
      this.cacheCorrelativasPorMateria.set(
        materia.obtenerNombre(),
        correlativas,
      );
    }
  }

  private aplicarVisibilidadModoDiagrama(contenedor: HTMLElement): void {
    const boton = document.getElementById(
      ControladorExtensionChrome.ID_BOTON_DIAGRAMA,
    );
    if (boton) {
      boton.textContent = this.mostrandoDiagrama
        ? ControladorExtensionChrome.TEXTO_BOTON_VOLVER_TABLA
        : ControladorExtensionChrome.TEXTO_BOTON_VER_DIAGRAMA;
    }

    const contenedorDiagrama = document.getElementById(
      ControladorExtensionChrome.ID_CONTENEDOR_DIAGRAMA,
    );
    if (contenedorDiagrama) {
      contenedorDiagrama.style.display = this.mostrandoDiagrama
        ? "block"
        : "none";
    }

    const hijos = Array.from(contenedor.children) as HTMLElement[];
    for (const hijo of hijos) {
      if (
        hijo.id === ControladorExtensionChrome.ID_PANEL_METRICAS ||
        hijo.id === ControladorExtensionChrome.ID_CONTENEDOR_DIAGRAMA
      ) {
        continue;
      }

      if (this.mostrandoDiagrama) {
        if (
          !hijo.hasAttribute(
            ControladorExtensionChrome.ATRIBUTO_DISPLAY_ORIGINAL,
          )
        ) {
          hijo.setAttribute(
            ControladorExtensionChrome.ATRIBUTO_DISPLAY_ORIGINAL,
            hijo.style.display || "",
          );
        }
        hijo.style.display = "none";
      } else {
        const displayOriginal =
          hijo.getAttribute(
            ControladorExtensionChrome.ATRIBUTO_DISPLAY_ORIGINAL,
          ) ?? "";
        hijo.style.display = displayOriginal;
      }
    }
  }

  private construirHtmlPanelMetricas(plan: PlanDeEstudio): string {
    const resumenAprobadas = plan.obtenerResumenAprobadas();
    const resumenRegularizadas = plan.obtenerResumenRegularizadas();
    const htmlListadoAprobadas = this.construirHtmlListaMaterias(
      plan.obtenerMateriasAprobadas(),
    );
    const htmlListadoRegularizadas = this.construirHtmlListaMaterias(
      plan.obtenerMateriasRegularizadas(),
    );
    const textoBoton = this.mostrandoDiagrama
      ? ControladorExtensionChrome.TEXTO_BOTON_VOLVER_TABLA
      : ControladorExtensionChrome.TEXTO_BOTON_VER_DIAGRAMA;

    return `
      <div class="well well-small" style="margin-bottom: 15px;">
        <div style="display: flex; gap: 16px; flex-wrap: wrap; align-items: center; justify-content: space-between; margin-bottom: 8px;">
          <div style="display: flex; gap: 16px; flex-wrap: wrap; align-items: center;">
            <span class="label label-success" style="font-size: 13px; padding: 6px 10px;">${resumenAprobadas}</span>
            <span class="label label-info" style="font-size: 13px; padding: 6px 10px;">${resumenRegularizadas}</span>
          </div>
          <button id="${ControladorExtensionChrome.ID_BOTON_DIAGRAMA}" type="button" class="btn btn-primary btn-small" style="font-weight: bold;">
            ${textoBoton}
          </button>
        </div>
        <details style="margin-top: 8px;">
          <summary style="cursor: pointer; font-weight: bold;">Ver listado detallado de materias aprobadas y regularizadas</summary>
          <div style="display: flex; gap: 24px; flex-wrap: wrap; margin-top: 8px;">
            <div style="flex: 1; min-width: 240px;">
              <strong>Aprobadas (Examen / Promoción)</strong>
              ${htmlListadoAprobadas}
            </div>
            <div style="flex: 1; min-width: 240px;">
              <strong>Regularizadas (Regularidad)</strong>
              ${htmlListadoRegularizadas}
            </div>
          </div>
        </details>
      </div>
    `;
  }

  private construirHtmlDiagramaMaterias(plan: PlanDeEstudio): string {
    const anios = plan.obtenerAniosDelDiagrama();
    const agrupamientosIndependientes = plan.obtenerAgrupamientos();

    const htmlAnios =
      anios.length > 0
        ? anios
            .map((anio) => this.construirHtmlColumnaAnio(anio))
            .join("")
        : `<div class="alert alert-info" style="margin: 0;">El plan de estudios no contiene materias para mostrar en el diagrama.</div>`;

    const htmlGruposIndependientes =
      agrupamientosIndependientes.length > 0
        ? `
          <div style="display: flex; gap: 10px; flex-wrap: wrap; margin-top: 16px;">
            ${agrupamientosIndependientes
              .map((grupo) => this.construirHtmlGrupoIndependiente(grupo))
              .join("")}
          </div>
        `
        : "";

    return `
      <div style="margin-bottom: 20px;">
        <div style="display: flex; align-items: center; gap: 16px; flex-wrap: wrap; margin: 0 0 10px 0;">
          <h4 style="margin: 0;">Diagrama de materias</h4>
          ${this.construirHtmlLeyendaColores()}
        </div>
        <div style="display: flex; gap: 10px; overflow-x: auto; padding-bottom: 10px; align-items: stretch;">
          ${htmlAnios}
        </div>
        ${htmlGruposIndependientes}
      </div>
    `;
  }

  private construirHtmlLeyendaColores(): string {
    return `
      <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap; font-size: 12px;">
        <span style="border: 1px solid #81c784; border-radius: 4px; background-color: #e8f5e9; color: #1b5e20; padding: 2px 8px; font-weight: 600;">Aprobada</span>
        <span style="border: 1px solid #64b5f6; border-radius: 4px; background-color: #e3f2fd; color: #0d47a1; padding: 2px 8px; font-weight: 600;">Regularizada</span>
        <span style="border: 1px solid #ffd54f; border-radius: 4px; background-color: #fff9c4; color: #7f6000; padding: 2px 8px; font-weight: 600;">En curso</span>
        <span style="border: 1px solid #9575cd; border-radius: 4px; background-color: #B39DDB; color: #311b92; padding: 2px 8px; font-weight: 600;">Disponible</span>
        <span style="border: 1px solid #d0d7de; border-radius: 4px; background-color: #fafafa; color: #333333; padding: 2px 8px;">Pendiente</span>
      </div>
    `;
  }

  private construirHtmlColumnaAnio(anio: PlanDeEstudio): string {
    const cuatrimestres = anio.obtenerAgrupamientos();
    const htmlCuatrimestres = cuatrimestres
      .map((cuatrimestre) =>
        this.construirHtmlColumnaCuatrimestre(cuatrimestre),
      )
      .join("");

    return `
      <div style="display: flex; flex-direction: column; gap: 6px; flex: 0 0 auto;">
        <div style="border: 1px solid #bbb; border-radius: 4px; background-color: #f5f5f5; padding: 6px 8px; font-weight: bold; text-align: center;">
          ${anio.obtenerNombre()}
        </div>
        <div style="display: flex; gap: 6px; flex: 1; align-items: stretch;">
          ${htmlCuatrimestres}
        </div>
      </div>
    `;
  }

  private construirHtmlColumnaCuatrimestre(
    cuatrimestre: PlanDeEstudio,
  ): string {
    const htmlMaterias = cuatrimestre
      .obtenerMaterias()
      .map((materia) => this.construirHtmlTarjetaMateria(materia))
      .join("");

    return `
      <div style="border: 1px solid #ccc; border-radius: 4px; background-color: #fff; padding: 6px; width: max-content; display: flex; flex-direction: column;">
        <div style="font-weight: bold; margin-bottom: 6px; border-bottom: 1px solid #eee; padding-bottom: 4px; text-align: center; font-size: 12px; white-space: nowrap;">
          ${cuatrimestre.obtenerNombre()}
        </div>
        <div style="display: flex; flex-direction: column; gap: 6px;">
          ${htmlMaterias}
        </div>
      </div>
    `;
  }

  private construirHtmlGrupoIndependiente(grupo: PlanDeEstudio): string {
    const materias = grupo.obtenerMaterias();
    const htmlMaterias =
      materias.length > 0
        ? `
          <div style="display: flex; flex-wrap: wrap; gap: 6px;">
            ${materias
              .map((materia) => this.construirHtmlTarjetaMateria(materia))
              .join("")}
          </div>
        `
        : `<div style="color: #777;">Sin materias disponibles</div>`;

    return `
      <div style="border: 1px solid #bbb; border-radius: 4px; background-color: #fff; width: fit-content; max-width: 100%;">
        <div style="background-color: #f5f5f5; border-bottom: 1px solid #bbb; padding: 6px 10px; font-weight: bold;">
          ${grupo.obtenerNombre()}
        </div>
        <div style="padding: 8px;">
          ${htmlMaterias}
        </div>
      </div>
    `;
  }

  private construirHtmlTarjetaMateria(materia: Materia): string {
    const estiloTarjeta = this.obtenerEstiloTarjetaMateria(materia);
    const htmlLineas = this.dividirNombreEnLineasParaTarjeta(
      materia.obtenerNombre(),
    )
      .map((linea) => `<div style="white-space: nowrap;">${linea}</div>`)
      .join("");
    const correlativas = this.obtenerCorrelativasDeMateriaEnCache(materia);
    const mostrarBotonInfo =
      correlativas.length > 0 ||
      (!this.datosDiagramaPrecargados &&
        materia.obtenerIdElemento().length > 0);
    const paddingTarjeta = mostrarBotonInfo ? "6px 18px 5px 7px" : "5px 7px";
    const htmlBotonYPopover = mostrarBotonInfo
      ? this.construirHtmlBotonYPopoverCorrelativas(materia)
      : "";

    return `
      <div style="position: relative; border: 1px solid ${estiloTarjeta.borde}; border-radius: 5px; background-color: ${estiloTarjeta.fondo}; color: ${estiloTarjeta.texto}; padding: ${paddingTarjeta}; text-align: center; line-height: 1.25; font-size: 12px; box-shadow: 0 1px 2px rgba(0,0,0,0.05); font-weight: ${estiloTarjeta.pesoFuente};">
        ${htmlBotonYPopover}
        ${htmlLineas}
      </div>
    `;
  }

  private construirHtmlBotonYPopoverCorrelativas(materia: Materia): string {
    const nombreEscapado = materia.obtenerNombre().replace(/"/g, "&quot;");
    const htmlContenidoPopover =
      this.construirHtmlContenidoPopoverCorrelativas(materia);

    return `
      <span class="${ControladorExtensionChrome.CLASE_BOTON_INFO_CORRELATIVAS}" ${ControladorExtensionChrome.ATRIBUTO_NOMBRE_MATERIA}="${nombreEscapado}" title="Ver correlativas" style="position: absolute; top: 3px; right: 3px; width: 13px; height: 13px; border-radius: 50%; border: 1px solid currentColor; font-size: 9px; line-height: 12px; text-align: center; cursor: pointer; font-weight: bold; opacity: 0.75; user-select: none;">i</span>
      <div class="${ControladorExtensionChrome.CLASE_POPOVER_CORRELATIVAS}" style="display: none; position: absolute; top: 18px; right: 2px; z-index: 9999; background-color: #ffffff; border: 1px solid #bbb; border-radius: 5px; padding: 6px 10px; box-shadow: 0 3px 8px rgba(0,0,0,0.18); text-align: left; font-size: 11px; line-height: 1.35; font-weight: normal; min-width: 150px;">
        ${htmlContenidoPopover}
      </div>
    `;
  }

  private obtenerCorrelativasDeMateriaEnCache(
    materia: Materia,
  ): ReadonlyArray<Materia> {
    return (
      this.cacheCorrelativasPorMateria.get(materia.obtenerNombre()) ??
      materia.obtenerCorrelativas()
    );
  }

  private dividirNombreEnLineasParaTarjeta(
    nombreCompleto: string,
  ): ReadonlyArray<string> {
    const { nombreBase, codigo } = this.separarNombreYCodigo(nombreCompleto);
    const lineas = this.agruparPalabrasPorLargoMaximo(nombreBase);
    if (codigo.length > 0) {
      lineas.push(codigo);
    }

    return lineas;
  }

  private separarNombreYCodigo(nombreCompleto: string): {
    nombreBase: string;
    codigo: string;
  } {
    const coincidencia = ControladorExtensionChrome.PATRON_NOMBRE_Y_CODIGO.exec(
      nombreCompleto.trim(),
    );
    if (!coincidencia) {
      return {
        nombreBase: nombreCompleto.trim(),
        codigo: "",
      };
    }

    return {
      nombreBase:
        coincidencia[ControladorExtensionChrome.INDICE_PRIMER_GRUPO].trim(),
      codigo:
        coincidencia[ControladorExtensionChrome.INDICE_SEGUNDO_GRUPO].trim(),
    };
  }

  private agruparPalabrasPorLargoMaximo(texto: string): string[] {
    const palabras = this.unirConectoresConSiguientePalabra(
      texto
        .split(ControladorExtensionChrome.PATRON_ESPACIOS_MULTIPLES)
        .filter((palabra) => palabra.length > 0),
    );
    const lineas: string[] = [];
    let lineaActual = "";

    for (const palabra of palabras) {
      if (lineaActual.length === 0) {
        lineaActual = palabra;
        continue;
      }

      const candidata = `${lineaActual}${ControladorExtensionChrome.ESPACIO_SIMPLE}${palabra}`;
      if (
        candidata.length <=
        ControladorExtensionChrome.LARGO_MAXIMO_LINEA_TARJETA
      ) {
        lineaActual = candidata;
      } else {
        lineas.push(lineaActual);
        lineaActual = palabra;
      }
    }

    if (lineaActual.length > 0) {
      lineas.push(lineaActual);
    }

    return lineas;
  }

  private unirConectoresConSiguientePalabra(
    palabras: ReadonlyArray<string>,
  ): ReadonlyArray<string> {
    const bloques: string[] = [];
    let prefijoConector = "";

    for (const palabra of palabras) {
      if (this.esConectorCorto(palabra)) {
        prefijoConector =
          prefijoConector.length > 0
            ? `${prefijoConector}${ControladorExtensionChrome.ESPACIO_SIMPLE}${palabra}`
            : palabra;
        continue;
      }

      if (prefijoConector.length > 0) {
        bloques.push(
          `${prefijoConector}${ControladorExtensionChrome.ESPACIO_SIMPLE}${palabra}`,
        );
        prefijoConector = "";
      } else {
        bloques.push(palabra);
      }
    }

    if (prefijoConector.length > 0) {
      bloques.push(prefijoConector);
    }

    return bloques;
  }

  private esConectorCorto(palabra: string): boolean {
    return (
      palabra.length <= ControladorExtensionChrome.LARGO_PALABRA_CONECTOR &&
      !ControladorExtensionChrome.ROMANOS_SUFIJO.includes(palabra)
    );
  }

  private obtenerEstiloTarjetaMateria(materia: Materia): {
    borde: string;
    fondo: string;
    texto: string;
    pesoFuente: string;
  } {
    if (materia.estaAprobada()) {
      return {
        borde: "#81c784",
        fondo: "#e8f5e9",
        texto: "#1b5e20",
        pesoFuente: "600",
      };
    }

    if (materia.estaRegularizada()) {
      return {
        borde: "#64b5f6",
        fondo: "#e3f2fd",
        texto: "#0d47a1",
        pesoFuente: "600",
      };
    }

    if (
      materia.obtenerOrigen() === ControladorExtensionChrome.ORIGEN_EN_CURSO
    ) {
      return {
        borde: "#ffd54f",
        fondo: "#fff9c4",
        texto: "#7f6000",
        pesoFuente: "600",
      };
    }

    if (this.estaDisponibleParaCursar(materia)) {
      return {
        borde: "#9575cd",
        fondo: "#B39DDB",
        texto: "#311b92",
        pesoFuente: "600",
      };
    }

    return {
      borde: "#d0d7de",
      fondo: "#fafafa",
      texto: "#333333",
      pesoFuente: "normal",
    };
  }

  private estaDisponibleParaCursar(materia: Materia): boolean {
    if (materia.obtenerIdElemento().length === 0) {
      return true;
    }

    const correlativas = this.obtenerCorrelativasDeMateriaEnCache(materia);
    if (correlativas.length === 0) {
      return this.datosDiagramaPrecargados;
    }

    return correlativas.every(
      (correlativa) =>
        correlativa.estaAprobada() || correlativa.estaRegularizada(),
    );
  }

  private construirHtmlListaMaterias(
    materias: ReadonlyArray<Materia>,
  ): string {
    if (materias.length === 0) {
      return "<p style=\"margin: 4px 0;\">Ninguna</p>";
    }

    const elementos = materias
      .map((materia) => `<li>${materia.obtenerNombre()}</li>`)
      .join("");

    return `<ul style="margin: 4px 0 0 18px;">${elementos}</ul>`;
  }

  private obtenerAcordeonesConTablasSinOrdenar(
    contenedor: HTMLElement,
  ): ReadonlyArray<HTMLElement> {
    const tablasAcordeones = Array.from(
      contenedor.querySelectorAll<HTMLElement>(
        ControladorExtensionChrome.SELECTOR_TABLA_ACORDEON,
      ),
    );

    return tablasAcordeones.filter(
      (cuerpoTabla) => !this.estaMarcadoComoOrdenado(cuerpoTabla),
    );
  }

  private reordenarAcordeonesCargados(
    contenedor: HTMLElement,
    agrupamientosOrdenados: ReadonlyArray<PlanDeEstudio>,
  ): void {
    const elementosAcordeon = Array.from(
      contenedor.querySelectorAll<HTMLElement>(
        ControladorExtensionChrome.SELECTOR_ACORDEON,
      ),
    );

    for (const elementoAcordeon of elementosAcordeon) {
      const cuerpoTabla = elementoAcordeon.querySelector<HTMLElement>(
        ControladorExtensionChrome.SELECTOR_TABLA_ACORDEON,
      );
      if (!cuerpoTabla || this.estaMarcadoComoOrdenado(cuerpoTabla)) {
        continue;
      }

      const nombreAcordeon = this.extraerNombreAcordeon(elementoAcordeon);
      const agrupamiento = agrupamientosOrdenados.find(
        (item) => item.obtenerNombre() === nombreAcordeon,
      );

      if (agrupamiento && agrupamiento.obtenerMaterias().length > 0) {
        this.reordenarCuerpoDeTabla(
          cuerpoTabla,
          agrupamiento.obtenerMaterias(),
        );
      }
    }
  }

  private extraerNombreAcordeon(elementoAcordeon: HTMLElement): string {
    const enlaceTitulo = elementoAcordeon.querySelector<HTMLElement>(
      ControladorExtensionChrome.SELECTOR_TITULO_ACORDEON,
    );
    return enlaceTitulo
      ? this.normalizarTexto(enlaceTitulo.textContent ?? "")
      : "";
  }

  private reordenarCuerpoDeTabla(
    cuerpoTabla: HTMLElement,
    materiasOrdenadas: ReadonlyArray<Materia>,
  ): void {
    const paresActuales = this.extraerParesDeFilas(cuerpoTabla);
    if (paresActuales.length === 0) {
      return;
    }

    const paresDisponibles = [...paresActuales];

    for (const materia of materiasOrdenadas) {
      const indicePar = paresDisponibles.findIndex(
        (par) => par.nombre === materia.obtenerNombre(),
      );
      if (indicePar < 0) {
        continue;
      }

      const [parEncontrado] = paresDisponibles.splice(indicePar, 1);
      cuerpoTabla.appendChild(parEncontrado.filaMateria);
      if (parEncontrado.filaCorrelatividad) {
        cuerpoTabla.appendChild(parEncontrado.filaCorrelatividad);
      }
    }

    this.marcarComoOrdenado(cuerpoTabla);
  }

  private extraerParesDeFilas(
    cuerpoTabla: HTMLElement,
  ): ReadonlyArray<ParFilaMateria> {
    const filasMateria = Array.from(
      cuerpoTabla.querySelectorAll<HTMLElement>(
        `:scope > ${ControladorExtensionChrome.SELECTOR_FILA_MATERIA}`,
      ),
    );

    return filasMateria.map((filaMateria) => {
      const siguienteElemento =
        filaMateria.nextElementSibling as HTMLElement | null;
      const esFilaCorrelatividad =
        siguienteElemento !== null &&
        siguienteElemento.classList.contains(
          ControladorExtensionChrome.CLASE_CORRELATIVIDADES,
        );

      return {
        nombre: this.extraerNombreDeFila(filaMateria),
        filaMateria,
        filaCorrelatividad: esFilaCorrelatividad ? siguienteElemento : null,
      };
    });
  }

  private extraerNombreDeFila(filaMateria: HTMLElement): string {
    const celdas = filaMateria.querySelectorAll("td");
    const celdaNombre =
      celdas[ControladorExtensionChrome.INDICE_CELDA_NOMBRE];
    return celdaNombre
      ? this.normalizarTexto(celdaNombre.textContent ?? "")
      : "";
  }

  private normalizarTexto(texto: string): string {
    return texto
      .replace(
        ControladorExtensionChrome.PATRON_ESPACIOS_MULTIPLES,
        ControladorExtensionChrome.ESPACIO_SIMPLE,
      )
      .trim();
  }

  private estaMarcadoComoOrdenado(elemento: HTMLElement): boolean {
    return (
      elemento.getAttribute(ControladorExtensionChrome.ATRIBUTO_ORDENADO) ===
      ControladorExtensionChrome.VALOR_ORDENADO
    );
  }

  private marcarComoOrdenado(elemento: HTMLElement): void {
    elemento.setAttribute(
      ControladorExtensionChrome.ATRIBUTO_ORDENADO,
      ControladorExtensionChrome.VALOR_ORDENADO,
    );
  }
}

if (typeof window !== "undefined" && typeof document !== "undefined") {
  const controlador = new ControladorExtensionChrome();
  controlador.iniciar();
}

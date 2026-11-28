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
  private static readonly ID_PANEL_METRICAS = "untref-addon-metricas-alumno";
  private static readonly PATRON_URL_OPTATIVAS =
    /"url_optativas"\s*:\s*"([^"]+)"/;
  private static readonly PATRON_BARRAS_ESCAPADAS = /\\\//g;
  private static readonly BARRA_SIMPLE = "/";
  private static readonly PATRON_ESPACIOS_MULTIPLES = /\s+/g;
  private static readonly ESPACIO_SIMPLE = " ";
  private static readonly INDICE_CELDA_NOMBRE = 0;
  private static readonly INDICE_PRIMER_GRUPO = 1;

  private ejecutando = false;
  private readonly cacheOptativas: Map<string, string> = new Map();

  public iniciar(): void {
    void this.procesarPaginaActual();
    this.observarCambiosDelDom();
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

    const planOrdenado = await this.ejecutarProgramaSobreDom(contenedor);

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

    this.renderizarPanelMetricasDebajoDeEncabezado(contenedor, planOrdenado);
  }

  private async ejecutarProgramaSobreDom(
    contenedor: HTMLElement,
  ): Promise<PlanDeEstudio> {
    const adaptador = new AdaptadorPlanDeEstudioSiu({
      obtenerHtmlOptativasPorElemento: async (idElemento: string) =>
        this.obtenerHtmlOptativas(contenedor, idElemento),
    });
    const programa = new Programa(adaptador);

    return programa.consultarPlanDeEstudio(contenedor.innerHTML);
  }

  private async obtenerHtmlOptativas(
    contenedor: HTMLElement,
    idElemento: string,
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

    const htmlRemoto = await this.consultarOptativasPorRed(idElemento);
    this.cacheOptativas.set(idElemento, htmlRemoto);
    return htmlRemoto;
  }

  private async consultarOptativasPorRed(idElemento: string): Promise<string> {
    const urlOptativas = this.extraerUrlOptativasDeScripts();
    if (!urlOptativas || window.location.protocol === "file:") {
      return "";
    }

    try {
      const cuerpo = new URLSearchParams({ elemento: idElemento });
      const respuesta = await fetch(urlOptativas, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
          "X-Requested-With": "XMLHttpRequest",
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

  private renderizarPanelMetricasDebajoDeEncabezado(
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
  }

  private construirHtmlPanelMetricas(plan: PlanDeEstudio): string {
    const resumenAprobadas = plan.obtenerResumenAprobadas();
    const resumenRegularizadas = plan.obtenerResumenRegularizadas();
    const htmlGrupos = this.construirHtmlCumplimientoGrupos(
      plan.obtenerAgrupamientos(),
    );
    const htmlListadoAprobadas = this.construirHtmlListaMaterias(
      plan.obtenerMateriasAprobadas(),
    );
    const htmlListadoRegularizadas = this.construirHtmlListaMaterias(
      plan.obtenerMateriasRegularizadas(),
    );

    return `
      <div class="well well-small" style="margin-bottom: 15px;">
        <div style="display: flex; gap: 16px; flex-wrap: wrap; align-items: center; margin-bottom: 8px;">
          <span class="label label-success" style="font-size: 13px; padding: 6px 10px;">${resumenAprobadas}</span>
          <span class="label label-info" style="font-size: 13px; padding: 6px 10px;">${resumenRegularizadas}</span>
        </div>
        ${htmlGrupos}
        <details style="margin-top: 8px;">
          <summary style="cursor: pointer; font-weight: bold;">Ver listado detallado de materias aprobadas y regularizadas</summary>
          <div style="display: flex; gap: 24px; flex-wrap: wrap; margin-top: 8px;">
            <div style="flex: 1; min-width: 240px;">
              <strong>Aprobadas (Examen)</strong>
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

  private construirHtmlCumplimientoGrupos(
    agrupamientos: ReadonlyArray<PlanDeEstudio>,
  ): string {
    if (agrupamientos.length === 0) {
      return "";
    }

    const items = agrupamientos
      .filter((grupo) => grupo.obtenerCantidadRequerida() > 0)
      .map(
        (grupo) =>
          `<span class="badge" style="margin-right: 8px; margin-top: 4px;">${grupo.obtenerNombre()}: ${grupo.obtenerEstadoCumplimiento()}</span>`,
      )
      .join("");

    return items.length > 0 ? `<div style="margin-top: 4px;">${items}</div>` : "";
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

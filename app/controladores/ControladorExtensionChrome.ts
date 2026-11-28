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
  private static readonly SELECTOR_TABLA_PRINCIPAL =
    '#info_plan > table[summary="Materias"] > tbody, table[summary="Materias"] > tbody';
  private static readonly SELECTOR_ACORDEON =
    ".accordion[data-elemento]";
  private static readonly SELECTOR_TITULO_ACORDEON = ".accordion-toggle";
  private static readonly SELECTOR_TABLA_ACORDEON =
    ".js-optativas table > tbody";
  private static readonly SELECTOR_FILA_MATERIA = "tr.materia";
  private static readonly CLASE_CORRELATIVIDADES = "correlatividades";
  private static readonly ATRIBUTO_ORDENADO = "data-untref-addon-ordenado";
  private static readonly VALOR_ORDENADO = "true";
  private static readonly PATRON_ESPACIOS_MULTIPLES = /\s+/g;
  private static readonly ESPACIO_SIMPLE = " ";
  private static readonly INDICE_CELDA_NOMBRE = 0;

  private ejecutando = false;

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
      await this.ordenarTablasVisibles(contenedor);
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

  private async ordenarTablasVisibles(contenedor: HTMLElement): Promise<void> {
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

    if (!necesitaOrdenarPrincipal && acordeonesPendientes.length === 0) {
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
  }

  private async ejecutarProgramaSobreDom(
    contenedor: HTMLElement,
  ): Promise<PlanDeEstudio> {
    const adaptador = new AdaptadorPlanDeEstudioSiu({
      obtenerHtmlOptativasPorElemento: async (idElemento: string) =>
        this.obtenerHtmlInternoDeAcordeon(contenedor, idElemento),
    });
    const programa = new Programa(adaptador);

    return programa.consultarPlanDeEstudio(contenedor.innerHTML);
  }

  private obtenerHtmlInternoDeAcordeon(
    contenedor: HTMLElement,
    idElemento: string,
  ): string {
    const acordeon = contenedor.querySelector<HTMLElement>(
      `.accordion[data-elemento="${idElemento}"]`,
    );
    return acordeon ? acordeon.innerHTML : "";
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

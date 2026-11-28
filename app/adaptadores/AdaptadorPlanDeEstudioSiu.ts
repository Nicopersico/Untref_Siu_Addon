import { Materia } from "../dominio/Materia";
import { PlanDeEstudio } from "../dominio/PlanDeEstudio";
import { PuertoOptativasSiu } from "../puertos/PuertoOptativasSiu";
import { PuertoPlanDeEstudio } from "../puertos/PuertoPlanDeEstudio";

export class AdaptadorPlanDeEstudioSiu implements PuertoPlanDeEstudio {
  private static readonly PATRON_ON_ARRIVAL =
    /kernel\.renderer\.on_arrival\((\{[\s\S]*?\})\);/;
  private static readonly PATRON_ACORDEON =
    /<div\s+[^>]*class="[^"]*\baccordion\b[^"]*"[^>]*data-elemento="([^"]+)"[^>]*>[\s\S]*?<a\s+[^>]*class="[^"]*\baccordion-toggle\b[^"]*"[^>]*>([\s\S]*?)<\/a>/g;
  private static readonly PATRON_FILA_MATERIA =
    /<tr class="materia">\s*<td>([\s\S]*?)<\/td>\s*<td>[\s\S]*?<\/td>\s*<td>(\d+)<\/td>\s*<td>([\s\S]*?)<\/td>/g;
  private static readonly PATRON_ETIQUETAS_HTML = /<[^>]+>/g;
  private static readonly PATRON_ESPACIOS_MULTIPLES = /\s+/g;
  private static readonly PATRON_NUMERO_CUATRIMESTRE = /(\d+)/;
  private static readonly BANDERA_BUSQUEDA_GLOBAL = "g";
  private static readonly ESPACIO_SIMPLE = " ";
  private static readonly TEXTO_VACIO = "";
  private static readonly INDICE_PRIMER_GRUPO = 1;
  private static readonly INDICE_SEGUNDO_GRUPO = 2;
  private static readonly INDICE_TERCER_GRUPO = 3;
  private static readonly CUATRIMESTRE_POR_DEFECTO = 1;
  private static readonly BASE_DECIMAL = 10;

  private readonly puertoOptativas: PuertoOptativasSiu;

  constructor(puertoOptativas: PuertoOptativasSiu) {
    this.puertoOptativas = puertoOptativas;
  }

  public async obtenerPlanDesdeHtml(htmlPagina: string): Promise<PlanDeEstudio> {
    const contenidoHtml = this.extraerContenidoDeOnArrival(htmlPagina);
    const materiasPrincipales = this.extraerMateriasDesdeHtml(contenidoHtml);
    const agrupamientos = await this.extraerAgrupamientosDesdeHtml(contenidoHtml);

    return new PlanDeEstudio(materiasPrincipales, agrupamientos);
  }

  private extraerContenidoDeOnArrival(htmlPagina: string): string {
    const coincidencia = AdaptadorPlanDeEstudioSiu.PATRON_ON_ARRIVAL.exec(
      htmlPagina,
    );
    if (!coincidencia) {
      return htmlPagina;
    }

    return this.extraerCampoContentDeJson(
      coincidencia[AdaptadorPlanDeEstudioSiu.INDICE_PRIMER_GRUPO],
    );
  }

  private extraerCampoContentDeJson(jsonCrudo: string): string {
    const payloadJson = JSON.parse(jsonCrudo) as { content?: string };
    return payloadJson.content ?? AdaptadorPlanDeEstudioSiu.TEXTO_VACIO;
  }

  private async extraerAgrupamientosDesdeHtml(
    contenidoHtml: string,
  ): Promise<ReadonlyArray<PlanDeEstudio>> {
    const agrupamientos: PlanDeEstudio[] = [];
    const expresionAcordeon = this.crearExpresionGlobal(
      AdaptadorPlanDeEstudioSiu.PATRON_ACORDEON,
    );

    let coincidencia = expresionAcordeon.exec(contenidoHtml);
    while (coincidencia !== null) {
      const agrupamiento = await this.construirAgrupamientoDesdeCoincidencia(
        coincidencia,
      );
      agrupamientos.push(agrupamiento);
      coincidencia = expresionAcordeon.exec(contenidoHtml);
    }

    return agrupamientos;
  }

  private async construirAgrupamientoDesdeCoincidencia(
    coincidencia: RegExpExecArray,
  ): Promise<PlanDeEstudio> {
    const idElemento =
      coincidencia[AdaptadorPlanDeEstudioSiu.INDICE_PRIMER_GRUPO];
    const nombreAgrupamiento = this.limpiarTextoHtml(
      coincidencia[AdaptadorPlanDeEstudioSiu.INDICE_SEGUNDO_GRUPO],
    );
    const materiasAgrupadas = await this.obtenerMateriasDeElemento(idElemento);

    return new PlanDeEstudio(materiasAgrupadas, [], nombreAgrupamiento);
  }

  private async obtenerMateriasDeElemento(
    idElemento: string,
  ): Promise<ReadonlyArray<Materia>> {
    const htmlOptativas =
      await this.puertoOptativas.obtenerHtmlOptativasPorElemento(idElemento);
    const htmlDesempaquetado = this.extraerContenidoDeOnArrival(htmlOptativas);

    return this.extraerMateriasDesdeHtml(htmlDesempaquetado);
  }

  private extraerMateriasDesdeHtml(
    fragmentoHtml: string,
  ): ReadonlyArray<Materia> {
    const materias: Materia[] = [];
    const expresionFila = this.crearExpresionGlobal(
      AdaptadorPlanDeEstudioSiu.PATRON_FILA_MATERIA,
    );

    let coincidencia = expresionFila.exec(fragmentoHtml);
    while (coincidencia !== null) {
      materias.push(this.construirMateriaDesdeCoincidencia(coincidencia));
      coincidencia = expresionFila.exec(fragmentoHtml);
    }

    return materias;
  }

  private construirMateriaDesdeCoincidencia(
    coincidencia: RegExpExecArray,
  ): Materia {
    const nombre = this.limpiarTextoHtml(
      coincidencia[AdaptadorPlanDeEstudioSiu.INDICE_PRIMER_GRUPO],
    );
    const anio = this.convertirAEntero(
      coincidencia[AdaptadorPlanDeEstudioSiu.INDICE_SEGUNDO_GRUPO],
    );
    const textoPeriodo = this.limpiarTextoHtml(
      coincidencia[AdaptadorPlanDeEstudioSiu.INDICE_TERCER_GRUPO],
    );
    const cuatrimestre = this.extraerNumeroCuatrimestre(textoPeriodo);

    return new Materia(nombre, anio, cuatrimestre);
  }

  private extraerNumeroCuatrimestre(textoPeriodo: string): number {
    const coincidencia =
      AdaptadorPlanDeEstudioSiu.PATRON_NUMERO_CUATRIMESTRE.exec(textoPeriodo);
    if (!coincidencia) {
      return AdaptadorPlanDeEstudioSiu.CUATRIMESTRE_POR_DEFECTO;
    }

    return this.convertirAEntero(
      coincidencia[AdaptadorPlanDeEstudioSiu.INDICE_PRIMER_GRUPO],
    );
  }

  private convertirAEntero(textoNumero: string): number {
    return parseInt(textoNumero, AdaptadorPlanDeEstudioSiu.BASE_DECIMAL);
  }

  private crearExpresionGlobal(patron: RegExp): RegExp {
    return new RegExp(
      patron.source,
      AdaptadorPlanDeEstudioSiu.BANDERA_BUSQUEDA_GLOBAL,
    );
  }

  private limpiarTextoHtml(textoCrudo: string): string {
    return textoCrudo
      .replace(
        AdaptadorPlanDeEstudioSiu.PATRON_ETIQUETAS_HTML,
        AdaptadorPlanDeEstudioSiu.TEXTO_VACIO,
      )
      .replace(
        AdaptadorPlanDeEstudioSiu.PATRON_ESPACIOS_MULTIPLES,
        AdaptadorPlanDeEstudioSiu.ESPACIO_SIMPLE,
      )
      .trim();
  }
}

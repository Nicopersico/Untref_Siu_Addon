import { Materia } from "../dominio/Materia";
import { PlanDeEstudio } from "../dominio/PlanDeEstudio";
import { SistemaMaterias } from "../dominio/SistemaMaterias";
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
    const subsistemas = await this.extraerSubsistemasDesdeHtml(contenidoHtml);

    return new PlanDeEstudio(materiasPrincipales, subsistemas);
  }

  private extraerContenidoDeOnArrival(htmlPagina: string): string {
    const coincidencia = AdaptadorPlanDeEstudioSiu.PATRON_ON_ARRIVAL.exec(
      htmlPagina,
    );
    if (!coincidencia) {
      return htmlPagina;
    }

    const payloadJson = JSON.parse(
      coincidencia[AdaptadorPlanDeEstudioSiu.INDICE_PRIMER_GRUPO],
    ) as { content?: string };

    return payloadJson.content ?? AdaptadorPlanDeEstudioSiu.TEXTO_VACIO;
  }

  private async extraerSubsistemasDesdeHtml(
    contenidoHtml: string,
  ): Promise<ReadonlyArray<SistemaMaterias>> {
    const subsistemas: SistemaMaterias[] = [];
    const expresionAcordeon = new RegExp(
      AdaptadorPlanDeEstudioSiu.PATRON_ACORDEON.source,
      "g",
    );

    let coincidencia = expresionAcordeon.exec(contenidoHtml);
    while (coincidencia !== null) {
      const idElemento =
        coincidencia[AdaptadorPlanDeEstudioSiu.INDICE_PRIMER_GRUPO];
      const nombreCrudo =
        coincidencia[AdaptadorPlanDeEstudioSiu.INDICE_SEGUNDO_GRUPO];
      const nombreLimpio = this.limpiarTextoHtml(nombreCrudo);

      const htmlOptativas =
        await this.puertoOptativas.obtenerHtmlOptativasPorElemento(idElemento);
      const htmlOptativasDesempaquetado =
        this.extraerContenidoDeOnArrival(htmlOptativas);
      const materiasDelSubsistema = this.extraerMateriasDesdeHtml(
        htmlOptativasDesempaquetado,
      );

      subsistemas.push(
        new SistemaMaterias(materiasDelSubsistema, nombreLimpio),
      );
      coincidencia = expresionAcordeon.exec(contenidoHtml);
    }

    return subsistemas;
  }

  private extraerMateriasDesdeHtml(
    fragmentoHtml: string,
  ): ReadonlyArray<Materia> {
    const materias: Materia[] = [];
    const expresionFila = new RegExp(
      AdaptadorPlanDeEstudioSiu.PATRON_FILA_MATERIA.source,
      "g",
    );

    let coincidencia = expresionFila.exec(fragmentoHtml);
    while (coincidencia !== null) {
      const nombre = this.limpiarTextoHtml(
        coincidencia[AdaptadorPlanDeEstudioSiu.INDICE_PRIMER_GRUPO],
      );
      const anio = parseInt(
        coincidencia[AdaptadorPlanDeEstudioSiu.INDICE_SEGUNDO_GRUPO],
        AdaptadorPlanDeEstudioSiu.BASE_DECIMAL,
      );
      const textoPeriodo = this.limpiarTextoHtml(
        coincidencia[AdaptadorPlanDeEstudioSiu.INDICE_TERCER_GRUPO],
      );
      const cuatrimestre = this.extraerNumeroCuatrimestre(textoPeriodo);

      materias.push(new Materia(nombre, anio, cuatrimestre));
      coincidencia = expresionFila.exec(fragmentoHtml);
    }

    return materias;
  }

  private extraerNumeroCuatrimestre(textoPeriodo: string): number {
    const coincidencia =
      AdaptadorPlanDeEstudioSiu.PATRON_NUMERO_CUATRIMESTRE.exec(textoPeriodo);
    if (!coincidencia) {
      return AdaptadorPlanDeEstudioSiu.CUATRIMESTRE_POR_DEFECTO;
    }

    return parseInt(
      coincidencia[AdaptadorPlanDeEstudioSiu.INDICE_PRIMER_GRUPO],
      AdaptadorPlanDeEstudioSiu.BASE_DECIMAL,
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

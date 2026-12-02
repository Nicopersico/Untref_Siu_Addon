import { EstadoMateria, Materia } from "../dominio/Materia";
import { PlanDeEstudio } from "../dominio/PlanDeEstudio";
import { PuertoOptativasSiu } from "../puertos/PuertoOptativasSiu";
import { PuertoPlanDeEstudio } from "../puertos/PuertoPlanDeEstudio";

export class AdaptadorPlanDeEstudioSiu implements PuertoPlanDeEstudio {
  private static readonly PATRON_ON_ARRIVAL =
    /kernel\.renderer\.on_arrival\((\{[\s\S]*?\})\);/;
  private static readonly PATRON_ACORDEON =
    /<div\s+[^>]*class="[^"]*\baccordion\b[^"]*"[^>]*data-elemento="([^"]+)"[^>]*>[\s\S]*?<a\s+[^>]*class="[^"]*\baccordion-toggle\b[^"]*"[^>]*>([\s\S]*?)<\/a>\s*<\/div>([\s\S]*?)(?=<div\s+[^>]*class="[^"]*\baccordion\b[^"]*"[^>]*data-elemento=|<table\s+[^>]*summary="Materias"|$)/g;
  private static readonly PATRON_REGLA_CUMPLIMIENTO =
    /Tener\s+(\d+)\s+actividades\s+aprobadas/i;
  private static readonly PATRON_TABLA_ACORDEON =
    /<div\s+[^>]*class="[^"]*\bjs-optativas\b[^"]*"[^>]*>[\s\S]*?<\/div>/g;
  private static readonly PATRON_FILA_MATERIA =
    /<tr class="materia">\s*<td>([\s\S]*?)<\/td>\s*<td>[\s\S]*?<\/td>\s*<td>(\d+)<\/td>\s*<td>([\s\S]*?)<\/td>(?:\s*<td>[\s\S]*?<\/td>\s*<td>([\s\S]*?)<\/td>)?([\s\S]*?)<\/tr>/g;
  private static readonly PATRON_ID_CORRELATIVAS =
    /<a\s+[^>]*\bver_correlatividades\b[^>]*>/;
  private static readonly PATRON_ATRIBUTO_DATA_ELEMENTO =
    /\bdata-elemento="([^"]+)"/;
  private static readonly PATRON_CELDA_CORRELATIVA_SIU =
    /<td\s+[^>]*class="[^"]*\btd-mat-req\b[^"]*"[^>]*>([\s\S]*?)<\/td>(?:\s*<td\s+[^>]*class="[^"]*\btd-mat-cond\b[^"]*"[^>]*>([\s\S]*?)<\/td>)?/g;
  private static readonly PATRON_FILA_TABLA_CORRELATIVA =
    /<tr[^>]*>\s*<td(?![^>]*\bcolspan\b)[^>]*>([\s\S]*?)<\/td>\s*<td[^>]*>[\s\S]*?<\/td>\s*<\/tr>/g;
  private static readonly PATRON_ITEM_CORRELATIVA =
    /<li\s+[^>]*data-correlativa="true"[^>]*data-estado="([^"]*)"[^>]*>([\s\S]*?)<\/li>/g;
  private static readonly ESTADO_APROBADA_SIU = "Aprobada";
  private static readonly ORIGENES_APROBADOS_SIU: ReadonlyArray<string> = [
    "Examen",
    "Promocion",
    "Promoción",
    "Equivalencia",
  ];
  private static readonly ORIGEN_REGULARIDAD_SIU = "Regularidad";
  private static readonly ORIGEN_EN_CURSO_SIU = "EnCurso";
  private static readonly ANIO_CORRELATIVA_POR_DEFECTO = 1;
  private static readonly PATRON_ETIQUETAS_HTML = /<[^>]+>/g;
  private static readonly PATRON_ESPACIOS_MULTIPLES = /\s+/g;
  private static readonly PATRON_NUMERO_CUATRIMESTRE = /(\d+)/;
  private static readonly BANDERA_BUSQUEDA_GLOBAL = "g";
  private static readonly ESPACIO_SIMPLE = " ";
  private static readonly TEXTO_VACIO = "";
  private static readonly INDICE_PRIMER_GRUPO = 1;
  private static readonly INDICE_SEGUNDO_GRUPO = 2;
  private static readonly INDICE_TERCER_GRUPO = 3;
  private static readonly INDICE_CUARTO_GRUPO = 4;
  private static readonly INDICE_QUINTO_GRUPO = 5;
  private static readonly CUATRIMESTRE_POR_DEFECTO = 1;
  private static readonly CANTIDAD_REQUERIDA_POR_DEFECTO = 0;
  private static readonly BASE_DECIMAL = 10;

  private readonly puertoOptativas: PuertoOptativasSiu;
  private readonly idsElementosPorMateria: Map<string, string> = new Map();

  constructor(puertoOptativas: PuertoOptativasSiu) {
    this.puertoOptativas = puertoOptativas;
  }

  public async obtenerPlanDesdeHtml(htmlPagina: string): Promise<PlanDeEstudio> {
    this.idsElementosPorMateria.clear();
    const contenidoHtml = this.extraerContenidoDeOnArrival(htmlPagina);
    const htmlSinTablasDeAcordeones =
      this.eliminarTablasDeAcordeones(contenidoHtml);
    const materiasPrincipales = this.extraerMateriasDesdeHtml(
      htmlSinTablasDeAcordeones,
    );
    const agrupamientos = await this.extraerAgrupamientosDesdeHtml(contenidoHtml);

    return new PlanDeEstudio(materiasPrincipales, agrupamientos);
  }

  public async obtenerCorrelativasDeMateria(
    materia: Materia,
  ): Promise<ReadonlyArray<Materia>> {
    if (materia.tieneCorrelativas()) {
      return materia.obtenerCorrelativas();
    }

    const idElemento =
      this.idsElementosPorMateria.get(materia.obtenerNombre()) ??
      AdaptadorPlanDeEstudioSiu.TEXTO_VACIO;
    if (
      idElemento.length === 0 ||
      !this.puertoOptativas.obtenerHtmlCorrelativasPorElemento
    ) {
      return [];
    }

    const respuestaCruda =
      await this.puertoOptativas.obtenerHtmlCorrelativasPorElemento(idElemento);
    const htmlDesempaquetado = this.extraerContenidoDeOnArrival(respuestaCruda);

    return this.extraerCorrelativasDesdeHtml(htmlDesempaquetado);
  }

  private eliminarTablasDeAcordeones(contenidoHtml: string): string {
    return contenidoHtml.replace(
      AdaptadorPlanDeEstudioSiu.PATRON_TABLA_ACORDEON,
      AdaptadorPlanDeEstudioSiu.TEXTO_VACIO,
    );
  }

  private extraerContenidoDeOnArrival(htmlPagina: string): string {
    const coincidencia = AdaptadorPlanDeEstudioSiu.PATRON_ON_ARRIVAL.exec(
      htmlPagina,
    );
    if (coincidencia) {
      return this.extraerCampoContentDeJson(
        coincidencia[AdaptadorPlanDeEstudioSiu.INDICE_PRIMER_GRUPO],
      );
    }

    const textoLimpio = htmlPagina.trim();
    if (textoLimpio.startsWith("{") && textoLimpio.endsWith("}")) {
      return this.extraerCampoContentDeJson(textoLimpio);
    }

    return htmlPagina;
  }

  private extraerCampoContentDeJson(jsonCrudo: string): string {
    try {
      const payloadJson = JSON.parse(jsonCrudo) as {
        content?: string;
        cont?: string;
      };
      return (
        payloadJson.content ??
        payloadJson.cont ??
        AdaptadorPlanDeEstudioSiu.TEXTO_VACIO
      );
    } catch {
      return jsonCrudo;
    }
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
    const cuerpoAcordeonHtml =
      coincidencia[AdaptadorPlanDeEstudioSiu.INDICE_TERCER_GRUPO] ??
      AdaptadorPlanDeEstudioSiu.TEXTO_VACIO;
    const cantidadRequerida =
      this.extraerCantidadRequerida(cuerpoAcordeonHtml);
    const materiasAgrupadas = await this.obtenerMateriasDeElemento(
      idElemento,
      cuerpoAcordeonHtml,
    );

    return new PlanDeEstudio(
      materiasAgrupadas,
      [],
      nombreAgrupamiento,
      cantidadRequerida,
    );
  }

  private extraerCantidadRequerida(cuerpoAcordeonHtml: string): number {
    const coincidencia =
      AdaptadorPlanDeEstudioSiu.PATRON_REGLA_CUMPLIMIENTO.exec(
        cuerpoAcordeonHtml,
      );
    if (!coincidencia) {
      return AdaptadorPlanDeEstudioSiu.CANTIDAD_REQUERIDA_POR_DEFECTO;
    }

    return this.convertirAEntero(
      coincidencia[AdaptadorPlanDeEstudioSiu.INDICE_PRIMER_GRUPO],
    );
  }

  private async obtenerMateriasDeElemento(
    idElemento: string,
    cuerpoAcordeonHtml: string,
  ): Promise<ReadonlyArray<Materia>> {
    const htmlOptativas =
      await this.puertoOptativas.obtenerHtmlOptativasPorElemento(idElemento);
    const htmlDesempaquetado = this.extraerContenidoDeOnArrival(htmlOptativas);
    const fuenteHtml =
      htmlDesempaquetado.trim().length > 0
        ? htmlDesempaquetado
        : cuerpoAcordeonHtml;

    return this.extraerMateriasDesdeHtml(fuenteHtml);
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
    const origenCrudo =
      coincidencia[AdaptadorPlanDeEstudioSiu.INDICE_CUARTO_GRUPO] ??
      AdaptadorPlanDeEstudioSiu.TEXTO_VACIO;
    const origen = this.limpiarTextoHtml(origenCrudo);
    const estado = this.traducirOrigenAEstado(origen);
    const restoFilaHtml =
      coincidencia[AdaptadorPlanDeEstudioSiu.INDICE_QUINTO_GRUPO] ??
      AdaptadorPlanDeEstudioSiu.TEXTO_VACIO;
    const idElemento = this.extraerIdElementoCorrelativas(restoFilaHtml);
    if (idElemento.length > 0) {
      this.idsElementosPorMateria.set(nombre, idElemento);
    }

    return new Materia(nombre, anio, cuatrimestre, estado);
  }

  private traducirOrigenAEstado(origen: string): EstadoMateria {
    if (AdaptadorPlanDeEstudioSiu.ORIGENES_APROBADOS_SIU.includes(origen)) {
      return EstadoMateria.APROBADA;
    }

    if (origen === AdaptadorPlanDeEstudioSiu.ORIGEN_REGULARIDAD_SIU) {
      return EstadoMateria.REGULARIZADA;
    }

    if (origen === AdaptadorPlanDeEstudioSiu.ORIGEN_EN_CURSO_SIU) {
      return EstadoMateria.EN_CURSO;
    }

    return EstadoMateria.PENDIENTE;
  }

  private extraerIdElementoCorrelativas(restoFilaHtml: string): string {
    const enlace =
      AdaptadorPlanDeEstudioSiu.PATRON_ID_CORRELATIVAS.exec(restoFilaHtml);
    if (!enlace) {
      return AdaptadorPlanDeEstudioSiu.TEXTO_VACIO;
    }

    const coincidencia =
      AdaptadorPlanDeEstudioSiu.PATRON_ATRIBUTO_DATA_ELEMENTO.exec(enlace[0]);
    if (!coincidencia) {
      return AdaptadorPlanDeEstudioSiu.TEXTO_VACIO;
    }

    return coincidencia[AdaptadorPlanDeEstudioSiu.INDICE_PRIMER_GRUPO].trim();
  }

  private extraerCorrelativasDesdeHtml(
    fragmentoHtml: string,
  ): ReadonlyArray<Materia> {
    const correlativasPorItem =
      this.extraerCorrelativasDesdeItems(fragmentoHtml);
    if (correlativasPorItem.length > 0) {
      return correlativasPorItem;
    }

    const correlativasPorClaseSiu =
      this.extraerCorrelativasPorPatronCelda(
        fragmentoHtml,
        AdaptadorPlanDeEstudioSiu.PATRON_CELDA_CORRELATIVA_SIU,
      );
    if (correlativasPorClaseSiu.length > 0) {
      return correlativasPorClaseSiu;
    }

    return this.extraerCorrelativasPorPatronCelda(
      fragmentoHtml,
      AdaptadorPlanDeEstudioSiu.PATRON_FILA_TABLA_CORRELATIVA,
    );
  }

  private extraerCorrelativasDesdeItems(
    fragmentoHtml: string,
  ): ReadonlyArray<Materia> {
    const correlativas: Materia[] = [];
    const nombresVistos = new Set<string>();
    const expresionItem = this.crearExpresionGlobal(
      AdaptadorPlanDeEstudioSiu.PATRON_ITEM_CORRELATIVA,
    );

    let coincidencia = expresionItem.exec(fragmentoHtml);
    while (coincidencia !== null) {
      const estado = this.limpiarTextoHtml(
        coincidencia[AdaptadorPlanDeEstudioSiu.INDICE_PRIMER_GRUPO],
      );
      const nombre = this.limpiarTextoHtml(
        coincidencia[AdaptadorPlanDeEstudioSiu.INDICE_SEGUNDO_GRUPO],
      );
      if (nombre.length > 0 && !nombresVistos.has(nombre)) {
        nombresVistos.add(nombre);
        const estadoMateria =
          estado === AdaptadorPlanDeEstudioSiu.ESTADO_APROBADA_SIU
            ? EstadoMateria.APROBADA
            : EstadoMateria.PENDIENTE;
        correlativas.push(
          new Materia(
            nombre,
            AdaptadorPlanDeEstudioSiu.ANIO_CORRELATIVA_POR_DEFECTO,
            AdaptadorPlanDeEstudioSiu.CUATRIMESTRE_POR_DEFECTO,
            estadoMateria,
          ),
        );
      }
      coincidencia = expresionItem.exec(fragmentoHtml);
    }

    return correlativas;
  }

  private extraerCorrelativasPorPatronCelda(
    fragmentoHtml: string,
    patron: RegExp,
  ): ReadonlyArray<Materia> {
    const correlativas: Materia[] = [];
    const nombresVistos = new Set<string>();
    const expresionCelda = this.crearExpresionGlobal(patron);

    let coincidencia = expresionCelda.exec(fragmentoHtml);
    while (coincidencia !== null) {
      const nombre = this.limpiarTextoHtml(
        coincidencia[AdaptadorPlanDeEstudioSiu.INDICE_PRIMER_GRUPO],
      );
      if (nombre.length > 0 && !nombresVistos.has(nombre)) {
        nombresVistos.add(nombre);
        correlativas.push(
          new Materia(
            nombre,
            AdaptadorPlanDeEstudioSiu.ANIO_CORRELATIVA_POR_DEFECTO,
            AdaptadorPlanDeEstudioSiu.CUATRIMESTRE_POR_DEFECTO,
          ),
        );
      }
      coincidencia = expresionCelda.exec(fragmentoHtml);
    }

    return correlativas;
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

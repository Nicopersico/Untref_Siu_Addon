import { PuertoOptativasSiu } from "../puertos/PuertoOptativasSiu";

export interface ElementoDomSiu {
  innerHTML: string;
  classList: { contains(clase: string): boolean };
  nextElementSibling: ElementoDomSiu | null;
  getAttribute(nombre: string): string | null;
  setAttribute(nombre: string, valor: string): void;
  querySelector(selector: string): ElementoDomSiu | null;
  closest(selector: string): ElementoDomSiu | null;
  click?(): void;
}

export interface ConfiguracionAdaptadorDomSiu {
  esperarMs?: (ms: number) => Promise<void>;
}

export class AdaptadorDomSiu implements PuertoOptativasSiu {
  private static readonly SELECTOR_FILA_MATERIA = "tr.materia";
  private static readonly SELECTOR_CONTENEDOR_OPTATIVAS = ".js-optativas";
  private static readonly SELECTOR_TITULO_ACORDEON = ".accordion-toggle";
  private static readonly SELECTOR_CUERPO_ACORDEON = ".accordion-body";
  private static readonly SELECTOR_CELDA = "td";
  private static readonly CLASE_CORRELATIVIDADES = "correlatividades";
  private static readonly CLASE_ACORDEON_ABIERTO = "in";
  private static readonly ATRIBUTO_CARGADO = "data-cargado";
  private static readonly ATRIBUTO_DATA_TOGGLE = "data-toggle";
  private static readonly ATRIBUTO_ELEMENTO_PADRE = "data-elemento-padre";
  private static readonly VALOR_NO_CARGADO = "false";
  private static readonly VALOR_CARGADO = "true";
  private static readonly VALOR_COLLAPSE = "collapse";
  private static readonly TEXTO_VACIO = "";
  private static readonly INTERVALO_ESPERA_PRECARGA_MS = 50;
  private static readonly MAX_INTENTOS_ESPERA_PRECARGA = 40;

  private readonly puertoRemoto: PuertoOptativasSiu;
  private readonly obtenerContenedor: () => ElementoDomSiu | null;
  private readonly esperarMs: (ms: number) => Promise<void>;
  private readonly cacheOptativas: Map<string, string> = new Map();
  private permitirPrecargaPorRed = false;

  constructor(
    puertoRemoto: PuertoOptativasSiu,
    obtenerContenedor: () => ElementoDomSiu | null,
    configuracion: ConfiguracionAdaptadorDomSiu = {},
  ) {
    this.puertoRemoto = puertoRemoto;
    this.obtenerContenedor = obtenerContenedor;
    this.esperarMs =
      configuracion.esperarMs ?? AdaptadorDomSiu.esperarPorDefecto;
  }

  public habilitarPrecargaPorRed(): void {
    this.permitirPrecargaPorRed = true;
  }

  public async obtenerHtmlOptativasPorElemento(
    idElemento: string,
  ): Promise<string> {
    const acordeon = this.buscarAcordeon(idElemento);
    const contenedorOptativas = acordeon?.querySelector(
      AdaptadorDomSiu.SELECTOR_CONTENEDOR_OPTATIVAS,
    );

    if (
      contenedorOptativas &&
      contenedorOptativas.querySelector(AdaptadorDomSiu.SELECTOR_FILA_MATERIA)
    ) {
      return contenedorOptativas.innerHTML;
    }

    const enCache = this.cacheOptativas.get(idElemento);
    if (enCache !== undefined) {
      return enCache;
    }

    if (!this.permitirPrecargaPorRed) {
      return AdaptadorDomSiu.TEXTO_VACIO;
    }

    const htmlRemoto =
      await this.puertoRemoto.obtenerHtmlOptativasPorElemento(idElemento);
    if (htmlRemoto.trim().length > 0) {
      if (acordeon && contenedorOptativas) {
        this.inyectarOptativasEnAcordeon(
          acordeon,
          contenedorOptativas,
          htmlRemoto,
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

    this.cacheOptativas.set(idElemento, AdaptadorDomSiu.TEXTO_VACIO);
    return AdaptadorDomSiu.TEXTO_VACIO;
  }

  public async obtenerHtmlCorrelativasPorElemento(
    idElemento: string,
    idElementoPadre: string = AdaptadorDomSiu.TEXTO_VACIO,
  ): Promise<string> {
    const enlaceCorrelativas = this.buscarEnlaceCorrelativas(idElemento);
    const htmlDom = this.leerCorrelativasDesdeDom(enlaceCorrelativas);
    if (htmlDom !== null) {
      return htmlDom;
    }

    if (!this.puertoRemoto.obtenerHtmlCorrelativasPorElemento) {
      return AdaptadorDomSiu.TEXTO_VACIO;
    }

    const elementoPadre =
      enlaceCorrelativas?.getAttribute(
        AdaptadorDomSiu.ATRIBUTO_ELEMENTO_PADRE,
      ) ?? idElementoPadre;
    return this.puertoRemoto.obtenerHtmlCorrelativasPorElemento(
      idElemento,
      elementoPadre,
    );
  }

  private buscarAcordeon(idElemento: string): ElementoDomSiu | null {
    const contenedor = this.obtenerContenedor();
    if (!contenedor) {
      return null;
    }

    return contenedor.querySelector(`.accordion[data-elemento="${idElemento}"]`);
  }

  private buscarEnlaceCorrelativas(idElemento: string): ElementoDomSiu | null {
    const contenedor = this.obtenerContenedor();
    if (!contenedor) {
      return null;
    }

    return contenedor.querySelector(
      `a.ver_correlatividades[data-elemento="${idElemento}"]`,
    );
  }

  private leerCorrelativasDesdeDom(
    enlaceCorrelativas: ElementoDomSiu | null,
  ): string | null {
    const filaMateria = enlaceCorrelativas?.closest(
      AdaptadorDomSiu.SELECTOR_FILA_MATERIA,
    );
    const filaCorrelatividades = filaMateria?.nextElementSibling ?? null;

    if (
      filaCorrelatividades &&
      filaCorrelatividades.classList.contains(
        AdaptadorDomSiu.CLASE_CORRELATIVIDADES,
      ) &&
      filaCorrelatividades.querySelector(AdaptadorDomSiu.SELECTOR_CELDA)
    ) {
      return filaCorrelatividades.innerHTML;
    }

    return null;
  }

  private inyectarOptativasEnAcordeon(
    acordeon: ElementoDomSiu,
    contenedorOptativas: ElementoDomSiu,
    htmlTabla: string,
  ): void {
    contenedorOptativas.innerHTML = htmlTabla;
    acordeon.setAttribute(
      AdaptadorDomSiu.ATRIBUTO_CARGADO,
      AdaptadorDomSiu.VALOR_CARGADO,
    );
    const enlaceToggle = acordeon.querySelector(
      AdaptadorDomSiu.SELECTOR_TITULO_ACORDEON,
    );
    enlaceToggle?.setAttribute(
      AdaptadorDomSiu.ATRIBUTO_DATA_TOGGLE,
      AdaptadorDomSiu.VALOR_COLLAPSE,
    );
  }

  private async precargarAcordeonDesdeDom(
    acordeon: ElementoDomSiu,
    contenedorOptativas: ElementoDomSiu,
  ): Promise<string> {
    const enlaceToggle = acordeon.querySelector(
      AdaptadorDomSiu.SELECTOR_TITULO_ACORDEON,
    );
    const noFueCargado =
      acordeon.getAttribute(AdaptadorDomSiu.ATRIBUTO_CARGADO) ===
      AdaptadorDomSiu.VALOR_NO_CARGADO;

    if (!enlaceToggle || !noFueCargado) {
      return contenedorOptativas.innerHTML;
    }

    acordeon.click?.();
    enlaceToggle.click?.();

    for (
      let intento = 0;
      intento < AdaptadorDomSiu.MAX_INTENTOS_ESPERA_PRECARGA;
      intento++
    ) {
      if (
        contenedorOptativas.querySelector(AdaptadorDomSiu.SELECTOR_FILA_MATERIA)
      ) {
        break;
      }
      await this.esperarMs(AdaptadorDomSiu.INTERVALO_ESPERA_PRECARGA_MS);
    }

    const cuerpoColapsable = acordeon.querySelector(
      AdaptadorDomSiu.SELECTOR_CUERPO_ACORDEON,
    );
    if (cuerpoColapsable?.classList.contains(AdaptadorDomSiu.CLASE_ACORDEON_ABIERTO)) {
      enlaceToggle.click?.();
    }

    return contenedorOptativas.innerHTML;
  }

  private static esperarPorDefecto(ms: number): Promise<void> {
    return new Promise((resolver) => setTimeout(resolver, ms));
  }
}

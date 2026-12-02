import { PuertoOptativasSiu } from "../puertos/PuertoOptativasSiu";

export interface RespuestaHttpSiu {
  ok: boolean;
  text(): Promise<string>;
}

export type FuncionFetchSiu = (
  url: string,
  opciones: RequestInit,
) => Promise<RespuestaHttpSiu>;

export interface ConfiguracionAdaptadorHttpSiu {
  fetchFn?: FuncionFetchSiu;
  demoraMinimaMs?: number;
  obtenerHtmlDocumento?: () => string;
  obtenerOrigen?: () => string;
  obtenerProtocolo?: () => string;
  esperarMs?: (ms: number) => Promise<void>;
  ahoraMs?: () => number;
}

export class AdaptadorHttpSiu implements PuertoOptativasSiu {
  private static readonly DEMORA_MINIMA_POR_DEFECTO_MS = 100;
  private static readonly MARCA_TIEMPO_INICIAL = 0;
  private static readonly ESPERA_CERO_MS = 0;
  private static readonly PROTOCOLO_ARCHIVO = "file:";
  private static readonly RUTA_OPTATIVAS_POR_DEFECTO =
    "/grado/plan_estudio/optativas";
  private static readonly RUTA_CORRELATIVAS_POR_DEFECTO =
    "/grado/plan_estudio/correlativas";
  private static readonly PATRON_URL_OPTATIVAS =
    /"url_optativas"\s*:\s*"([^"]+)"/;
  private static readonly PATRON_URL_CORRELATIVAS =
    /"url_correlativas"\s*:\s*"([^"]+)"/;
  private static readonly PATRON_BARRAS_ESCAPADAS = /\\\//g;
  private static readonly BARRA_SIMPLE = "/";
  private static readonly TEXTO_VACIO = "";
  private static readonly INDICE_PRIMER_GRUPO = 1;
  private static readonly METODO_POST = "POST";
  private static readonly CREDENCIALES_MISMO_ORIGEN: RequestCredentials =
    "same-origin";
  private static readonly CABECERAS_AJAX_SIU: Record<string, string> = {
    "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
    "X-Requested-With": "XMLHttpRequest",
    Accept: "application/json, text/javascript, */*; q=0.01",
  };
  private static readonly INICIO_JSON = "{";
  private static readonly FIN_JSON = "}";

  private readonly fetchFn: FuncionFetchSiu | null;
  private readonly demoraMinimaMs: number;
  private readonly obtenerHtmlDocumento: () => string;
  private readonly obtenerOrigen: () => string;
  private readonly obtenerProtocolo: () => string;
  private readonly esperarMs: (ms: number) => Promise<void>;
  private readonly ahoraMs: () => number;
  private readonly cacheOptativas: Map<string, string> = new Map();
  private marcaUltimaPeticionRed = AdaptadorHttpSiu.MARCA_TIEMPO_INICIAL;
  private colaPeticionesRed: Promise<void> = Promise.resolve();

  constructor(configuracion: ConfiguracionAdaptadorHttpSiu = {}) {
    this.fetchFn =
      configuracion.fetchFn ?? AdaptadorHttpSiu.resolverFetchPorDefecto();
    this.demoraMinimaMs =
      configuracion.demoraMinimaMs ??
      AdaptadorHttpSiu.DEMORA_MINIMA_POR_DEFECTO_MS;
    this.obtenerHtmlDocumento =
      configuracion.obtenerHtmlDocumento ??
      AdaptadorHttpSiu.obtenerHtmlDocumentoPorDefecto;
    this.obtenerOrigen =
      configuracion.obtenerOrigen ?? AdaptadorHttpSiu.obtenerOrigenPorDefecto;
    this.obtenerProtocolo =
      configuracion.obtenerProtocolo ??
      AdaptadorHttpSiu.obtenerProtocoloPorDefecto;
    this.esperarMs =
      configuracion.esperarMs ?? AdaptadorHttpSiu.esperarPorDefecto;
    this.ahoraMs = configuracion.ahoraMs ?? Date.now;
  }

  public obtenerOptativasEnCache(idElemento: string): string | undefined {
    return this.cacheOptativas.get(idElemento);
  }

  public registrarOptativasEnCache(idElemento: string, html: string): void {
    this.cacheOptativas.set(idElemento, html);
  }

  public async obtenerHtmlOptativasPorElemento(
    idElemento: string,
  ): Promise<string> {
    const enCache = this.cacheOptativas.get(idElemento);
    if (enCache !== undefined) {
      return enCache;
    }

    const urlOptativas = this.resolverUrlEndpoint(
      AdaptadorHttpSiu.PATRON_URL_OPTATIVAS,
      AdaptadorHttpSiu.RUTA_OPTATIVAS_POR_DEFECTO,
    );
    const cuerpo = new URLSearchParams({ elemento: idElemento });
    const respuestaCruda = await this.enviarFormularioAjax(
      urlOptativas,
      cuerpo,
    );
    const htmlExtraido = this.extraerHtmlDeRespuestaSiu(respuestaCruda);

    if (htmlExtraido.trim().length > AdaptadorHttpSiu.ESPERA_CERO_MS) {
      this.cacheOptativas.set(idElemento, htmlExtraido);
    }

    return htmlExtraido;
  }

  public async obtenerHtmlCorrelativasPorElemento(
    idElemento: string,
    idElementoPadre: string = AdaptadorHttpSiu.TEXTO_VACIO,
  ): Promise<string> {
    const urlCorrelativas = this.resolverUrlEndpoint(
      AdaptadorHttpSiu.PATRON_URL_CORRELATIVAS,
      AdaptadorHttpSiu.RUTA_CORRELATIVAS_POR_DEFECTO,
    );
    const cuerpo = new URLSearchParams({
      elemento: idElemento,
      elemento_padre: idElementoPadre,
    });
    const respuestaCruda = await this.enviarFormularioAjax(
      urlCorrelativas,
      cuerpo,
    );

    return this.extraerHtmlDeRespuestaSiu(respuestaCruda);
  }

  public extraerHtmlDeRespuestaSiu(respuestaCruda: string): string {
    const texto = respuestaCruda.trim();
    if (
      texto.startsWith(AdaptadorHttpSiu.INICIO_JSON) &&
      texto.endsWith(AdaptadorHttpSiu.FIN_JSON)
    ) {
      try {
        const paquete = JSON.parse(texto) as {
          cont?: string;
          content?: string;
        };
        return (
          paquete.cont ?? paquete.content ?? AdaptadorHttpSiu.TEXTO_VACIO
        );
      } catch {
        return respuestaCruda;
      }
    }

    return respuestaCruda;
  }

  private async enviarFormularioAjax(
    url: string,
    cuerpo: URLSearchParams,
  ): Promise<string> {
    if (this.estaEnProtocoloLocal() || !this.fetchFn) {
      return AdaptadorHttpSiu.TEXTO_VACIO;
    }

    const funcionFetch = this.fetchFn;
    return this.ejecutarPeticionPausada(async () => {
      try {
        const respuesta = await funcionFetch(url, {
          method: AdaptadorHttpSiu.METODO_POST,
          headers: AdaptadorHttpSiu.CABECERAS_AJAX_SIU,
          body: cuerpo.toString(),
          credentials: AdaptadorHttpSiu.CREDENCIALES_MISMO_ORIGEN,
        });
        if (!respuesta.ok) {
          return AdaptadorHttpSiu.TEXTO_VACIO;
        }
        return await respuesta.text();
      } catch {
        return AdaptadorHttpSiu.TEXTO_VACIO;
      }
    });
  }

  private async ejecutarPeticionPausada<T>(
    tarea: () => Promise<T>,
  ): Promise<T> {
    const ejecucionActual = this.colaPeticionesRed.then(async () => {
      const ahora = this.ahoraMs();
      const transcurrido = ahora - this.marcaUltimaPeticionRed;
      const esperaNecesaria = Math.max(
        AdaptadorHttpSiu.ESPERA_CERO_MS,
        this.demoraMinimaMs - transcurrido,
      );

      if (
        this.marcaUltimaPeticionRed > AdaptadorHttpSiu.MARCA_TIEMPO_INICIAL &&
        esperaNecesaria > AdaptadorHttpSiu.ESPERA_CERO_MS
      ) {
        await this.esperarMs(esperaNecesaria);
      }

      this.marcaUltimaPeticionRed = this.ahoraMs();
    });

    this.colaPeticionesRed = ejecucionActual.catch(() => undefined);
    await ejecucionActual;

    return tarea();
  }

  private resolverUrlEndpoint(patronUrl: RegExp, rutaPorDefecto: string): string {
    const urlDeScripts = this.extraerUrlDeScripts(patronUrl);
    if (urlDeScripts.length > AdaptadorHttpSiu.ESPERA_CERO_MS) {
      return urlDeScripts;
    }

    return `${this.obtenerOrigen()}${rutaPorDefecto}`;
  }

  private extraerUrlDeScripts(patronUrl: RegExp): string {
    const coincidencia = patronUrl.exec(this.obtenerHtmlDocumento());
    if (!coincidencia) {
      return AdaptadorHttpSiu.TEXTO_VACIO;
    }

    return coincidencia[AdaptadorHttpSiu.INDICE_PRIMER_GRUPO].replace(
      AdaptadorHttpSiu.PATRON_BARRAS_ESCAPADAS,
      AdaptadorHttpSiu.BARRA_SIMPLE,
    );
  }

  private estaEnProtocoloLocal(): boolean {
    return this.obtenerProtocolo() === AdaptadorHttpSiu.PROTOCOLO_ARCHIVO;
  }

  private static resolverFetchPorDefecto(): FuncionFetchSiu | null {
    if (typeof fetch === "function") {
      return (url: string, opciones: RequestInit) => fetch(url, opciones);
    }

    return null;
  }

  private static obtenerHtmlDocumentoPorDefecto(): string {
    if (typeof document !== "undefined" && document.documentElement) {
      return document.documentElement.innerHTML;
    }

    return AdaptadorHttpSiu.TEXTO_VACIO;
  }

  private static obtenerOrigenPorDefecto(): string {
    if (typeof window !== "undefined" && window.location) {
      return window.location.origin;
    }

    return AdaptadorHttpSiu.TEXTO_VACIO;
  }

  private static obtenerProtocoloPorDefecto(): string {
    if (typeof window !== "undefined" && window.location) {
      return window.location.protocol;
    }

    return AdaptadorHttpSiu.PROTOCOLO_ARCHIVO;
  }

  private static esperarPorDefecto(ms: number): Promise<void> {
    return new Promise((resolver) => setTimeout(resolver, ms));
  }
}

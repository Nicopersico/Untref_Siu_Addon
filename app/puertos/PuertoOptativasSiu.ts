export interface PuertoOptativasSiu {
  obtenerHtmlOptativasPorElemento(idElemento: string): Promise<string>;
  obtenerHtmlCorrelativasPorElemento?(
    idElemento: string,
    idElementoPadre?: string,
  ): Promise<string>;
}

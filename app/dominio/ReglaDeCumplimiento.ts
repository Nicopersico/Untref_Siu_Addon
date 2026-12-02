import { Materia } from "./Materia";

export class ReglaDeCumplimiento {
  private static readonly CANTIDAD_NO_REQUERIDA = 0;
  private static readonly ESTADO_CUMPLIDO = "Cumplido";
  private static readonly ESTADO_EN_PROGRESO = "En progreso";
  private static readonly ESTADO_PENDIENTE = "Pendiente";
  private static readonly MENSAJE_CANTIDAD_NEGATIVA =
    "La cantidad requerida en una regla de cumplimiento no puede ser negativa";

  private readonly cantidadRequerida: number;

  constructor(
    cantidadRequerida: number = ReglaDeCumplimiento.CANTIDAD_NO_REQUERIDA,
  ) {
    if (cantidadRequerida < ReglaDeCumplimiento.CANTIDAD_NO_REQUERIDA) {
      throw new Error(ReglaDeCumplimiento.MENSAJE_CANTIDAD_NEGATIVA);
    }

    this.cantidadRequerida = cantidadRequerida;
  }

  public obtenerCantidadRequerida(): number {
    return this.cantidadRequerida;
  }

  public estaDefinida(): boolean {
    return this.cantidadRequerida > ReglaDeCumplimiento.CANTIDAD_NO_REQUERIDA;
  }

  public contabilizarAprobadas(
    aprobadas: ReadonlyArray<Materia>,
  ): ReadonlyArray<Materia> {
    if (!this.estaDefinida()) {
      return [...aprobadas];
    }

    return aprobadas.slice(
      ReglaDeCumplimiento.CANTIDAD_NO_REQUERIDA,
      this.cantidadRequerida,
    );
  }

  public contabilizarRegularizadas(
    regularizadas: ReadonlyArray<Materia>,
    cantidadAprobadasContadas: number,
  ): ReadonlyArray<Materia> {
    if (!this.estaDefinida()) {
      return [...regularizadas];
    }

    const cupoRestante = this.calcularCupoRestante(cantidadAprobadasContadas);
    return regularizadas.slice(
      ReglaDeCumplimiento.CANTIDAD_NO_REQUERIDA,
      cupoRestante,
    );
  }

  public obtenerEstadoCumplimiento(
    aprobadasContadas: number,
    regularizadasContadas: number,
  ): string {
    const etiqueta = this.determinarEtiquetaEstado(
      aprobadasContadas,
      regularizadasContadas,
    );

    return `${etiqueta} (${aprobadasContadas}/${this.cantidadRequerida})`;
  }

  private calcularCupoRestante(cantidadAprobadasContadas: number): number {
    return Math.max(
      ReglaDeCumplimiento.CANTIDAD_NO_REQUERIDA,
      this.cantidadRequerida - cantidadAprobadasContadas,
    );
  }

  private determinarEtiquetaEstado(
    aprobadasContadas: number,
    regularizadasContadas: number,
  ): string {
    if (this.estaDefinida() && aprobadasContadas >= this.cantidadRequerida) {
      return ReglaDeCumplimiento.ESTADO_CUMPLIDO;
    }

    if (
      aprobadasContadas + regularizadasContadas >
      ReglaDeCumplimiento.CANTIDAD_NO_REQUERIDA
    ) {
      return ReglaDeCumplimiento.ESTADO_EN_PROGRESO;
    }

    return ReglaDeCumplimiento.ESTADO_PENDIENTE;
  }
}

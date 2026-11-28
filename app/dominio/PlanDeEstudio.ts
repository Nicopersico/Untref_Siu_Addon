import { Materia } from "./Materia";

export class PlanDeEstudio {
  private static readonly NOMBRE_POR_DEFECTO = "";
  private static readonly CANTIDAD_NO_REQUERIDA = 0;
  private static readonly PORCENTAJE_CIEN = 100;
  private static readonly FACTOR_REDONDEO_DECIMAL = 10;
  private static readonly ESTADO_CUMPLIDO = "Cumplido";
  private static readonly ESTADO_EN_PROGRESO = "En progreso";
  private static readonly ESTADO_PENDIENTE = "Pendiente";
  private static readonly PREFIJO_APROBADAS = "APROBADAS:";
  private static readonly PREFIJO_REGULARIZADAS = "REGULARIZADAS:";

  private readonly materias: ReadonlyArray<Materia>;
  private readonly agrupamientos: ReadonlyArray<PlanDeEstudio>;
  private readonly nombre: string;
  private readonly cantidadRequerida: number;

  constructor(
    materias: ReadonlyArray<Materia>,
    agrupamientos: ReadonlyArray<PlanDeEstudio> = [],
    nombre: string = PlanDeEstudio.NOMBRE_POR_DEFECTO,
    cantidadRequerida: number = PlanDeEstudio.CANTIDAD_NO_REQUERIDA,
  ) {
    this.materias = [...materias];
    this.agrupamientos = [...agrupamientos];
    this.nombre = nombre;
    this.cantidadRequerida = cantidadRequerida;
  }

  public obtenerNombre(): string {
    return this.nombre;
  }

  public obtenerMaterias(): ReadonlyArray<Materia> {
    return [...this.materias];
  }

  public obtenerAgrupamientos(): ReadonlyArray<PlanDeEstudio> {
    return [...this.agrupamientos];
  }

  public obtenerCantidadRequerida(): number {
    return this.cantidadRequerida;
  }

  public ordenar(): PlanDeEstudio {
    const materiasOrdenadas = this.ordenarMaterias();
    const agrupamientosOrdenados = this.ordenarAgrupamientos();

    return new PlanDeEstudio(
      materiasOrdenadas,
      agrupamientosOrdenados,
      this.nombre,
      this.cantidadRequerida,
    );
  }

  public obtenerMateriasAprobadas(): ReadonlyArray<Materia> {
    const aprobadasDirectas = this.filtrarAprobadasDirectas();
    const aprobadasAgrupamientos = this.agrupamientos.flatMap((agrupamiento) =>
      agrupamiento.obtenerMateriasAprobadasContabilizadas(),
    );

    return [...aprobadasDirectas, ...aprobadasAgrupamientos];
  }

  public obtenerMateriasRegularizadas(): ReadonlyArray<Materia> {
    const regularizadasDirectas = this.filtrarRegularizadasDirectas();
    const regularizadasAgrupamientos = this.agrupamientos.flatMap(
      (agrupamiento) =>
        agrupamiento.obtenerMateriasRegularizadasContabilizadas(),
    );

    return [...regularizadasDirectas, ...regularizadasAgrupamientos];
  }

  public obtenerCantidadAprobadasContabilizadas(): number {
    return this.obtenerMateriasAprobadasContabilizadas().length;
  }

  public obtenerCantidadRegularizadasContabilizadas(): number {
    return this.obtenerMateriasRegularizadasContabilizadas().length;
  }

  public obtenerTotalMateriasRequeridasEnPlan(): number {
    const totalObligatorias = this.materias.length;
    const totalRequeridasEnAgrupamientos = this.agrupamientos.reduce(
      (acumulado, agrupamiento) =>
        acumulado + agrupamiento.obtenerCantidadRequerida(),
      PlanDeEstudio.CANTIDAD_NO_REQUERIDA,
    );

    return totalObligatorias + totalRequeridasEnAgrupamientos;
  }

  public obtenerEstadoCumplimiento(): string {
    const aprobadasContadas = this.obtenerCantidadAprobadasContabilizadas();
    const regularizadasContadas =
      this.obtenerCantidadRegularizadasContabilizadas();
    const estadoTexto = this.determinarEtiquetaEstado(
      aprobadasContadas,
      regularizadasContadas,
    );

    return `${estadoTexto} (${aprobadasContadas}/${this.cantidadRequerida})`;
  }

  public obtenerResumenAprobadas(): string {
    const aprobadas = this.obtenerMateriasAprobadas().length;
    const total = this.obtenerTotalMateriasRequeridasEnPlan();
    const porcentaje = this.formatearPorcentaje(aprobadas, total);

    return `${PlanDeEstudio.PREFIJO_APROBADAS} ${aprobadas} de ${total} (${porcentaje}%)`;
  }

  public obtenerResumenRegularizadas(): string {
    const aprobadas = this.obtenerMateriasAprobadas().length;
    const regularizadas = this.obtenerMateriasRegularizadas().length;
    const total = this.obtenerTotalMateriasRequeridasEnPlan();
    const porcentaje = this.formatearPorcentaje(
      aprobadas + regularizadas,
      total,
    );

    return `${PlanDeEstudio.PREFIJO_REGULARIZADAS} ${regularizadas} de ${total} (${porcentaje}%)`;
  }

  public buscarAgrupamientoPorNombre(
    nombreBuscado: string,
  ): PlanDeEstudio | undefined {
    return this.agrupamientos.find(
      (agrupamiento) => agrupamiento.obtenerNombre() === nombreBuscado,
    );
  }

  private obtenerMateriasAprobadasContabilizadas(): ReadonlyArray<Materia> {
    const aprobadas = this.filtrarAprobadasDirectas();
    if (!this.tieneReglaDeCumplimiento()) {
      return aprobadas;
    }

    return aprobadas.slice(
      PlanDeEstudio.CANTIDAD_NO_REQUERIDA,
      this.cantidadRequerida,
    );
  }

  private obtenerMateriasRegularizadasContabilizadas(): ReadonlyArray<Materia> {
    const regularizadas = this.filtrarRegularizadasDirectas();
    if (!this.tieneReglaDeCumplimiento()) {
      return regularizadas;
    }

    const cupoRestante = Math.max(
      PlanDeEstudio.CANTIDAD_NO_REQUERIDA,
      this.cantidadRequerida - this.obtenerCantidadAprobadasContabilizadas(),
    );

    return regularizadas.slice(
      PlanDeEstudio.CANTIDAD_NO_REQUERIDA,
      cupoRestante,
    );
  }

  private tieneReglaDeCumplimiento(): boolean {
    return this.cantidadRequerida > PlanDeEstudio.CANTIDAD_NO_REQUERIDA;
  }

  private determinarEtiquetaEstado(
    aprobadasContadas: number,
    regularizadasContadas: number,
  ): string {
    if (
      this.tieneReglaDeCumplimiento() &&
      aprobadasContadas >= this.cantidadRequerida
    ) {
      return PlanDeEstudio.ESTADO_CUMPLIDO;
    }

    if (
      aprobadasContadas + regularizadasContadas >
      PlanDeEstudio.CANTIDAD_NO_REQUERIDA
    ) {
      return PlanDeEstudio.ESTADO_EN_PROGRESO;
    }

    return PlanDeEstudio.ESTADO_PENDIENTE;
  }

  private formatearPorcentaje(cantidad: number, total: number): string {
    if (total === PlanDeEstudio.CANTIDAD_NO_REQUERIDA) {
      return `${PlanDeEstudio.CANTIDAD_NO_REQUERIDA}`;
    }

    const porcentajeBruto =
      (cantidad / total) * PlanDeEstudio.PORCENTAJE_CIEN;
    const porcentajeRedondeado =
      Math.round(porcentajeBruto * PlanDeEstudio.FACTOR_REDONDEO_DECIMAL) /
      PlanDeEstudio.FACTOR_REDONDEO_DECIMAL;

    return `${porcentajeRedondeado}`;
  }

  private filtrarAprobadasDirectas(): ReadonlyArray<Materia> {
    return this.materias.filter((materia) => materia.estaAprobada());
  }

  private filtrarRegularizadasDirectas(): ReadonlyArray<Materia> {
    return this.materias.filter((materia) => materia.estaRegularizada());
  }

  private ordenarMaterias(): ReadonlyArray<Materia> {
    return [...this.materias].sort((primera, segunda) =>
      primera.compararCon(segunda),
    );
  }

  private ordenarAgrupamientos(): ReadonlyArray<PlanDeEstudio> {
    return this.agrupamientos.map((agrupamiento) => agrupamiento.ordenar());
  }
}

export enum EstadoMateria {
  APROBADA = "APROBADA",
  REGULARIZADA = "REGULARIZADA",
  EN_CURSO = "EN_CURSO",
  PENDIENTE = "PENDIENTE",
}

export class Materia {
  private static readonly IDIOMA_COMPARACION = "es";
  private static readonly SENSIBILIDAD_BASE = "base";
  private static readonly IGUALDAD_NUMERICA = 0;
  private static readonly ID_ELEMENTO_POR_DEFECTO = "";

  private readonly nombre: string;
  private readonly anio: number;
  private readonly cuatrimestre: number;
  private readonly estado: EstadoMateria;
  private readonly idElemento: string;
  private readonly correlativas: ReadonlyArray<Materia>;
  private readonly correlativasResueltas: boolean;

  constructor(
    nombre: string,
    anio: number,
    cuatrimestre: number,
    estado: EstadoMateria = EstadoMateria.PENDIENTE,
    idElemento: string = Materia.ID_ELEMENTO_POR_DEFECTO,
    correlativas: ReadonlyArray<Materia> = [],
    correlativasResueltas?: boolean,
  ) {
    this.nombre = nombre;
    this.anio = anio;
    this.cuatrimestre = cuatrimestre;
    this.estado = estado;
    this.idElemento = idElemento.trim();
    this.correlativas = [...correlativas];
    this.correlativasResueltas =
      correlativasResueltas ??
      (this.idElemento.length === Materia.IGUALDAD_NUMERICA ||
        this.correlativas.length > Materia.IGUALDAD_NUMERICA);
  }

  public obtenerNombre(): string {
    return this.nombre;
  }

  public obtenerAnio(): number {
    return this.anio;
  }

  public obtenerCuatrimestre(): number {
    return this.cuatrimestre;
  }

  public obtenerEstado(): EstadoMateria {
    return this.estado;
  }

  public obtenerIdElemento(): string {
    return this.idElemento;
  }

  public obtenerCorrelativas(): ReadonlyArray<Materia> {
    return [...this.correlativas];
  }

  public tieneCorrelativas(): boolean {
    return this.correlativas.length > Materia.IGUALDAD_NUMERICA;
  }

  public tieneCorrelativasConsultables(): boolean {
    return this.idElemento.length > Materia.IGUALDAD_NUMERICA;
  }

  public conCorrelativas(correlativas: ReadonlyArray<Materia>): Materia {
    return new Materia(
      this.nombre,
      this.anio,
      this.cuatrimestre,
      this.estado,
      this.idElemento,
      correlativas,
      true,
    );
  }

  public conEstado(estado: EstadoMateria): Materia {
    return new Materia(
      this.nombre,
      this.anio,
      this.cuatrimestre,
      estado,
      this.idElemento,
      this.correlativas,
      this.correlativasResueltas,
    );
  }

  public estaAprobada(): boolean {
    return this.estado === EstadoMateria.APROBADA;
  }

  public estaRegularizada(): boolean {
    return this.estado === EstadoMateria.REGULARIZADA;
  }

  public estaEnCurso(): boolean {
    return this.estado === EstadoMateria.EN_CURSO;
  }

  public estaDisponibleParaCursar(): boolean {
    if (this.estado !== EstadoMateria.PENDIENTE) {
      return false;
    }

    if (!this.correlativasResueltas) {
      return false;
    }

    return this.correlativasCumplidas(this.correlativas);
  }

  private correlativasCumplidas(
    correlativas: ReadonlyArray<Materia>,
  ): boolean {
    return correlativas.every(
      (correlativa) =>
        correlativa.estaAprobada() || correlativa.estaRegularizada(),
    );
  }

  public compararCon(otra: Materia): number {
    const diferenciaAnio = this.compararPorAnio(otra);
    if (diferenciaAnio !== Materia.IGUALDAD_NUMERICA) {
      return diferenciaAnio;
    }

    const diferenciaCuatrimestre = this.compararPorCuatrimestre(otra);
    if (diferenciaCuatrimestre !== Materia.IGUALDAD_NUMERICA) {
      return diferenciaCuatrimestre;
    }

    return this.compararPorNombre(otra);
  }

  private compararPorAnio(otra: Materia): number {
    return this.anio - otra.anio;
  }

  private compararPorCuatrimestre(otra: Materia): number {
    return this.cuatrimestre - otra.cuatrimestre;
  }

  private compararPorNombre(otra: Materia): number {
    return this.nombre.localeCompare(otra.nombre, Materia.IDIOMA_COMPARACION, {
      sensitivity: Materia.SENSIBILIDAD_BASE,
    });
  }
}

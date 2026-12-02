export class Materia {
  private static readonly IDIOMA_COMPARACION = "es";
  private static readonly SENSIBILIDAD_BASE = "base";
  private static readonly IGUALDAD_NUMERICA = 0;
  private static readonly ORIGEN_POR_DEFECTO = "";
  private static readonly ID_ELEMENTO_POR_DEFECTO = "";
  private static readonly ORIGEN_EXAMEN = "Examen";
  private static readonly ORIGEN_PROMOCION = "Promocion";
  private static readonly ORIGEN_PROMOCION_CON_TILDE = "Promoción";
  private static readonly ORIGEN_EQUIVALENCIA = "Equivalencia";
  private static readonly ORIGEN_REGULARIDAD = "Regularidad";
  private static readonly ORIGEN_EN_CURSO = "EnCurso";

  private readonly nombre: string;
  private readonly anio: number;
  private readonly cuatrimestre: number;
  private readonly origen: string;
  private readonly idElemento: string;
  private readonly correlativas: ReadonlyArray<Materia>;
  private readonly correlativasResueltas: boolean;

  constructor(
    nombre: string,
    anio: number,
    cuatrimestre: number,
    origen: string = Materia.ORIGEN_POR_DEFECTO,
    idElemento: string = Materia.ID_ELEMENTO_POR_DEFECTO,
    correlativas: ReadonlyArray<Materia> = [],
    correlativasResueltas?: boolean,
  ) {
    this.nombre = nombre;
    this.anio = anio;
    this.cuatrimestre = cuatrimestre;
    this.origen = origen.trim();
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

  public obtenerOrigen(): string {
    return this.origen;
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
      this.origen,
      this.idElemento,
      correlativas,
      true,
    );
  }

  public estaAprobada(): boolean {
    return (
      this.esOrigenExamen() ||
      this.esOrigenPromocion() ||
      this.esOrigenEquivalencia()
    );
  }

  public estaRegularizada(): boolean {
    return this.origen === Materia.ORIGEN_REGULARIDAD;
  }

  public estaEnCurso(): boolean {
    return this.origen === Materia.ORIGEN_EN_CURSO;
  }

  public estaDisponibleParaCursar(
    correlativasEvaluadas: ReadonlyArray<Materia> = this.correlativas,
    correlativasConsultadas: boolean = this.correlativasResueltas,
  ): boolean {
    if (this.estaAprobada() || this.estaRegularizada() || this.estaEnCurso()) {
      return false;
    }

    if (this.idElemento.length === Materia.IGUALDAD_NUMERICA) {
      return this.correlativasCumplidas(correlativasEvaluadas);
    }

    if (correlativasEvaluadas.length === Materia.IGUALDAD_NUMERICA) {
      return correlativasConsultadas;
    }

    return this.correlativasCumplidas(correlativasEvaluadas);
  }

  private correlativasCumplidas(
    correlativas: ReadonlyArray<Materia>,
  ): boolean {
    return correlativas.every(
      (correlativa) =>
        correlativa.estaAprobada() || correlativa.estaRegularizada(),
    );
  }

  private esOrigenExamen(): boolean {
    return this.origen === Materia.ORIGEN_EXAMEN;
  }

  private esOrigenPromocion(): boolean {
    return (
      this.origen === Materia.ORIGEN_PROMOCION ||
      this.origen === Materia.ORIGEN_PROMOCION_CON_TILDE
    );
  }

  private esOrigenEquivalencia(): boolean {
    return this.origen === Materia.ORIGEN_EQUIVALENCIA;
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

export class Materia {
  private static readonly IDIOMA_COMPARACION = "es";
  private static readonly SENSIBILIDAD_BASE = "base";
  private static readonly ANIO_GENERICO = 0;
  private static readonly CUATRIMESTRE_GENERICO = 0;

  private readonly nombre: string;
  private readonly anio: number;
  private readonly cuatrimestre: number;
  private readonly submaterias: ReadonlyArray<Materia>;

  constructor(
    nombre: string,
    anio: number,
    cuatrimestre: number,
    submaterias: ReadonlyArray<Materia> = [],
  ) {
    this.nombre = nombre;
    this.anio = anio;
    this.cuatrimestre = cuatrimestre;
    this.submaterias = [...submaterias];
  }

  public static crearAgrupadora(
    nombre: string,
    submaterias: ReadonlyArray<Materia>,
  ): Materia {
    return new Materia(
      nombre,
      Materia.ANIO_GENERICO,
      Materia.CUATRIMESTRE_GENERICO,
      submaterias,
    );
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

  public obtenerSubmaterias(): ReadonlyArray<Materia> {
    return [...this.submaterias];
  }

  public tieneSubmaterias(): boolean {
    return this.submaterias.length > 0;
  }

  public ordenarSubmaterias(): Materia {
    if (!this.tieneSubmaterias()) {
      return this;
    }

    const submateriasOrdenadas = [...this.submaterias]
      .map((submateria) => submateria.ordenarSubmaterias())
      .sort((primera, segunda) => primera.compararCon(segunda));

    return new Materia(
      this.nombre,
      this.anio,
      this.cuatrimestre,
      submateriasOrdenadas,
    );
  }

  public compararCon(otra: Materia): number {
    if (this.anio !== otra.anio) {
      return this.anio - otra.anio;
    }

    if (this.cuatrimestre !== otra.cuatrimestre) {
      return this.cuatrimestre - otra.cuatrimestre;
    }

    return this.nombre.localeCompare(otra.nombre, Materia.IDIOMA_COMPARACION, {
      sensitivity: Materia.SENSIBILIDAD_BASE,
    });
  }
}

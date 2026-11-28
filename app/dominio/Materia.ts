export class Materia {
  private static readonly IDIOMA_COMPARACION = "es";
  private static readonly SENSIBILIDAD_BASE = "base";
  private static readonly IGUALDAD_NUMERICA = 0;
  private static readonly ORIGEN_POR_DEFECTO = "";
  private static readonly ORIGEN_EXAMEN = "Examen";
  private static readonly ORIGEN_REGULARIDAD = "Regularidad";

  private readonly nombre: string;
  private readonly anio: number;
  private readonly cuatrimestre: number;
  private readonly origen: string;

  constructor(
    nombre: string,
    anio: number,
    cuatrimestre: number,
    origen: string = Materia.ORIGEN_POR_DEFECTO,
  ) {
    this.nombre = nombre;
    this.anio = anio;
    this.cuatrimestre = cuatrimestre;
    this.origen = origen.trim();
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

  public estaAprobada(): boolean {
    return this.origen === Materia.ORIGEN_EXAMEN;
  }

  public estaRegularizada(): boolean {
    return this.origen === Materia.ORIGEN_REGULARIDAD;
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

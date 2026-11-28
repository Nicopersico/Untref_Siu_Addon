export class Materia {
  private static readonly IDIOMA_COMPARACION = "es";
  private static readonly SENSIBILIDAD_BASE = "base";
  private static readonly IGUALDAD_NUMERICA = 0;

  private readonly nombre: string;
  private readonly anio: number;
  private readonly cuatrimestre: number;

  constructor(nombre: string, anio: number, cuatrimestre: number) {
    this.nombre = nombre;
    this.anio = anio;
    this.cuatrimestre = cuatrimestre;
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

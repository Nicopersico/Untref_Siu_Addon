export class Materia {
  private static readonly IDIOMA_COMPARACION = "es";
  private static readonly SENSIBILIDAD_BASE = "base";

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

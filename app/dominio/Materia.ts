export class Materia {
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
}

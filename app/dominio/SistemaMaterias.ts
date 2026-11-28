import { Materia } from "./Materia";

export class SistemaMaterias {
  private static readonly NOMBRE_POR_DEFECTO = "";

  private readonly materias: ReadonlyArray<Materia>;
  private readonly nombre: string;

  constructor(
    materias: ReadonlyArray<Materia>,
    nombre: string = SistemaMaterias.NOMBRE_POR_DEFECTO,
  ) {
    this.materias = [...materias];
    this.nombre = nombre;
  }

  public obtenerNombre(): string {
    return this.nombre;
  }

  public obtenerMaterias(): ReadonlyArray<Materia> {
    return [...this.materias];
  }

  public ordenar(): SistemaMaterias {
    const materiasOrdenadas = [...this.materias].sort((primera, segunda) =>
      primera.compararCon(segunda),
    );

    return new SistemaMaterias(materiasOrdenadas, this.nombre);
  }
}

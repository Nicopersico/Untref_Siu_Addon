import { Materia } from "./Materia";

export class Acordeon {
  private readonly nombre: string;
  private readonly materias: ReadonlyArray<Materia>;

  constructor(nombre: string, materias: ReadonlyArray<Materia>) {
    this.nombre = nombre;
    this.materias = [...materias];
  }

  public obtenerNombre(): string {
    return this.nombre;
  }

  public obtenerMaterias(): ReadonlyArray<Materia> {
    return [...this.materias];
  }

  public ordenarMaterias(): Acordeon {
    const materiasOrdenadas = [...this.materias].sort((primera, segunda) =>
      primera.compararCon(segunda),
    );
    return new Acordeon(this.nombre, materiasOrdenadas);
  }
}

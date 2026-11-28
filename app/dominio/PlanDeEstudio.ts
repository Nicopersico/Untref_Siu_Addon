import { Materia } from "./Materia";

export class PlanDeEstudio {
  private static readonly NOMBRE_POR_DEFECTO = "";

  private readonly materias: ReadonlyArray<Materia>;
  private readonly agrupamientos: ReadonlyArray<PlanDeEstudio>;
  private readonly nombre: string;

  constructor(
    materias: ReadonlyArray<Materia>,
    agrupamientos: ReadonlyArray<PlanDeEstudio> = [],
    nombre: string = PlanDeEstudio.NOMBRE_POR_DEFECTO,
  ) {
    this.materias = [...materias];
    this.agrupamientos = [...agrupamientos];
    this.nombre = nombre;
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

  public ordenar(): PlanDeEstudio {
    const materiasOrdenadas = this.ordenarMaterias();
    const agrupamientosOrdenados = this.ordenarAgrupamientos();

    return new PlanDeEstudio(
      materiasOrdenadas,
      agrupamientosOrdenados,
      this.nombre,
    );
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

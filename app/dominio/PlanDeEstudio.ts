import { Acordeon } from "./Acordeon";
import { Materia } from "./Materia";

export class PlanDeEstudio {
  private readonly materias: ReadonlyArray<Materia>;
  private readonly acordeones: ReadonlyArray<Acordeon>;

  constructor(
    materias: ReadonlyArray<Materia>,
    acordeones: ReadonlyArray<Acordeon> = [],
  ) {
    this.materias = [...materias];
    this.acordeones = [...acordeones];
  }

  public obtenerMaterias(): ReadonlyArray<Materia> {
    return [...this.materias];
  }

  public obtenerAcordeones(): ReadonlyArray<Acordeon> {
    return [...this.acordeones];
  }

  public ordenar(): PlanDeEstudio {
    const materiasOrdenadas = [...this.materias].sort((primera, segunda) =>
      primera.compararCon(segunda),
    );
    const acordeonesOrdenados = this.acordeones.map((acordeon) =>
      acordeon.ordenarMaterias(),
    );

    return new PlanDeEstudio(materiasOrdenadas, acordeonesOrdenados);
  }
}

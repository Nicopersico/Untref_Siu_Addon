import { Materia } from "./Materia";

export class PlanDeEstudio {
  private readonly materias: ReadonlyArray<Materia>;

  constructor(materias: ReadonlyArray<Materia>) {
    this.materias = [...materias];
  }

  public obtenerMaterias(): ReadonlyArray<Materia> {
    return [...this.materias];
  }

  public ordenar(): PlanDeEstudio {
    const materiasAgrupadoras = this.materias
      .filter((materia) => materia.tieneSubmaterias())
      .map((materia) => materia.ordenarSubmaterias());

    const materiasDirectasOrdenadas = this.materias
      .filter((materia) => !materia.tieneSubmaterias())
      .sort((primera, segunda) => primera.compararCon(segunda));

    return new PlanDeEstudio([
      ...materiasAgrupadoras,
      ...materiasDirectasOrdenadas,
    ]);
  }
}

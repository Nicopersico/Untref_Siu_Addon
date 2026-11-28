import { Materia } from "./Materia";
import { SistemaMaterias } from "./SistemaMaterias";

export class PlanDeEstudio {
  private readonly sistemaPrincipal: SistemaMaterias;
  private readonly subsistemas: ReadonlyArray<SistemaMaterias>;

  constructor(
    materias: ReadonlyArray<Materia>,
    subsistemas: ReadonlyArray<SistemaMaterias> = [],
  ) {
    this.sistemaPrincipal = new SistemaMaterias(materias);
    this.subsistemas = [...subsistemas];
  }

  public obtenerMaterias(): ReadonlyArray<Materia> {
    return this.sistemaPrincipal.obtenerMaterias();
  }

  public obtenerSubsistemas(): ReadonlyArray<SistemaMaterias> {
    return [...this.subsistemas];
  }

  public ordenar(): PlanDeEstudio {
    const sistemaPrincipalOrdenado = this.sistemaPrincipal.ordenar();
    const subsistemasOrdenados = this.subsistemas.map((subsistema) =>
      subsistema.ordenar(),
    );

    return new PlanDeEstudio(
      sistemaPrincipalOrdenado.obtenerMaterias(),
      subsistemasOrdenados,
    );
  }
}

import { Materia } from "./dominio/Materia";
import { PlanDeEstudio } from "./dominio/PlanDeEstudio";
import { PuertoPlanDeEstudio } from "./puertos/PuertoPlanDeEstudio";
import { RepositorioCorrelativas } from "./puertos/RepositorioCorrelativas";

export class Programa {
  private readonly puertoPlanDeEstudio: PuertoPlanDeEstudio;
  private readonly repositorioCorrelativas: RepositorioCorrelativas;

  constructor(
    puertoPlanDeEstudio: PuertoPlanDeEstudio,
    repositorioCorrelativas: RepositorioCorrelativas = Programa.crearRepositorioPorDefecto(),
  ) {
    this.puertoPlanDeEstudio = puertoPlanDeEstudio;
    this.repositorioCorrelativas = repositorioCorrelativas;
  }

  public async consultarPlanDeEstudio(
    htmlPagina: string,
  ): Promise<PlanDeEstudio> {
    const planOriginal =
      await this.puertoPlanDeEstudio.obtenerPlanDesdeHtml(htmlPagina);
    return planOriginal.ordenar();
  }

  public async consultarCorrelativasDeMateria(
    plan: PlanDeEstudio,
    nombreMateria: string,
  ): Promise<ReadonlyArray<Materia>> {
    const materia = plan.buscarMateriaPorNombre(nombreMateria);
    if (!materia) {
      return [];
    }

    const claveMateria = materia.obtenerNombre();
    const guardadas =
      this.repositorioCorrelativas.buscarPorMateria(claveMateria);
    if (guardadas !== null) {
      return plan.sincronizarEstadoCorrelativas(guardadas);
    }

    const correlativasCrudas =
      await this.obtenerCorrelativasDesdePuerto(materia);
    this.repositorioCorrelativas.guardar(claveMateria, correlativasCrudas);

    return plan.sincronizarEstadoCorrelativas(correlativasCrudas);
  }

  public obtenerCorrelativasGuardadas(
    plan: PlanDeEstudio,
    nombreMateria: string,
  ): ReadonlyArray<Materia> {
    const materia = plan.buscarMateriaPorNombre(nombreMateria);
    if (!materia) {
      return [];
    }

    const guardadas = this.repositorioCorrelativas.buscarPorMateria(
      materia.obtenerNombre(),
    );
    if (guardadas === null) {
      return materia.obtenerCorrelativas();
    }

    return plan.sincronizarEstadoCorrelativas(guardadas);
  }

  private async obtenerCorrelativasDesdePuerto(
    materia: Materia,
  ): Promise<ReadonlyArray<Materia>> {
    if (this.puertoPlanDeEstudio.obtenerCorrelativasDeMateria) {
      return this.puertoPlanDeEstudio.obtenerCorrelativasDeMateria(materia);
    }

    return materia.obtenerCorrelativas();
  }

  private static crearRepositorioPorDefecto(): RepositorioCorrelativas {
    const mapa = new Map<string, ReadonlyArray<Materia>>();
    return {
      buscarPorMateria: (nombreMateria: string) =>
        mapa.get(nombreMateria) ?? null,
      guardar: (
        nombreMateria: string,
        correlativas: ReadonlyArray<Materia>,
      ) => {
        mapa.set(nombreMateria, [...correlativas]);
      },
    };
  }
}

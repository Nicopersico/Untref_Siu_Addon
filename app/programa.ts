import { Materia } from "./dominio/Materia";
import { PlanDeEstudio } from "./dominio/PlanDeEstudio";
import { PuertoPlanDeEstudio } from "./puertos/PuertoPlanDeEstudio";
import { RepositorioCorrelativas } from "./puertos/RepositorioCorrelativas";

export class Programa {
  private static readonly INDICE_INICIAL_PROGRESO = 1;

  private readonly puertoPlanDeEstudio: PuertoPlanDeEstudio;
  private readonly repositorioCorrelativas: RepositorioCorrelativas;

  constructor(
    puertoPlanDeEstudio: PuertoPlanDeEstudio,
    repositorioCorrelativas: RepositorioCorrelativas,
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

  public async cargarCorrelativasDelPlan(
    plan: PlanDeEstudio,
    alAvanzar?: (completadas: number, total: number) => void,
  ): Promise<PlanDeEstudio> {
    const materiasConsultables =
      plan.obtenerMateriasConCorrelativasConsultables();
    const total = materiasConsultables.length;
    const correlativasPorMateria = new Map<string, ReadonlyArray<Materia>>();

    for (let indice = 0; indice < total; indice++) {
      const materia = materiasConsultables[indice];
      const correlativas = await this.consultarCorrelativasDeMateria(
        plan,
        materia.obtenerNombre(),
      );
      correlativasPorMateria.set(materia.obtenerNombre(), correlativas);
      alAvanzar?.(indice + Programa.INDICE_INICIAL_PROGRESO, total);
    }

    return plan.conCorrelativasPorMateria(correlativasPorMateria);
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
}

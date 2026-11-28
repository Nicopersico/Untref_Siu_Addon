import { Materia } from "./dominio/Materia";
import { PlanDeEstudio } from "./dominio/PlanDeEstudio";
import { PuertoPlanDeEstudio } from "./puertos/PuertoPlanDeEstudio";

export class Programa {
  private readonly puertoPlanDeEstudio: PuertoPlanDeEstudio;
  private readonly cacheCorrelativas: Map<string, ReadonlyArray<Materia>> =
    new Map();

  constructor(puertoPlanDeEstudio: PuertoPlanDeEstudio) {
    this.puertoPlanDeEstudio = puertoPlanDeEstudio;
  }

  public async consultarPlanDeEstudio(htmlPagina: string): Promise<PlanDeEstudio> {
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

    const claveCache = materia.obtenerNombre();
    const enCache = this.cacheCorrelativas.get(claveCache);
    if (enCache !== undefined) {
      return enCache;
    }

    const correlativasCrudas = this.puertoPlanDeEstudio
      .obtenerCorrelativasDeMateria
      ? await this.puertoPlanDeEstudio.obtenerCorrelativasDeMateria(materia)
      : materia.obtenerCorrelativas();

    const correlativasSincronizadas =
      plan.sincronizarEstadoCorrelativas(correlativasCrudas);
    this.cacheCorrelativas.set(claveCache, correlativasSincronizadas);

    return correlativasSincronizadas;
  }
}

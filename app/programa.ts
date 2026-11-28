import { PlanDeEstudio } from "./dominio/PlanDeEstudio";
import { PuertoPlanDeEstudio } from "./puertos/PuertoPlanDeEstudio";

export class Programa {
  private readonly puertoPlanDeEstudio: PuertoPlanDeEstudio;

  constructor(puertoPlanDeEstudio: PuertoPlanDeEstudio) {
    this.puertoPlanDeEstudio = puertoPlanDeEstudio;
  }

  public async consultarPlanDeEstudio(htmlPagina: string): Promise<PlanDeEstudio> {
    const planOriginal =
      await this.puertoPlanDeEstudio.obtenerPlanDesdeHtml(htmlPagina);
    return planOriginal.ordenar();
  }
}

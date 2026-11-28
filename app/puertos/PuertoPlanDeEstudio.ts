import { PlanDeEstudio } from "../dominio/PlanDeEstudio";

export interface PuertoPlanDeEstudio {
  obtenerPlanDesdeHtml(htmlPagina: string): Promise<PlanDeEstudio>;
}

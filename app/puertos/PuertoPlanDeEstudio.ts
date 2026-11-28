import { Materia } from "../dominio/Materia";
import { PlanDeEstudio } from "../dominio/PlanDeEstudio";

export interface PuertoPlanDeEstudio {
  obtenerPlanDesdeHtml(htmlPagina: string): Promise<PlanDeEstudio>;
  obtenerCorrelativasDeMateria?(materia: Materia): Promise<ReadonlyArray<Materia>>;
}

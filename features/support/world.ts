import { setWorldConstructor, World } from "@cucumber/cucumber";
import { PlanDeEstudio } from "../../app/dominio/PlanDeEstudio";

export interface ConfiguracionGrupoMuestra {
  nombre: string;
  regla: string;
  disponibles: number;
  aprobadas: number;
  regularizadas: number;
}

export class MundoPlanEstudio extends World {
  public sesionIniciada = false;
  public seccionActual = "";
  public endpointActual = "";
  public htmlPagina = "";
  public respuestasOptativas: Record<string, string> = {};
  public elementosOptativasSolicitados: string[] = [];
  public planOriginal: PlanDeEstudio | null = null;
  public planConsultado: PlanDeEstudio | null = null;
  public errorProducido: Error | null = null;

  public cantidadObligatorias = 0;
  public obligatoriasAprobadas = 0;
  public obligatoriasRegularizadas = 0;
  public gruposConfigurados: Map<string, ConfiguracionGrupoMuestra> = new Map();
}

setWorldConstructor(MundoPlanEstudio);

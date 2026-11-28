import { setWorldConstructor, World } from "@cucumber/cucumber";
import { Materia } from "../../app/dominio/Materia";
import { PlanDeEstudio } from "../../app/dominio/PlanDeEstudio";
import { Programa } from "../../app/programa";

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
  public respuestasCorrelativas: Record<string, string> = {};
  public elementosOptativasSolicitados: string[] = [];
  public peticionesCorrelativasServidor = 0;
  public programaActual: Programa | null = null;
  public correlativasConsultadas: ReadonlyArray<Materia> = [];
  public planOriginal: PlanDeEstudio | null = null;
  public planConsultado: PlanDeEstudio | null = null;
  public errorProducido: Error | null = null;

  public cantidadObligatorias = 0;
  public obligatoriasAprobadas = 0;
  public obligatoriasRegularizadas = 0;
  public gruposConfigurados: Map<string, ConfiguracionGrupoMuestra> = new Map();
}

setWorldConstructor(MundoPlanEstudio);

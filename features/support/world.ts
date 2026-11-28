import { setWorldConstructor, World } from "@cucumber/cucumber";
import { PlanDeEstudio } from "../../app/dominio/PlanDeEstudio";

export class MundoPlanEstudio extends World {
  public sesionIniciada = false;
  public seccionActual = "";
  public endpointActual = "";
  public htmlPagina = "";
  public respuestasOptativas: Record<string, string> = {};
  public planOriginal: PlanDeEstudio | null = null;
  public planConsultado: PlanDeEstudio | null = null;
  public errorProducido: Error | null = null;
}

setWorldConstructor(MundoPlanEstudio);

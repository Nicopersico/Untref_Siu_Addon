import { AdaptadorDomSiu } from "./adaptadores/AdaptadorDomSiu";
import { AdaptadorHttpSiu } from "./adaptadores/AdaptadorHttpSiu";
import { AdaptadorPlanDeEstudioSiu } from "./adaptadores/AdaptadorPlanDeEstudioSiu";
import { RepositorioCorrelativasLocalStorage } from "./adaptadores/RepositorioCorrelativasLocalStorage";
import { ControladorExtensionChrome } from "./controladores/ControladorExtensionChrome";
import { Programa } from "./programa";

const SELECTOR_CONTENEDOR_PLAN = "#info_plan";

function obtenerContenedorPlan(): HTMLElement | null {
  return (
    document.querySelector<HTMLElement>(SELECTOR_CONTENEDOR_PLAN) ??
    document.body
  );
}

if (typeof window !== "undefined" && typeof document !== "undefined") {
  const adaptadorHttp = new AdaptadorHttpSiu();
  const adaptadorDom = new AdaptadorDomSiu(adaptadorHttp, obtenerContenedorPlan);
  const adaptadorPlan = new AdaptadorPlanDeEstudioSiu(adaptadorDom);
  const repositorioCorrelativas = new RepositorioCorrelativasLocalStorage();
  const programa = new Programa(adaptadorPlan, repositorioCorrelativas);
  const controlador = new ControladorExtensionChrome(programa, () =>
    adaptadorDom.habilitarPrecargaPorRed(),
  );
  controlador.iniciar();
}

import assert from "assert";
import { Given, Then, When } from "@cucumber/cucumber";
import { AdaptadorPlanDeEstudioSiu } from "../../app/adaptadores/AdaptadorPlanDeEstudioSiu";
import { Programa } from "../../app/programa";
import { ConfiguracionGrupoMuestra, MundoPlanEstudio } from "../support/world";

const ANIO_PRUEBA = 1;
const CUATRIMESTRE_PRUEBA = 1;
const ORIGEN_EXAMEN = "Examen";
const ORIGEN_REGULARIDAD = "Regularidad";
const ORIGEN_VACIO = "";
const REGLA_SIN_DEFINIR = "";
const PREFIJO_ID_ELEMENTO = "elem_";

function obtenerOCrearGrupo(
  mundo: MundoPlanEstudio,
  nombreGrupo: string,
): ConfiguracionGrupoMuestra {
  const existente = mundo.gruposConfigurados.get(nombreGrupo);
  if (existente) {
    return existente;
  }

  const nuevo: ConfiguracionGrupoMuestra = {
    nombre: nombreGrupo,
    regla: REGLA_SIN_DEFINIR,
    disponibles: 0,
    aprobadas: 0,
    regularizadas: 0,
  };
  mundo.gruposConfigurados.set(nombreGrupo, nuevo);
  return nuevo;
}

function construirFilaHtml(nombre: string, origen: string): string {
  return `<tr class="materia"><td>${nombre}</td><td>Materia</td><td>${ANIO_PRUEBA}</td><td>${CUATRIMESTRE_PRUEBA}er Cuatrimestre</td><td></td><td>${origen}</td></tr>`;
}

function construirHtmlPlanYMaterias(mundo: MundoPlanEstudio): {
  htmlPagina: string;
  respuestasOptativas: Record<string, string>;
} {
  const filasObligatorias: string[] = [];
  for (let i = 0; i < mundo.cantidadObligatorias; i++) {
    let origen = ORIGEN_VACIO;
    if (i < mundo.obligatoriasAprobadas) {
      origen = ORIGEN_EXAMEN;
    } else if (
      i <
      mundo.obligatoriasAprobadas + mundo.obligatoriasRegularizadas
    ) {
      origen = ORIGEN_REGULARIDAD;
    }
    filasObligatorias.push(
      construirFilaHtml(`Materia Obligatoria ${i + 1}`, origen),
    );
  }

  const acordeonesHtml: string[] = [];
  const respuestasOptativas: Record<string, string> = {};
  let indiceGrupo = 1;

  for (const grupo of mundo.gruposConfigurados.values()) {
    const idElemento = `${PREFIJO_ID_ELEMENTO}${indiceGrupo}`;
    indiceGrupo++;

    const bloqueRegla =
      grupo.regla.length > 0
        ? `<div><h3><b>Cumplimiento:</b> ${grupo.regla}</h3></div>`
        : "";

    acordeonesHtml.push(
      `<div class="accordion" data-elemento="${idElemento}"><div class="accordion-group"><div class="accordion-heading"><a class="accordion-toggle">${grupo.nombre}</a></div><div>${bloqueRegla}<div class="js-optativas"></div></div></div></div>`,
    );

    const totalMateriasGrupo = Math.max(
      grupo.disponibles,
      grupo.aprobadas + grupo.regularizadas,
    );
    const filasGrupo: string[] = [];
    for (let i = 0; i < totalMateriasGrupo; i++) {
      let origen = ORIGEN_VACIO;
      if (i < grupo.aprobadas) {
        origen = ORIGEN_EXAMEN;
      } else if (i < grupo.aprobadas + grupo.regularizadas) {
        origen = ORIGEN_REGULARIDAD;
      }
      filasGrupo.push(
        construirFilaHtml(`${grupo.nombre} - Materia ${i + 1}`, origen),
      );
    }

    respuestasOptativas[idElemento] =
      `<table class="table"><tbody>${filasGrupo.join("")}</tbody></table>`;
  }

  const contenido = `${acordeonesHtml.join("")}<table class="table" summary="Materias"><tbody>${filasObligatorias.join("")}</tbody></table>`;
  const payload = JSON.stringify({
    op: "plan_estudio",
    info: { id: "info_plan" },
    content: contenido,
  });

  return {
    htmlPagina: `<script type='text/javascript'>kernel.renderer.on_arrival(${payload});</script>`,
    respuestasOptativas,
  };
}

Given(
  "que el alumno ha iniciado sesión en el sistema",
  function (this: MundoPlanEstudio) {
    this.sesionIniciada = true;
    this.cantidadObligatorias = 0;
    this.obligatoriasAprobadas = 0;
    this.obligatoriasRegularizadas = 0;
    this.gruposConfigurados.clear();
  },
);

Given(
  "que el plan de estudios tiene {int} materias obligatorias",
  function (this: MundoPlanEstudio, cantidad: number) {
    this.cantidadObligatorias = cantidad;
  },
);

Given(
  "el accordion-group {string} tiene la regla de cumplimiento {string} con {int} materias disponibles",
  function (
    this: MundoPlanEstudio,
    nombreGrupo: string,
    regla: string,
    disponibles: number,
  ) {
    const grupo = obtenerOCrearGrupo(this, nombreGrupo);
    grupo.regla = regla;
    grupo.disponibles = disponibles;
  },
);

Given(
  "que el accordion-group {string} tiene la regla de cumplimiento {string}",
  function (this: MundoPlanEstudio, nombreGrupo: string, regla: string) {
    const grupo = obtenerOCrearGrupo(this, nombreGrupo);
    grupo.regla = regla;
  },
);

Given(
  "que el accordion-group {string} no tiene regla de cumplimiento definida",
  function (this: MundoPlanEstudio, nombreGrupo: string) {
    const grupo = obtenerOCrearGrupo(this, nombreGrupo);
    grupo.regla = REGLA_SIN_DEFINIR;
  },
);

Given(
  "el alumno tiene {int} materias obligatorias con origen {string} y {int} materia obligatoria con origen {string}",
  function (
    this: MundoPlanEstudio,
    cantidadAprobadas: number,
    origenPrimero: string,
    cantidadRegularizadas: number,
    origenSegundo: string,
  ) {
    if (origenPrimero === ORIGEN_EXAMEN) {
      this.obligatoriasAprobadas = cantidadAprobadas;
    }
    if (origenSegundo === ORIGEN_REGULARIDAD) {
      this.obligatoriasRegularizadas = cantidadRegularizadas;
    }
  },
);

Given(
  "el alumno tiene {int} materias con origen {string} en {string}",
  function (
    this: MundoPlanEstudio,
    cantidad: number,
    origen: string,
    nombreGrupo: string,
  ) {
    const grupo = obtenerOCrearGrupo(this, nombreGrupo);
    if (origen === ORIGEN_EXAMEN) {
      grupo.aprobadas = cantidad;
    } else if (origen === ORIGEN_REGULARIDAD) {
      grupo.regularizadas = cantidad;
    }
  },
);

Given(
  "el alumno tiene {int} materia con origen {string} en {string}",
  function (
    this: MundoPlanEstudio,
    cantidad: number,
    origen: string,
    nombreGrupo: string,
  ) {
    const grupo = obtenerOCrearGrupo(this, nombreGrupo);
    if (origen === ORIGEN_EXAMEN) {
      grupo.aprobadas = cantidad;
    } else if (origen === ORIGEN_REGULARIDAD) {
      grupo.regularizadas = cantidad;
    }
  },
);

Given(
  "el alumno tiene {int} materias con origen {string} y {int} materias con origen {string} en {string}",
  function (
    this: MundoPlanEstudio,
    cantidadPrimero: number,
    origenPrimero: string,
    cantidadSegundo: number,
    origenSegundo: string,
    nombreGrupo: string,
  ) {
    const grupo = obtenerOCrearGrupo(this, nombreGrupo);
    if (origenPrimero === ORIGEN_EXAMEN) {
      grupo.aprobadas = cantidadPrimero;
    }
    if (origenSegundo === ORIGEN_REGULARIDAD) {
      grupo.regularizadas = cantidadSegundo;
    }
  },
);

When(
  "consulta sus métricas académicas",
  async function (this: MundoPlanEstudio) {
    const { htmlPagina, respuestasOptativas } = construirHtmlPlanYMaterias(this);
    const adaptador = new AdaptadorPlanDeEstudioSiu({
      obtenerHtmlOptativasPorElemento: async (idElemento: string) =>
        respuestasOptativas[idElemento] ?? "",
    });
    const programa = new Programa(adaptador);
    this.planConsultado = await programa.consultarPlanDeEstudio(htmlPagina);
  },
);

Then(
  "el informe total muestra {string}",
  function (this: MundoPlanEstudio, textoEsperado: string) {
    assert.ok(this.planConsultado);
    const resumenes = [
      this.planConsultado.obtenerResumenAprobadas(),
      this.planConsultado.obtenerResumenRegularizadas(),
    ];
    assert.ok(
      resumenes.includes(textoEsperado),
      `Se esperaba encontrar '${textoEsperado}' en [${resumenes.join(", ")}]`,
    );
  },
);

Then(
  "el listado detallado muestra las materias aprobadas y regularizadas correspondientes",
  function (this: MundoPlanEstudio) {
    assert.ok(this.planConsultado);
    const aprobadas = this.planConsultado.obtenerMateriasAprobadas();
    const regularizadas = this.planConsultado.obtenerMateriasRegularizadas();

    assert.strictEqual(aprobadas.length, 3);
    assert.strictEqual(regularizadas.length, 2);
    assert.ok(aprobadas.every((m) => m.estaAprobada()));
    assert.ok(regularizadas.every((m) => m.estaRegularizada()));
  },
);

Then(
  "el sistema contabiliza {int} materias aprobadas y {int} materias regularizadas para {string} en el conteo total",
  function (
    this: MundoPlanEstudio,
    aprobadasEsperadas: number,
    regularizadasEsperadas: number,
    nombreGrupo: string,
  ) {
    assert.ok(this.planConsultado);
    const agrupamiento =
      this.planConsultado.buscarAgrupamientoPorNombre(nombreGrupo);
    assert.ok(agrupamiento, `No se encontró el grupo '${nombreGrupo}'`);

    assert.strictEqual(
      agrupamiento.obtenerCantidadAprobadasContabilizadas(),
      aprobadasEsperadas,
    );
    assert.strictEqual(
      agrupamiento.obtenerCantidadRegularizadasContabilizadas(),
      regularizadasEsperadas,
    );
  },
);

Then(
  "el grupo {string} figura con estado de cumplimiento {string}",
  function (
    this: MundoPlanEstudio,
    nombreGrupo: string,
    estadoEsperado: string,
  ) {
    assert.ok(this.planConsultado);
    const agrupamiento =
      this.planConsultado.buscarAgrupamientoPorNombre(nombreGrupo);
    assert.ok(agrupamiento, `No se encontró el grupo '${nombreGrupo}'`);

    assert.strictEqual(
      agrupamiento.obtenerEstadoCumplimiento(),
      estadoEsperado,
    );
  },
);

Then(
  "el sistema contabiliza {int} materias aprobadas en el conteo total",
  function (this: MundoPlanEstudio, aprobadasEsperadas: number) {
    assert.ok(this.planConsultado);
    assert.strictEqual(
      this.planConsultado.obtenerMateriasAprobadas().length,
      aprobadasEsperadas,
    );
  },
);

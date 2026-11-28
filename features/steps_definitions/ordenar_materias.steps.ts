import assert from "assert";
import { Given, Then, When } from "@cucumber/cucumber";
import { AdaptadorPlanDeEstudioSiu } from "../../app/adaptadores/AdaptadorPlanDeEstudioSiu";
import { Materia } from "../../app/dominio/Materia";
import { MundoPlanEstudio } from "../support/world";

const ENDPOINT_PLAN_ESTUDIO = "/grado/plan_estudio";
const SECCION_REPORTES = "Reportes";
const SECCION_PLAN_DE_ESTUDIOS = "Plan de estudios";
const IDIOMA_COMPARACION = "es";
const SENSIBILIDAD_BASE = "base";

const HTML_PLAN_DESORDENADO = `
<script type='text/javascript'>kernel.renderer.on_arrival({"op":"plan_estudio","info":{"id":"info_plan","url_optativas":"https:\\/\\/autogestion.untref.edu.ar\\/grado\\/plan_estudio\\/optativas"},"content":"<table class=\\"table table-bordered table-condensed\\" summary=\\"Materias\\"><tbody><tr class=\\"materia\\"><td> Base de Datos (1717)<\\/td><td>Materia<\\/td><td>3<\\/td><td>1er Cuatrimestre<\\/td><\\/tr><tr class=\\"correlatividades\\"><\\/tr><tr class=\\"materia\\"><td> Sistemas Operativos (1715)<\\/td><td>Materia<\\/td><td>2<\\/td><td>2do Cuatrimestre<\\/td><\\/tr><tr class=\\"correlatividades\\"><\\/tr><tr class=\\"materia\\"><td> Programaci\\u00f3n de bajo nivel (1707)<\\/td><td>Materia<\\/td><td>1<\\/td><td>2do Cuatrimestre<\\/td><\\/tr><tr class=\\"correlatividades\\"><\\/tr><tr class=\\"materia\\"><td> Algoritmos y Programaci\\u00f3n I (1701)<\\/td><td>Materia<\\/td><td>1<\\/td><td>1er Cuatrimestre<\\/td><\\/tr><tr class=\\"correlatividades\\"><\\/tr><tr class=\\"materia\\"><td> \\u00e1lgebra I (1702)<\\/td><td>Materia<\\/td><td>1<\\/td><td>1er Cuatrimestre<\\/td><\\/tr><tr class=\\"correlatividades\\"><\\/tr><tr class=\\"materia\\"><td> Dise\\u00f1o L\\u00f3gico (1706)<\\/td><td>Materia<\\/td><td>1<\\/td><td>2do Cuatrimestre<\\/td><\\/tr><tr class=\\"correlatividades\\"><\\/tr><\\/tbody><\\/table>"});</script>
`;

const HTML_PLAN_CON_ACORDEONES = `
<script type='text/javascript'>kernel.renderer.on_arrival({"op":"plan_estudio","info":{"id":"info_plan","url_optativas":"https:\\/\\/autogestion.untref.edu.ar\\/grado\\/plan_estudio\\/optativas"},"content":"<div class=\\"materia_generica accordion\\" id=\\"accordion12147\\" data-elemento=\\"5087\\" data-cargado=\\"false\\"><div class=\\"accordion-group\\"><div class=\\"accordion-heading\\"><a class=\\"materia_generica accordion-toggle\\" data-target=\\"#collapse12147\\"><b>Materia Gen\\u00e9rica:<\\/b> Asignatura Optativa de Tecnicaturas (1740)<\\/a><\\/div><div id=\\"collapse12147\\"><div class=\\"js-optativas\\"><\\/div><\\/div><\\/div><\\/div><div class=\\"materia_generica accordion\\" id=\\"accordion12148\\" data-elemento=\\"5088\\" data-cargado=\\"false\\"><div class=\\"accordion-group\\"><div class=\\"accordion-heading\\"><a class=\\"materia_generica accordion-toggle\\" data-target=\\"#collapse12148\\"><b>Materia Gen\\u00e9rica:<\\/b> Asignatura Optativa de Ingenier\\u00eda (1742)<\\/a><\\/div><div id=\\"collapse12148\\"><div class=\\"js-optativas\\"><\\/div><\\/div><\\/div><\\/div><table class=\\"table table-bordered table-condensed\\" summary=\\"Materias\\"><tbody><tr class=\\"materia\\"><td> Sistemas Operativos (1715)<\\/td><td>Materia<\\/td><td>2<\\/td><td>2do Cuatrimestre<\\/td><\\/tr><tr class=\\"materia\\"><td> \\u00c1lgebra I (1702)<\\/td><td>Materia<\\/td><td>1<\\/td><td>1er Cuatrimestre<\\/td><\\/tr><\\/tbody><\\/table>"});</script>
`;

const RESPUESTAS_ACORDEONES: Record<string, string> = {
  "5087": `<table class="table"><tbody><tr class="materia"><td> Optativa Tecnicatura B (1902)</td><td>Materia</td><td>3</td><td>2do Cuatrimestre</td></tr><tr class="materia"><td> Optativa Tecnicatura A (1901)</td><td>Materia</td><td>3</td><td>1er Cuatrimestre</td></tr></tbody></table>`,
  "5088": `<table class="table"><tbody><tr class="materia"><td> Optativa Ingeniería Z (1910)</td><td>Materia</td><td>4</td><td>2do Cuatrimestre</td></tr><tr class="materia"><td> Optativa Ingeniería A (1909)</td><td>Materia</td><td>4</td><td>1er Cuatrimestre</td></tr></tbody></table>`,
};

const HTML_PLAN_YA_ORDENADO = `
<script type='text/javascript'>kernel.renderer.on_arrival({"op":"plan_estudio","info":{"id":"info_plan"},"content":"<table class=\\"table table-bordered table-condensed\\" summary=\\"Materias\\"><tbody><tr class=\\"materia\\"><td> \\u00c1lgebra I (1702)<\\/td><td>Materia<\\/td><td>1<\\/td><td>1er Cuatrimestre<\\/td><\\/tr><tr class=\\"materia\\"><td> Algoritmos y Programaci\\u00f3n I (1701)<\\/td><td>Materia<\\/td><td>1<\\/td><td>1er Cuatrimestre<\\/td><\\/tr><tr class=\\"materia\\"><td> Dise\\u00f1o L\\u00f3gico (1706)<\\/td><td>Materia<\\/td><td>1<\\/td><td>2do Cuatrimestre<\\/td><\\/tr><\\/tbody><\\/table>"});</script>
`;

const HTML_PLAN_SIN_MATERIAS = `
<script type='text/javascript'>kernel.renderer.on_arrival({"op":"plan_estudio","info":{"id":"info_plan"},"content":"<table class=\\"table table-bordered table-condensed\\" summary=\\"Materias\\"><tbody><\\/tbody><\\/table>"});</script>
`;

function verificarOrdenCriterios(materias: ReadonlyArray<Materia>): void {
  for (let indice = 1; indice < materias.length; indice++) {
    const anterior = materias[indice - 1];
    const actual = materias[indice];
    assert.ok(
      anterior.compararCon(actual) <= 0,
      `Se esperaba que '${anterior.obtenerNombre()}' estuviera antes que '${actual.obtenerNombre()}'`,
    );
  }
}

Given("que el alumno inició sesión en SIU Guaraní", function (this: MundoPlanEstudio) {
  this.sesionIniciada = true;
});

Given("se encuentra en Reportes", function (this: MundoPlanEstudio) {
  assert.strictEqual(this.sesionIniciada, true);
  this.seccionActual = SECCION_REPORTES;
});

Given("accedió a Plan de estudios", function (this: MundoPlanEstudio) {
  assert.strictEqual(this.seccionActual, SECCION_REPORTES);
  this.seccionActual = SECCION_PLAN_DE_ESTUDIOS;
});

Given(
  "se encuentra en la sección de plan de estudios del endpoint {string}",
  function (this: MundoPlanEstudio, endpoint: string) {
    assert.strictEqual(this.seccionActual, SECCION_PLAN_DE_ESTUDIOS);
    assert.strictEqual(endpoint, ENDPOINT_PLAN_ESTUDIO);
    this.endpointActual = endpoint;
  },
);

Given(
  "que existe un plan de estudios con materias desordenadas",
  function (this: MundoPlanEstudio) {
    this.htmlPagina = HTML_PLAN_DESORDENADO;
    this.respuestasOptativas = {};
  },
);

Given(
  "que el plan de estudios contiene materias agrupadas en acordeones",
  function (this: MundoPlanEstudio) {
    this.htmlPagina = HTML_PLAN_CON_ACORDEONES;
    this.respuestasOptativas = { ...RESPUESTAS_ACORDEONES };
  },
);

Given(
  "que el plan de estudios tiene sus materias ordenadas según los criterios establecidos",
  function (this: MundoPlanEstudio) {
    this.htmlPagina = HTML_PLAN_YA_ORDENADO;
    this.respuestasOptativas = {};
  },
);

Given(
  "que el plan de estudios no contiene materias",
  function (this: MundoPlanEstudio) {
    this.htmlPagina = HTML_PLAN_SIN_MATERIAS;
    this.respuestasOptativas = {};
  },
);

When("el alumno consulta el plan de estudios", async function (this: MundoPlanEstudio) {
  try {
    const adaptador = new AdaptadorPlanDeEstudioSiu({
      obtenerHtmlOptativasPorElemento: async (idElemento: string) =>
        this.respuestasOptativas[idElemento] ?? "",
    });
    this.planOriginal = await adaptador.obtenerPlanDesdeHtml(this.htmlPagina);
    this.planConsultado = this.planOriginal.ordenar();
    this.errorProducido = null;
  } catch (error) {
    this.errorProducido = error as Error;
  }
});

Then(
  "las materias se muestran ordenadas por año ascendente",
  function (this: MundoPlanEstudio) {
    assert.ok(this.planConsultado);
    const materias = this.planConsultado.obtenerMaterias();
    for (let indice = 1; indice < materias.length; indice++) {
      assert.ok(
        materias[indice - 1].obtenerAnio() <= materias[indice].obtenerAnio(),
      );
    }
  },
);

Then(
  "dentro de cada año se ordenan por cuatrimestre ascendente",
  function (this: MundoPlanEstudio) {
    assert.ok(this.planConsultado);
    const materias = this.planConsultado.obtenerMaterias();
    for (let indice = 1; indice < materias.length; indice++) {
      const anterior = materias[indice - 1];
      const actual = materias[indice];
      if (anterior.obtenerAnio() === actual.obtenerAnio()) {
        assert.ok(anterior.obtenerCuatrimestre() <= actual.obtenerCuatrimestre());
      }
    }
  },
);

Then(
  "dentro de cada cuatrimestre se ordenan alfabéticamente por nombre",
  function (this: MundoPlanEstudio) {
    assert.ok(this.planConsultado);
    const materias = this.planConsultado.obtenerMaterias();
    for (let indice = 1; indice < materias.length; indice++) {
      const anterior = materias[indice - 1];
      const actual = materias[indice];
      if (
        anterior.obtenerAnio() === actual.obtenerAnio() &&
        anterior.obtenerCuatrimestre() === actual.obtenerCuatrimestre()
      ) {
        assert.ok(
          anterior
            .obtenerNombre()
            .localeCompare(actual.obtenerNombre(), IDIOMA_COMPARACION, {
              sensitivity: SENSIBILIDAD_BASE,
            }) <= 0,
        );
      }
    }
  },
);

Then(
  "el ordenamiento no distingue mayúsculas, minúsculas ni tildes",
  function (this: MundoPlanEstudio) {
    assert.ok(this.planConsultado);
    const nombres = this.planConsultado
      .obtenerMaterias()
      .map((materia) => materia.obtenerNombre());
    const indiceAlgebraConTildeMinuscula = nombres.indexOf("álgebra I (1702)");
    const indiceAlgoritmos = nombres.indexOf("Algoritmos y Programación I (1701)");
    assert.ok(indiceAlgebraConTildeMinuscula >= 0);
    assert.ok(indiceAlgoritmos >= 0);
    assert.ok(indiceAlgebraConTildeMinuscula < indiceAlgoritmos);
  },
);

Then(
  "ninguna materia se pierde durante el ordenamiento",
  function (this: MundoPlanEstudio) {
    assert.ok(this.planOriginal);
    assert.ok(this.planConsultado);
    const originales = this.planOriginal
      .obtenerMaterias()
      .map((m) => m.obtenerNombre());
    const ordenadas = this.planConsultado
      .obtenerMaterias()
      .map((m) => m.obtenerNombre());
    assert.strictEqual(ordenadas.length, originales.length);
    for (const nombreOriginal of originales) {
      assert.ok(ordenadas.includes(nombreOriginal));
    }
  },
);

Then(
  "las materias se muestran ordenadas según los criterios establecidos",
  function (this: MundoPlanEstudio) {
    assert.ok(this.planConsultado);
    const materiasDirectas = this.planConsultado
      .obtenerMaterias()
      .filter((materia) => !materia.tieneSubmaterias());
    verificarOrdenCriterios(materiasDirectas);

    const materiasAgrupadoras = this.planConsultado
      .obtenerMaterias()
      .filter((materia) => materia.tieneSubmaterias());
    for (const agrupadora of materiasAgrupadoras) {
      verificarOrdenCriterios(agrupadora.obtenerSubmaterias());
    }
  },
);

Then(
  "se conservan los acordeones existentes",
  function (this: MundoPlanEstudio) {
    assert.ok(this.planOriginal);
    assert.ok(this.planConsultado);
    const agrupadorasOriginales = this.planOriginal
      .obtenerMaterias()
      .filter((m) => m.tieneSubmaterias());
    const agrupadorasConsultadas = this.planConsultado
      .obtenerMaterias()
      .filter((m) => m.tieneSubmaterias());
    assert.strictEqual(
      agrupadorasConsultadas.length,
      agrupadorasOriginales.length,
    );
  },
);

Then(
  "se mantienen los nombres originales de los acordeones",
  function (this: MundoPlanEstudio) {
    assert.ok(this.planOriginal);
    assert.ok(this.planConsultado);
    const nombresOriginales = this.planOriginal
      .obtenerMaterias()
      .filter((m) => m.tieneSubmaterias())
      .map((m) => m.obtenerNombre());
    const nombresConsultados = this.planConsultado
      .obtenerMaterias()
      .filter((m) => m.tieneSubmaterias())
      .map((m) => m.obtenerNombre());
    assert.deepStrictEqual(nombresConsultados, nombresOriginales);
  },
);

Then(
  "cada materia permanece en su agrupamiento correspondiente",
  function (this: MundoPlanEstudio) {
    assert.ok(this.planOriginal);
    assert.ok(this.planConsultado);
    const agrupadorasOriginales = this.planOriginal
      .obtenerMaterias()
      .filter((m) => m.tieneSubmaterias());
    const agrupadorasConsultadas = this.planConsultado
      .obtenerMaterias()
      .filter((m) => m.tieneSubmaterias());

    for (let indice = 0; indice < agrupadorasOriginales.length; indice++) {
      const submateriasOriginales = agrupadorasOriginales[indice]
        .obtenerSubmaterias()
        .map((m) => m.obtenerNombre())
        .sort();
      const submateriasConsultadas = agrupadorasConsultadas[indice]
        .obtenerSubmaterias()
        .map((m) => m.obtenerNombre())
        .sort();
      assert.deepStrictEqual(submateriasConsultadas, submateriasOriginales);
    }
  },
);

Then("las materias mantienen su orden", function (this: MundoPlanEstudio) {
  assert.ok(this.planOriginal);
  assert.ok(this.planConsultado);
  assert.deepStrictEqual(
    this.planConsultado.obtenerMaterias().map((m) => m.obtenerNombre()),
    this.planOriginal.obtenerMaterias().map((m) => m.obtenerNombre()),
  );
});

Then(
  "no se producen modificaciones en la estructura del plan",
  function (this: MundoPlanEstudio) {
    assert.ok(this.planOriginal);
    assert.ok(this.planConsultado);
    assert.deepStrictEqual(this.planConsultado, this.planOriginal);
  },
);

Then("se muestra el plan sin materias", function (this: MundoPlanEstudio) {
  assert.ok(this.planConsultado);
  assert.strictEqual(this.planConsultado.obtenerMaterias().length, 0);
});

Then("no se producen errores", function (this: MundoPlanEstudio) {
  assert.strictEqual(this.errorProducido, null);
});

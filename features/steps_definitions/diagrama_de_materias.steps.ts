import assert from "assert";
import { Given, Then, When } from "@cucumber/cucumber";
import { AdaptadorPlanDeEstudioSiu } from "../../app/adaptadores/AdaptadorPlanDeEstudioSiu";
import { RepositorioCorrelativasEnMemoria } from "../../app/adaptadores/RepositorioCorrelativasEnMemoria";
import { PlanDeEstudio } from "../../app/dominio/PlanDeEstudio";
import { Programa } from "../../app/programa";
import { MundoPlanEstudio } from "../support/world";

const ENDPOINT_PLAN_ESTUDIO = "/grado/plan_estudio";
const ID_ELEMENTO_OPTATIVAS = "elem_optativas";
const ID_ELEMENTO_ELECTIVAS = "elem_electivas";
const NOMBRE_GRUPO_OPTATIVAS = "Materias Optativas";
const NOMBRE_GRUPO_ELECTIVAS = "Materias Electivas";

const HTML_DIAGRAMA_COMPLETO = `
<script type='text/javascript'>kernel.renderer.on_arrival({"op":"plan_estudio","info":{"id":"info_plan"},"content":"<table class=\\"table table-bordered table-condensed\\" summary=\\"Materias\\"><tbody><tr class=\\"materia\\"><td>Ingenier\\u00eda de Software<\\/td><td>Materia<\\/td><td>2<\\/td><td>2do Cuatrimestre<\\/td><\\/tr><tr class=\\"materia\\"><td>F\\u00edsica<\\/td><td>Materia<\\/td><td>1<\\/td><td>2do Cuatrimestre<\\/td><\\/tr><tr class=\\"materia\\"><td>An\\u00e1lisis<\\/td><td>Materia<\\/td><td>1<\\/td><td>1er Cuatrimestre<\\/td><\\/tr><tr class=\\"materia\\"><td>Bases de Datos<\\/td><td>Materia<\\/td><td>2<\\/td><td>1er Cuatrimestre<\\/td><\\/tr><tr class=\\"materia\\"><td>\\u00c1lgebra<\\/td><td>Materia<\\/td><td>1<\\/td><td>1er Cuatrimestre<\\/td><\\/tr><tr class=\\"materia\\"><td>Programaci\\u00f3n<\\/td><td>Materia<\\/td><td>1<\\/td><td>2do Cuatrimestre<\\/td><\\/tr><tr class=\\"materia\\"><td>Estad\\u00edstica<\\/td><td>Materia<\\/td><td>2<\\/td><td>1er Cuatrimestre<\\/td><\\/tr><\\/tbody><\\/table>"});</script>
`;

const HTML_DIAGRAMA_CON_ELECTIVAS = `
<script type='text/javascript'>kernel.renderer.on_arrival({"op":"plan_estudio","info":{"id":"info_plan"},"content":"<div class=\\"accordion\\" data-elemento=\\"${ID_ELEMENTO_ELECTIVAS}\\"><div class=\\"accordion-group\\"><div class=\\"accordion-heading\\"><a class=\\"accordion-toggle\\">${NOMBRE_GRUPO_ELECTIVAS}<\\/a><\\/div><div><div class=\\"js-optativas\\"><\\/div><\\/div><\\/div><\\/div><table class=\\"table table-bordered table-condensed\\" summary=\\"Materias\\"><tbody><tr class=\\"materia\\"><td>\\u00c1lgebra<\\/td><td>Materia<\\/td><td>1<\\/td><td>1er Cuatrimestre<\\/td><\\/tr><tr class=\\"materia\\"><td>Bases de Datos<\\/td><td>Materia<\\/td><td>2<\\/td><td>1er Cuatrimestre<\\/td><\\/tr><\\/tbody><\\/table>"});</script>
`;

const HTML_DIAGRAMA_CON_OPTATIVAS = `
<script type='text/javascript'>kernel.renderer.on_arrival({"op":"plan_estudio","info":{"id":"info_plan"},"content":"<div class=\\"accordion\\" data-elemento=\\"${ID_ELEMENTO_OPTATIVAS}\\"><div class=\\"accordion-group\\"><div class=\\"accordion-heading\\"><a class=\\"accordion-toggle\\">${NOMBRE_GRUPO_OPTATIVAS}<\\/a><\\/div><div><div class=\\"js-optativas\\"><\\/div><\\/div><\\/div><\\/div><table class=\\"table table-bordered table-condensed\\" summary=\\"Materias\\"><tbody><tr class=\\"materia\\"><td>\\u00c1lgebra<\\/td><td>Materia<\\/td><td>1<\\/td><td>1er Cuatrimestre<\\/td><\\/tr><tr class=\\"materia\\"><td>Bases de Datos<\\/td><td>Materia<\\/td><td>2<\\/td><td>1er Cuatrimestre<\\/td><\\/tr><\\/tbody><\\/table>"});</script>
`;

const RESPUESTA_ELECTIVAS = `<table class="table"><tbody><tr class="materia"><td>Taller de Linux</td><td>Materia</td><td>4</td><td>1er Cuatrimestre</td></tr><tr class="materia"><td>Gestión Ágil de Proyectos</td><td>Materia</td><td>4</td><td>2do Cuatrimestre</td></tr></tbody></table>`;

const RESPUESTA_OPTATIVAS = `<table class="table"><tbody><tr class="materia"><td>Desarrollo Web Avanzado</td><td>Materia</td><td>3</td><td>1er Cuatrimestre</td></tr><tr class="materia"><td>Seguridad Informática</td><td>Materia</td><td>3</td><td>2do Cuatrimestre</td></tr></tbody></table>`;

const HTML_DIAGRAMA_CON_GRUPOS_SIN_DESPLEGAR = `
<script type='text/javascript'>kernel.renderer.on_arrival({"op":"plan_estudio","info":{"id":"info_plan"},"content":"<div class=\\"accordion\\" data-elemento=\\"${ID_ELEMENTO_OPTATIVAS}\\" data-cargado=\\"false\\"><div class=\\"accordion-group\\"><div class=\\"accordion-heading\\"><a class=\\"accordion-toggle\\">${NOMBRE_GRUPO_OPTATIVAS}<\\/a><\\/div><div><div class=\\"js-optativas\\"><\\/div><\\/div><\\/div><\\/div><div class=\\"accordion\\" data-elemento=\\"${ID_ELEMENTO_ELECTIVAS}\\" data-cargado=\\"false\\"><div class=\\"accordion-group\\"><div class=\\"accordion-heading\\"><a class=\\"accordion-toggle\\">${NOMBRE_GRUPO_ELECTIVAS}<\\/a><\\/div><div><div class=\\"js-optativas\\"><\\/div><\\/div><\\/div><\\/div><table class=\\"table table-bordered table-condensed\\" summary=\\"Materias\\"><tbody><tr class=\\"materia\\"><td>\\u00c1lgebra<\\/td><td>Materia<\\/td><td>1<\\/td><td>1er Cuatrimestre<\\/td><\\/tr><\\/tbody><\\/table>"});</script>
`;

async function consultarDiagramaEnMundo(mundo: MundoPlanEstudio): Promise<void> {
  try {
    mundo.elementosOptativasSolicitados = [];
    const adaptador = new AdaptadorPlanDeEstudioSiu({
      obtenerHtmlOptativasPorElemento: async (idElemento: string) => {
        if (!mundo.elementosOptativasSolicitados.includes(idElemento)) {
          mundo.elementosOptativasSolicitados.push(idElemento);
        }
        return mundo.respuestasOptativas[idElemento] ?? "";
      },
    });
    const programa = new Programa(
      adaptador,
      new RepositorioCorrelativasEnMemoria(),
    );
    mundo.planOriginal = await adaptador.obtenerPlanDesdeHtml(mundo.htmlPagina);
    mundo.planConsultado = await programa.consultarPlanDeEstudio(
      mundo.htmlPagina,
    );
    mundo.errorProducido = null;
  } catch (error) {
    mundo.errorProducido = error as Error;
  }
}

function obtenerNombresMateriasDeGrilla(plan: PlanDeEstudio): ReadonlyArray<string> {
  return plan
    .obtenerAniosDelDiagrama()
    .flatMap((anio) =>
      anio
        .obtenerAgrupamientos()
        .flatMap((cuatrimestre) =>
          cuatrimestre
            .obtenerMaterias()
            .map((materia) => materia.obtenerNombre()),
        ),
    );
}

Given(
  "accedió a la página {string}",
  function (this: MundoPlanEstudio, endpoint: string) {
    assert.strictEqual(this.sesionIniciada, true);
    assert.strictEqual(endpoint, ENDPOINT_PLAN_ESTUDIO);
    this.endpointActual = endpoint;
  },
);

Given(
  "que el plan de estudios contiene materias de diferentes años",
  function (this: MundoPlanEstudio) {
    this.htmlPagina = HTML_DIAGRAMA_COMPLETO;
    this.respuestasOptativas = {};
  },
);

Given(
  "que el plan de estudios contiene materias de diferentes cuatrimestres",
  function (this: MundoPlanEstudio) {
    this.htmlPagina = HTML_DIAGRAMA_COMPLETO;
    this.respuestasOptativas = {};
  },
);

Given(
  "que el plan de estudios contiene materias distribuidas en diferentes años y cuatrimestres",
  function (this: MundoPlanEstudio) {
    this.htmlPagina = HTML_DIAGRAMA_COMPLETO;
    this.respuestasOptativas = {};
  },
);

Given(
  "que el plan de estudios contiene materias electivas",
  function (this: MundoPlanEstudio) {
    this.htmlPagina = HTML_DIAGRAMA_CON_ELECTIVAS;
    this.respuestasOptativas = {
      [ID_ELEMENTO_ELECTIVAS]: RESPUESTA_ELECTIVAS,
    };
  },
);

Given(
  "que el plan de estudios contiene materias optativas",
  function (this: MundoPlanEstudio) {
    this.htmlPagina = HTML_DIAGRAMA_CON_OPTATIVAS;
    this.respuestasOptativas = {
      [ID_ELEMENTO_OPTATIVAS]: RESPUESTA_OPTATIVAS,
    };
  },
);

Given(
  "que el plan de estudios contiene grupos de materias cuyas actividades aún no fueron desplegadas",
  function (this: MundoPlanEstudio) {
    this.htmlPagina = HTML_DIAGRAMA_CON_GRUPOS_SIN_DESPLEGAR;
    this.respuestasOptativas = {
      [ID_ELEMENTO_OPTATIVAS]: RESPUESTA_OPTATIVAS,
      [ID_ELEMENTO_ELECTIVAS]: RESPUESTA_ELECTIVAS,
    };
  },
);

When(
  "el alumno consulta el diagrama de materias",
  async function (this: MundoPlanEstudio) {
    await consultarDiagramaEnMundo(this);
  },
);

When(
  "se genera el diagrama de materias",
  async function (this: MundoPlanEstudio) {
    await consultarDiagramaEnMundo(this);
  },
);

Then(
  "los años se muestran distribuidos horizontalmente",
  function (this: MundoPlanEstudio) {
    assert.ok(this.planConsultado);
    const anios = this.planConsultado.obtenerAniosDelDiagrama();
    assert.ok(anios.length > 1);
  },
);

Then(
  "se ordenan de izquierda a derecha en orden ascendente",
  function (this: MundoPlanEstudio) {
    assert.ok(this.planConsultado);
    const anios = this.planConsultado.obtenerAniosDelDiagrama();

    for (let i = 1; i < anios.length; i++) {
      const anioAnterior = anios[i - 1].obtenerMaterias()[0].obtenerAnio();
      const anioActual = anios[i].obtenerMaterias()[0].obtenerAnio();
      assert.ok(anioAnterior < anioActual);
    }

    for (const anio of anios) {
      const cuatrimestres = anio.obtenerAgrupamientos();
      for (let j = 1; j < cuatrimestres.length; j++) {
        const cuatAnterior = cuatrimestres[j - 1]
          .obtenerMaterias()[0]
          .obtenerCuatrimestre();
        const cuatActual = cuatrimestres[j]
          .obtenerMaterias()[0]
          .obtenerCuatrimestre();
        assert.ok(cuatAnterior < cuatActual);
      }
    }
  },
);

Then(
  "cada año contiene sus correspondientes subgrupos de cuatrimestres",
  function (this: MundoPlanEstudio) {
    assert.ok(this.planConsultado);
    const anios = this.planConsultado.obtenerAniosDelDiagrama();
    assert.ok(
      anios.every((anio) => anio.obtenerAgrupamientos().length > 0),
    );
  },
);

Then(
  "los cuatrimestres se muestran uno al lado del otro",
  function (this: MundoPlanEstudio) {
    assert.ok(this.planConsultado);
    const anios = this.planConsultado.obtenerAniosDelDiagrama();
    assert.ok(
      anios.some((anio) => anio.obtenerAgrupamientos().length > 1),
    );
  },
);

Then(
  "cada materia se muestra dentro de su año y cuatrimestre correspondiente",
  function (this: MundoPlanEstudio) {
    assert.ok(this.planConsultado);
    const anios = this.planConsultado.obtenerAniosDelDiagrama();

    for (const anio of anios) {
      const numeroAnioEsperado = anio.obtenerMaterias()[0].obtenerAnio();
      for (const cuatrimestre of anio.obtenerAgrupamientos()) {
        const numeroCuatrimestreEsperado = cuatrimestre
          .obtenerMaterias()[0]
          .obtenerCuatrimestre();
        for (const materia of cuatrimestre.obtenerMaterias()) {
          assert.strictEqual(materia.obtenerAnio(), numeroAnioEsperado);
          assert.strictEqual(
            materia.obtenerCuatrimestre(),
            numeroCuatrimestreEsperado,
          );
        }
      }
    }
  },
);

Then(
  "todas las materias se encuentran representadas",
  function (this: MundoPlanEstudio) {
    assert.ok(this.planOriginal);
    assert.ok(this.planConsultado);
    const originales = this.planOriginal
      .obtenerMaterias()
      .map((materia) => materia.obtenerNombre())
      .sort();
    const enDiagrama = [...obtenerNombresMateriasDeGrilla(this.planConsultado)].sort();
    assert.deepStrictEqual(enDiagrama, originales);
  },
);

Then(
  "ninguna materia aparece en un agrupamiento incorrecto",
  function (this: MundoPlanEstudio) {
    assert.ok(this.planOriginal);
    assert.ok(this.planConsultado);
    const aniosDelDiagrama = this.planConsultado.obtenerAniosDelDiagrama();

    for (const materiaOriginal of this.planOriginal.obtenerMaterias()) {
      const anioEncontrado: PlanDeEstudio | undefined = aniosDelDiagrama.find(
        (anio) =>
          anio.obtenerMaterias()[0]?.obtenerAnio() ===
          materiaOriginal.obtenerAnio(),
      );
      assert.ok(anioEncontrado);

      const cuatrimestreEncontrado: PlanDeEstudio | undefined = anioEncontrado
        .obtenerAgrupamientos()
        .find(
          (cuat) =>
            cuat.obtenerMaterias()[0]?.obtenerCuatrimestre() ===
            materiaOriginal.obtenerCuatrimestre(),
        );
      assert.ok(cuatrimestreEncontrado);

      const estaEnCuatrimestreCorrecto: boolean = cuatrimestreEncontrado
        .obtenerMaterias()
        .some((m) => m.obtenerNombre() === materiaOriginal.obtenerNombre());
      assert.strictEqual(estaEnCuatrimestreCorrecto, true);
    }
  },
);

Then(
  "se muestra el diagrama sin materias",
  function (this: MundoPlanEstudio) {
    assert.ok(this.planConsultado);
    assert.strictEqual(this.planConsultado.obtenerAniosDelDiagrama().length, 0);
  },
);

Then(
  "las materias electivas se muestran en un grupo independiente",
  function (this: MundoPlanEstudio) {
    assert.ok(this.planConsultado);
    const grupoElectivas = this.planConsultado.buscarAgrupamientoPorNombre(
      NOMBRE_GRUPO_ELECTIVAS,
    );
    assert.ok(grupoElectivas);
    assert.deepStrictEqual(
      grupoElectivas.obtenerMaterias().map((m) => m.obtenerNombre()),
      ["Taller de Linux", "Gestión Ágil de Proyectos"],
    );
  },
);

Then(
  "las materias optativas se muestran en un grupo independiente",
  function (this: MundoPlanEstudio) {
    assert.ok(this.planConsultado);
    const grupoOptativas = this.planConsultado.buscarAgrupamientoPorNombre(
      NOMBRE_GRUPO_OPTATIVAS,
    );
    assert.ok(grupoOptativas);
    assert.deepStrictEqual(
      grupoOptativas.obtenerMaterias().map((m) => m.obtenerNombre()),
      ["Desarrollo Web Avanzado", "Seguridad Informática"],
    );
  },
);

Then(
  "no se mezclan con las materias agrupadas por año y cuatrimestre",
  function (this: MundoPlanEstudio) {
    assert.ok(this.planConsultado);
    const nombresEnGrilla = obtenerNombresMateriasDeGrilla(this.planConsultado);
    const nombresEnGruposIndependientes = this.planConsultado
      .obtenerAgrupamientos()
      .flatMap((grupo) =>
        grupo.obtenerMaterias().map((materia) => materia.obtenerNombre()),
      );

    for (const nombreIndependiente of nombresEnGruposIndependientes) {
      assert.strictEqual(
        nombresEnGrilla.includes(nombreIndependiente),
        false,
      );
    }
  },
);

Then(
  "se precargan las materias de todos los grupos antes de construir el diagrama",
  function (this: MundoPlanEstudio) {
    assert.deepStrictEqual(this.elementosOptativasSolicitados, [
      ID_ELEMENTO_OPTATIVAS,
      ID_ELEMENTO_ELECTIVAS,
    ]);
  },
);

Then(
  "cada grupo independiente muestra sus materias completas en el diagrama",
  function (this: MundoPlanEstudio) {
    assert.ok(this.planConsultado);
    const grupoOptativas = this.planConsultado.buscarAgrupamientoPorNombre(
      NOMBRE_GRUPO_OPTATIVAS,
    );
    const grupoElectivas = this.planConsultado.buscarAgrupamientoPorNombre(
      NOMBRE_GRUPO_ELECTIVAS,
    );
    assert.ok(grupoOptativas);
    assert.ok(grupoElectivas);
    assert.deepStrictEqual(
      grupoOptativas.obtenerMaterias().map((m) => m.obtenerNombre()),
      ["Desarrollo Web Avanzado", "Seguridad Informática"],
    );
    assert.deepStrictEqual(
      grupoElectivas.obtenerMaterias().map((m) => m.obtenerNombre()),
      ["Taller de Linux", "Gestión Ágil de Proyectos"],
    );
  },
);

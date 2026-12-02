import assert from "assert";
import { DataTable, Given, Then, When } from "@cucumber/cucumber";
import { AdaptadorPlanDeEstudioSiu } from "../../app/adaptadores/AdaptadorPlanDeEstudioSiu";
import { RepositorioCorrelativasEnMemoria } from "../../app/adaptadores/RepositorioCorrelativasEnMemoria";
import { Programa } from "../../app/programa";
import { MundoPlanEstudio } from "../support/world";

const ESTADO_APROBADA = "Aprobada";
const ESTADO_PENDIENTE = "Pendiente";
const ORIGEN_EXAMEN = "Examen";
const ORIGEN_VACIO = "";
const MENSAJE_SIN_CORRELATIVAS = "Sin correlativas";
const PREFIJO_ELEMENTO = "elem_corr_";

interface FilaCorrelativaGherkin {
  codigo: string;
  nombre: string;
  estado: string;
}

function resolverOrigenDesdeEstado(estado: string): string {
  if (estado === ESTADO_APROBADA) {
    return ORIGEN_EXAMEN;
  }
  if (estado === ESTADO_PENDIENTE) {
    return ORIGEN_VACIO;
  }
  return estado;
}

function configurarEscenarioCorrelativas(
  mundo: MundoPlanEstudio,
  nombreMateria: string,
  filasCorrelativas: ReadonlyArray<FilaCorrelativaGherkin>,
): void {
  const idElemento = `${PREFIJO_ELEMENTO}${nombreMateria}`;
  const filasTablaPrincipal: string[] = [];

  for (const fila of filasCorrelativas) {
    const origen = resolverOrigenDesdeEstado(fila.estado);
    filasTablaPrincipal.push(
      `<tr class="materia"><td>${fila.nombre} (${fila.codigo})</td><td>Materia</td><td>1</td><td>1er Cuatrimestre</td><td></td><td>${origen}</td><td>4.00</td><td></td><td class="centrado"></td></tr>`,
    );
  }

  const botonCorrelativas =
    filasCorrelativas.length > 0
      ? `<a class="btn btn-info btn-mini ver_correlatividades" data-completo="false" data-elemento="${idElemento}">Ver</a>`
      : "";

  filasTablaPrincipal.push(
    `<tr class="materia"><td>${nombreMateria}</td><td>Materia</td><td>2</td><td>1er Cuatrimestre</td><td></td><td></td><td>4.00</td><td></td><td class="centrado">${botonCorrelativas}</td></tr>`,
  );

  mundo.htmlPagina = `<table class="table" summary="Materias"><tbody>${filasTablaPrincipal.join("")}</tbody></table>`;

  const filasRespuesta = filasCorrelativas
    .map(
      (fila) =>
        `<tr><td class="td-mat-req">${fila.nombre}</td><td class="td-mat-cond">${fila.estado}</td></tr>`,
    )
    .join("");

  mundo.respuestasCorrelativas = {
    [idElemento]: JSON.stringify({
      cod: 1,
      cont: `<table class="table table-correlativas"><tbody>${filasRespuesta}</tbody></table>`,
    }),
  };
  mundo.peticionesCorrelativasServidor = 0;
  mundo.programaActual = null;
  mundo.planConsultado = null;
  mundo.correlativasConsultadas = [];
}

async function asegurarProgramaInicializado(
  mundo: MundoPlanEstudio,
): Promise<void> {
  if (mundo.programaActual && mundo.planConsultado) {
    return;
  }

  const adaptador = new AdaptadorPlanDeEstudioSiu({
    obtenerHtmlOptativasPorElemento: async () => "",
    obtenerHtmlCorrelativasPorElemento: async (idElemento: string) => {
      mundo.peticionesCorrelativasServidor++;
      return mundo.respuestasCorrelativas[idElemento] ?? "";
    },
  });

  mundo.programaActual = new Programa(
    adaptador,
    new RepositorioCorrelativasEnMemoria(),
  );
  mundo.planConsultado = await mundo.programaActual.consultarPlanDeEstudio(
    mundo.htmlPagina,
  );
}

async function consultarCorrelativasEnMundo(
  mundo: MundoPlanEstudio,
  nombreMateria: string,
): Promise<void> {
  await asegurarProgramaInicializado(mundo);
  assert.ok(mundo.programaActual);
  assert.ok(mundo.planConsultado);

  mundo.correlativasConsultadas =
    await mundo.programaActual.consultarCorrelativasDeMateria(
      mundo.planConsultado,
      nombreMateria,
    );
}

Given(
  "que la materia {string} tiene las siguientes correlativas:",
  function (
    this: MundoPlanEstudio,
    nombreMateria: string,
    tabla: DataTable,
  ) {
    const filas = tabla.hashes() as unknown as FilaCorrelativaGherkin[];
    configurarEscenarioCorrelativas(this, nombreMateria, filas);
  },
);

Given(
  "que el alumno ya consultó las correlativas de {string}",
  async function (this: MundoPlanEstudio, nombreMateria: string) {
    configurarEscenarioCorrelativas(this, nombreMateria, [
      {
        codigo: "001",
        nombre: "Algoritmos y Programación I",
        estado: "Pendiente",
      },
      {
        codigo: "002",
        nombre: "Matemática Discreta",
        estado: "Pendiente",
      },
    ]);
    await consultarCorrelativasEnMundo(this, nombreMateria);
  },
);

Given(
  "que la materia {string} no tiene materias correlativas",
  function (this: MundoPlanEstudio, nombreMateria: string) {
    configurarEscenarioCorrelativas(this, nombreMateria, []);
  },
);

When(
  "el alumno pasa el cursor sobre el botón {string} de {string}",
  async function (
    this: MundoPlanEstudio,
    _textoBoton: string,
    nombreMateria: string,
  ) {
    await consultarCorrelativasEnMundo(this, nombreMateria);
  },
);

When(
  "vuelve a pasar el cursor sobre el botón {string} de {string}",
  async function (
    this: MundoPlanEstudio,
    _textoBoton: string,
    nombreMateria: string,
  ) {
    await consultarCorrelativasEnMundo(this, nombreMateria);
  },
);

Then(
  "se despliega un listado con las correlativas {string} y {string}",
  function (
    this: MundoPlanEstudio,
    primeraEsperada: string,
    segundaEsperada: string,
  ) {
    const nombres = this.correlativasConsultadas.map((c) => c.obtenerNombre());
    assert.deepStrictEqual(nombres, [primeraEsperada, segundaEsperada]);
  },
);

Then(
  "ninguna correlativa aparece tachada",
  function (this: MundoPlanEstudio) {
    assert.ok(
      this.correlativasConsultadas.every((c) => !c.estaAprobada()),
    );
  },
);

Then(
  "se despliega el listado de correlativas",
  function (this: MundoPlanEstudio) {
    assert.ok(this.correlativasConsultadas.length > 0);
  },
);

Then(
  "la materia {string} se muestra tachada",
  function (this: MundoPlanEstudio, nombreMateria: string) {
    const correlativa = this.correlativasConsultadas.find(
      (c) => c.obtenerNombre() === nombreMateria,
    );
    assert.ok(correlativa);
    assert.strictEqual(correlativa.estaAprobada(), true);
  },
);

Then(
  "la materia {string} se muestra sin tachar",
  function (this: MundoPlanEstudio, nombreMateria: string) {
    const correlativa = this.correlativasConsultadas.find(
      (c) => c.obtenerNombre() === nombreMateria,
    );
    assert.ok(correlativa);
    assert.strictEqual(correlativa.estaAprobada(), false);
  },
);

Then(
  "se muestra inmediatamente el listado de correlativas guardado en caché",
  function (this: MundoPlanEstudio) {
    assert.strictEqual(this.correlativasConsultadas.length, 2);
  },
);

Then(
  "no se realiza una nueva petición al servidor",
  function (this: MundoPlanEstudio) {
    assert.strictEqual(this.peticionesCorrelativasServidor, 1);
  },
);

Then(
  "se muestra el mensaje {string}",
  function (this: MundoPlanEstudio, mensajeEsperado: string) {
    assert.strictEqual(mensajeEsperado, MENSAJE_SIN_CORRELATIVAS);
    assert.strictEqual(this.correlativasConsultadas.length, 0);
  },
);

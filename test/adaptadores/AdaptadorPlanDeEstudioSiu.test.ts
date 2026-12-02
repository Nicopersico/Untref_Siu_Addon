import { AdaptadorPlanDeEstudioSiu } from "../../app/adaptadores/AdaptadorPlanDeEstudioSiu";
import { EstadoMateria } from "../../app/dominio/Materia";
import { PuertoOptativasSiu } from "../../app/puertos/PuertoOptativasSiu";

describe("AdaptadorPlanDeEstudioSiu", () => {
  test.each([
    [
      "materia_generica accordion",
      "materia_generica accordion-toggle",
      "<b>Materia Genérica:</b> Asignatura Optativa de Tecnicaturas (1740)",
      "Materia Genérica: Asignatura Optativa de Tecnicaturas (1740)",
    ],
    [
      "accordion",
      "accordion-toggle",
      "Idioma Extranjero (9001)",
      "Idioma Extranjero (9001)",
    ],
    [
      "agrupador_personalizado accordion",
      "accordion-toggle enlace",
      "Seminarios de Investigación",
      "Seminarios de Investigación",
    ],
  ])(
    "deberia extraer las materias de la tabla y los agrupamientos de cualquier acordeon con clase '%s' sin importar su nombre",
    async (claseDiv, claseEnlace, tituloHtml, nombreEsperado) => {
      const contenidoHtml = `<div class="${claseDiv}" id="accordion12147" data-elemento="5087" data-cargado="false"><div class="accordion-group"><div class="accordion-heading"><a class="${claseEnlace}" data-target="#collapse12147">${tituloHtml}\n </a></div><div id="collapse12147" class="accordion-body collapse js-accordion"><div class="accordion-inner"><div><h3><b>Cumplimiento:</b> Tener 1 actividades aprobadas</h3></div><div class="alert"><p><a class="btn ocultar" href="#">Ocultar</a></p></div><div class="js-optativas"></div></div></div></div></div><table class="table table-bordered table-condensed" summary="Materias"><tbody><tr class="materia"><td> Base de Datos (1717)</td><td>Materia</td><td>3</td><td>1er Cuatrimestre</td><td>8 (Aprobado)</td><td>Examen</td></tr><tr class="correlatividades"></tr><tr class="materia"><td> Álgebra I (1702)</td><td>Materia</td><td>1</td><td>1er Cuatrimestre</td><td>Aprobado (Aprobado)</td><td>Regularidad</td></tr><tr class="correlatividades"></tr></tbody></table>`;

      const payloadJson = JSON.stringify({
        op: "plan_estudio",
        info: {
          id: "info_plan",
          url_optativas:
            "https://autogestion.untref.edu.ar/grado/plan_estudio/optativas",
        },
        content: contenidoHtml,
      });

      const htmlPagina = `<script type='text/javascript'>kernel.renderer.on_arrival(${payloadJson});</script>`;

      const respuestasAcordeones: Record<string, string> = {
        "5087": `
          <table class="table table-bordered table-condensed">
            <tbody>
              <tr class="materia"><td> Taller de Optativa B (1902)</td><td>Materia</td><td>3</td><td>2do Cuatrimestre</td><td></td><td></td></tr>
              <tr class="materia"><td> Taller de Optativa A (1901)</td><td>Materia</td><td>3</td><td>1er Cuatrimestre</td><td>9 (Aprobado)</td><td>Examen</td></tr>
            </tbody>
          </table>
        `,
      };

      const puertoOptativasStub: PuertoOptativasSiu = {
        obtenerHtmlOptativasPorElemento: async (idElemento: string) =>
          respuestasAcordeones[idElemento] ?? "",
      };

      const adaptador = new AdaptadorPlanDeEstudioSiu(puertoOptativasStub);
      const plan = await adaptador.obtenerPlanDesdeHtml(htmlPagina);

      expect(plan.obtenerMaterias().map((m) => m.obtenerNombre())).toEqual([
        "Base de Datos (1717)",
        "Álgebra I (1702)",
      ]);
      expect(plan.obtenerMaterias()[0].estaAprobada()).toBe(true);
      expect(plan.obtenerMaterias()[1].estaRegularizada()).toBe(true);

      const agrupamientos = plan.obtenerAgrupamientos();
      expect(agrupamientos).toHaveLength(1);
      expect(agrupamientos[0].obtenerNombre()).toBe(nombreEsperado);
      expect(agrupamientos[0].obtenerCantidadRequerida()).toBe(1);
      expect(
        agrupamientos[0].obtenerMaterias().map((m) => m.obtenerNombre()),
      ).toEqual([
        "Taller de Optativa B (1902)",
        "Taller de Optativa A (1901)",
      ]);
      expect(agrupamientos[0].obtenerMaterias()[1].estaAprobada()).toBe(true);
    },
  );

  test("deberia extraer las materias de un acordeon cuando la respuesta de optativas viene en un paquete JSON de SIU Guarani con campo cont", async () => {
    const contenidoHtml = `<div class="materia_generica accordion" id="accordion12147" data-elemento="5087" data-cargado="false"><div class="accordion-group"><div class="accordion-heading"><a class="materia_generica accordion-toggle" data-target="#collapse12147"><b>Materia Genérica:</b> Asignatura Optativa de Tecnicaturas (1740)</a></div><div id="collapse12147"><div><h3><b>Cumplimiento:</b> Tener 1 actividades aprobadas</h3></div><div class="js-optativas"></div></div></div></div><table class="table table-bordered table-condensed" summary="Materias"><tbody><tr class="materia"><td> Álgebra I (1702)</td><td>Materia</td><td>1</td><td>1er Cuatrimestre</td><td>8 (Aprobado)</td><td>Examen</td></tr></tbody></table>`;

    const respuestaPaqueteJson = JSON.stringify({
      cod: 1,
      cont: `<table class="table table-bordered table-condensed"><tbody><tr class="materia"><td> Desarrollo Web Avanzado (1901)</td><td>Materia</td><td>3</td><td>1er Cuatrimestre</td><td>9 (Aprobado)</td><td>Examen</td></tr><tr class="materia"><td> Seguridad Informática (1902)</td><td>Materia</td><td>3</td><td>2do Cuatrimestre</td><td></td><td></td></tr></tbody></table>`,
    });

    const adaptador = new AdaptadorPlanDeEstudioSiu({
      obtenerHtmlOptativasPorElemento: async () => respuestaPaqueteJson,
    });

    const plan = await adaptador.obtenerPlanDesdeHtml(contenidoHtml);
    const agrupamientos = plan.obtenerAgrupamientos();

    expect(agrupamientos).toHaveLength(1);
    expect(
      agrupamientos[0].obtenerMaterias().map((m) => m.obtenerNombre()),
    ).toEqual([
      "Desarrollo Web Avanzado (1901)",
      "Seguridad Informática (1902)",
    ]);
    expect(agrupamientos[0].obtenerMaterias()[0].estaAprobada()).toBe(true);
  });

  test("deberia extraer el data-elemento del boton ver_correlatividades y parsear las materias correlativas sin duplicados desde la respuesta de SIU Guarani", async () => {
    const htmlTabla = `<table class="table" summary="Materias"><tbody><tr class="materia"><td> Base de Datos (1717)</td><td>Materia</td><td>3</td><td>1er Cuatrimestre</td><td>Aprobado (Aprobado)</td><td>Regularidad</td><td>4.00</td><td></td><td class="centrado"><a class="btn btn-info btn-mini ver_correlatividades" data-completo="false" data-elemento="1570" data-elemento-padre="">Ver</a></td></tr><tr class="correlatividades"></tr><tr class="materia"><td> Álgebra I (1702)</td><td>Materia</td><td>1</td><td>1er Cuatrimestre</td><td>4 (Aprobado)</td><td>Examen</td><td>4.00</td><td></td><td class="centrado"></td></tr><tr class="correlatividades"></tr></tbody></table>`;

    const respuestaCorrelativasJson = JSON.stringify({
      cod: 1,
      cont: `
        <table class="table table-bordered table-condensed table-correlativas">
          <tbody>
            <tr><td class="td-mat-req">Algoritmos y Programación I (1701)</td><td class="td-mat-cond">Regularizada</td></tr>
            <tr><td class="td-mat-req">Matemática Discreta (1703)</td><td class="td-mat-cond">Aprobada</td></tr>
            <tr><td class="td-mat-req">Algoritmos y Programación I (1701)</td><td class="td-mat-cond">Aprobada</td></tr>
          </tbody>
        </table>
      `,
    });

    const adaptador = new AdaptadorPlanDeEstudioSiu({
      obtenerHtmlOptativasPorElemento: async () => "",
      obtenerHtmlCorrelativasPorElemento: async (idElemento: string) =>
        idElemento === "1570" ? respuestaCorrelativasJson : "",
    });

    const plan = await adaptador.obtenerPlanDesdeHtml(htmlTabla);
    const materias = plan.obtenerMaterias();

    expect(materias[0].obtenerIdElemento()).toBe("1570");
    expect(materias[1].obtenerIdElemento()).toBe("");

    const correlativasBaseDatos = await adaptador.obtenerCorrelativasDeMateria(
      materias[0],
    );
    expect(correlativasBaseDatos.map((c) => c.obtenerNombre())).toEqual([
      "Algoritmos y Programación I (1701)",
      "Matemática Discreta (1703)",
    ]);

    const correlativasAlgebra = await adaptador.obtenerCorrelativasDeMateria(
      materias[1],
    );
    expect(correlativasAlgebra).toEqual([]);
  });

  test("deberia extraer correlativas desde cualquier fila de tabla devuelta por el servidor aunque no tenga la clase td-mat-req", async () => {
    const htmlTabla = `<table class="table" summary="Materias"><tbody><tr class="materia"><td> Álgebra II (1705)</td><td>Materia</td><td>1</td><td>2do Cuatrimestre</td><td>Aprobado (Aprobado)</td><td>Regularidad</td><td>4.00</td><td></td><td class="centrado"><a class="btn btn-info btn-mini ver_correlatividades" data-completo="false" data-elemento="1558" data-elemento-padre="">Ver</a></td></tr></tbody></table>`;

    const respuestaServidorJson = JSON.stringify({
      cod: 1,
      cont: `
        <table class="table table-bordered table-condensed table-correlativas">
          <thead><tr><th>Actividad</th><th>Condición</th></tr></thead>
          <tbody>
            <tr><td>Álgebra I (1702)</td><td>Regularizada</td></tr>
          </tbody>
        </table>
      `,
    });

    const adaptador = new AdaptadorPlanDeEstudioSiu({
      obtenerHtmlOptativasPorElemento: async () => "",
      obtenerHtmlCorrelativasPorElemento: async (idElemento: string) =>
        idElemento === "1558" ? respuestaServidorJson : "",
    });

    const plan = await adaptador.obtenerPlanDesdeHtml(htmlTabla);
    const materia = plan.obtenerMaterias()[0];
    expect(materia.obtenerIdElemento()).toBe("1558");

    const correlativas = await adaptador.obtenerCorrelativasDeMateria(materia);
    expect(correlativas.map((c) => c.obtenerNombre())).toEqual([
      "Álgebra I (1702)",
    ]);
  });

  test.each([
    ["Examen", EstadoMateria.APROBADA],
    ["Promocion", EstadoMateria.APROBADA],
    ["Promoción", EstadoMateria.APROBADA],
    ["Equivalencia", EstadoMateria.APROBADA],
    ["Regularidad", EstadoMateria.REGULARIZADA],
    ["EnCurso", EstadoMateria.EN_CURSO],
    ["", EstadoMateria.PENDIENTE],
  ])(
    "deberia traducir el origen SIU '%s' al estado de dominio '%s'",
    async (origenSiu, estadoEsperado) => {
      const htmlTabla = `<table class="table" summary="Materias"><tbody><tr class="materia"><td>Base de Datos (1717)</td><td>Materia</td><td>3</td><td>1er Cuatrimestre</td><td></td><td>${origenSiu}</td></tr></tbody></table>`;
      const adaptador = new AdaptadorPlanDeEstudioSiu({
        obtenerHtmlOptativasPorElemento: async () => "",
      });

      const plan = await adaptador.obtenerPlanDesdeHtml(htmlTabla);

      expect(plan.obtenerMaterias()[0].obtenerEstado()).toBe(estadoEsperado);
    },
  );
});

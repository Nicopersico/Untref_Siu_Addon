import { AdaptadorPlanDeEstudioSiu } from "../../app/adaptadores/AdaptadorPlanDeEstudioSiu";
import { PuertoOptativasSiu } from "../../app/puertos/PuertoOptativasSiu";

describe("AdaptadorPlanDeEstudioSiu", () => {
  test("deberia extraer las materias de la tabla y consultar las materias de cada acordeon mediante la respuesta de la pagina", async () => {
    const htmlPagina = `
      <script type='text/javascript'>kernel.renderer.on_arrival({"op":"plan_estudio","info":{"id":"info_plan","url_optativas":"https:\\/\\/autogestion.untref.edu.ar\\/grado\\/plan_estudio\\/optativas"},"content":"<div class=\\"materia_generica accordion\\" id=\\"accordion12147\\" data-elemento=\\"5087\\" data-cargado=\\"false\\"><div class=\\"accordion-group\\"><div class=\\"accordion-heading\\"><a class=\\"materia_generica accordion-toggle\\" data-target=\\"#collapse12147\\"><b>Materia Gen\\u00e9rica:<\\/b> Asignatura Optativa de Tecnicaturas (1740)\\n <\\/a><\\/div><div id=\\"collapse12147\\"><div class=\\"js-optativas\\"><!-- aca escribe el ajax --><\\/div><\\/div><\\/div><\\/div><table class=\\"table table-bordered table-condensed\\" summary=\\"Materias\\"><tbody><tr class=\\"materia\\"><td> Base de Datos (1717)<\\/td><td>Materia<\\/td><td>3<\\/td><td>1er Cuatrimestre<\\/td><\\/tr><tr class=\\"correlatividades\\"><\\/tr><tr class=\\"materia\\"><td> \\u00c1lgebra I (1702)<\\/td><td>Materia<\\/td><td>1<\\/td><td>1er Cuatrimestre<\\/td><\\/tr><tr class=\\"correlatividades\\"><\\/tr><\\/tbody><\\/table>"});</script>
    `;

    const respuestasAcordeones: Record<string, string> = {
      "5087": `
        <table class="table table-bordered table-condensed">
          <tbody>
            <tr class="materia"><td> Taller de Optativa B (1902)</td><td>Materia</td><td>3</td><td>2do Cuatrimestre</td></tr>
            <tr class="materia"><td> Taller de Optativa A (1901)</td><td>Materia</td><td>3</td><td>1er Cuatrimestre</td></tr>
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
    const planOrdenado = plan.ordenar();

    expect(planOrdenado.obtenerMaterias().map((m) => m.obtenerNombre())).toEqual([
      "Álgebra I (1702)",
      "Base de Datos (1717)",
    ]);

    const acordeones = planOrdenado.obtenerAcordeones();
    expect(acordeones).toHaveLength(1);
    expect(acordeones[0].obtenerNombre()).toBe(
      "Materia Genérica: Asignatura Optativa de Tecnicaturas (1740)",
    );
    expect(
      acordeones[0].obtenerMaterias().map((m) => m.obtenerNombre()),
    ).toEqual([
      "Taller de Optativa A (1901)",
      "Taller de Optativa B (1902)",
    ]);
  });
});

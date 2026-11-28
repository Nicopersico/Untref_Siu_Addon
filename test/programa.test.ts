import { Materia } from "../app/dominio/Materia";
import { PlanDeEstudio } from "../app/dominio/PlanDeEstudio";
import { SistemaMaterias } from "../app/dominio/SistemaMaterias";
import { Programa } from "../app/programa";
import { PuertoPlanDeEstudio } from "../app/puertos/PuertoPlanDeEstudio";

describe("Programa", () => {
  test("deberia obtener el plan de estudio a traves del puerto y devolverlo con su sistema principal y subsistemas ordenados", async () => {
    const planSinOrdenar = new PlanDeEstudio(
      [
        new Materia("Base de Datos (1717)", 3, 1),
        new Materia("Álgebra I (1702)", 1, 1),
      ],
      [
        new SistemaMaterias(
          [
            new Materia("Taller Optativo B (1902)", 3, 2),
            new Materia("Taller Optativo A (1901)", 3, 1),
          ],
          "Asignaturas Optativas",
        ),
      ],
    );

    const puertoStub: PuertoPlanDeEstudio = {
      obtenerPlanDesdeHtml: async () => planSinOrdenar,
    };

    const programa = new Programa(puertoStub);
    const planConsultado = await programa.consultarPlanDeEstudio("<html></html>");

    expect(
      planConsultado.obtenerMaterias().map((m) => m.obtenerNombre()),
    ).toEqual(["Álgebra I (1702)", "Base de Datos (1717)"]);

    const subsistemas = planConsultado.obtenerSubsistemas();
    expect(subsistemas).toHaveLength(1);
    expect(subsistemas[0].obtenerNombre()).toBe("Asignaturas Optativas");
    expect(
      subsistemas[0].obtenerMaterias().map((m) => m.obtenerNombre()),
    ).toEqual(["Taller Optativo A (1901)", "Taller Optativo B (1902)"]);
  });
});

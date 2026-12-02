import { RepositorioCorrelativasEnMemoria } from "../app/adaptadores/RepositorioCorrelativasEnMemoria";
import { EstadoMateria, Materia } from "../app/dominio/Materia";
import { PlanDeEstudio } from "../app/dominio/PlanDeEstudio";
import { Programa } from "../app/programa";
import { PuertoPlanDeEstudio } from "../app/puertos/PuertoPlanDeEstudio";

describe("Programa", () => {
  test("deberia obtener el plan de estudio a traves del puerto y devolverlo con sus materias y agrupamientos ordenados", async () => {
    const planSinOrdenar = new PlanDeEstudio(
      [
        new Materia("Base de Datos (1717)", 3, 1),
        new Materia("Álgebra I (1702)", 1, 1),
      ],
      [
        new PlanDeEstudio(
          [
            new Materia("Taller Optativo B (1902)", 3, 2),
            new Materia("Taller Optativo A (1901)", 3, 1),
          ],
          [],
          "Asignaturas Optativas",
        ),
      ],
    );

    const puertoStub: PuertoPlanDeEstudio = {
      obtenerPlanDesdeHtml: async () => planSinOrdenar,
    };

    const programa = new Programa(
      puertoStub,
      new RepositorioCorrelativasEnMemoria(),
    );
    const planConsultado = await programa.consultarPlanDeEstudio("<html></html>");

    expect(
      planConsultado.obtenerMaterias().map((m) => m.obtenerNombre()),
    ).toEqual(["Álgebra I (1702)", "Base de Datos (1717)"]);

    const agrupamientos = planConsultado.obtenerAgrupamientos();
    expect(agrupamientos).toHaveLength(1);
    expect(agrupamientos[0].obtenerNombre()).toBe("Asignaturas Optativas");
    expect(
      agrupamientos[0].obtenerMaterias().map((m) => m.obtenerNombre()),
    ).toEqual(["Taller Optativo A (1901)", "Taller Optativo B (1902)"]);
  });

  test("deberia consultar las correlativas de una materia sincronizando su estado de aprobacion con el plan y reutilizando la cache en consultas posteriores", async () => {
    const algoritmos = new Materia(
      "Algoritmos y Programación I (001)",
      1,
      1,
      EstadoMateria.APROBADA,
    );
    const basesDeDatos = new Materia(
      "Bases de Datos (003)",
      2,
      1,
      EstadoMateria.PENDIENTE,
    );
    const ingenieriaSoftware = new Materia(
      "Ingeniería de Software (004)",
      3,
      1,
      EstadoMateria.PENDIENTE,
    );

    const plan = new PlanDeEstudio([
      algoritmos,
      basesDeDatos,
      ingenieriaSoftware,
    ]);

    let llamadasAlPuerto = 0;
    const puertoStub: PuertoPlanDeEstudio = {
      obtenerPlanDesdeHtml: async () => plan,
      obtenerCorrelativasDeMateria: async () => {
        llamadasAlPuerto++;
        return [
          new Materia("Algoritmos y Programación I (001)", 1, 1),
          new Materia("Bases de Datos (003)", 1, 1),
        ];
      },
    };

    const programa = new Programa(
      puertoStub,
      new RepositorioCorrelativasEnMemoria(),
    );
    const planConsultado = await programa.consultarPlanDeEstudio("<html></html>");

    const primeraConsulta = await programa.consultarCorrelativasDeMateria(
      planConsultado,
      "Ingeniería de Software",
    );
    expect(llamadasAlPuerto).toBe(1);
    expect(primeraConsulta.map((c) => c.obtenerNombre())).toEqual([
      "Algoritmos y Programación I (001)",
      "Bases de Datos (003)",
    ]);
    expect(primeraConsulta[0].estaAprobada()).toBe(true);
    expect(primeraConsulta[1].estaAprobada()).toBe(false);

    const segundaConsulta = await programa.consultarCorrelativasDeMateria(
      planConsultado,
      "Ingeniería de Software",
    );
    expect(llamadasAlPuerto).toBe(1);
    expect(segundaConsulta).toEqual(primeraConsulta);
  });

  test("deberia reutilizar correlativas del repositorio inyectado sin consultar al puerto y sincronizando su estado con el plan actual", async () => {
    const repositorio = new RepositorioCorrelativasEnMemoria();
    repositorio.guardar("Ingeniería de Software (004)", [
      new Materia("Algoritmos y Programación I (001)", 1, 1),
      new Materia("Bases de Datos (003)", 1, 1),
    ]);

    const planActualizado = new PlanDeEstudio([
      new Materia(
        "Algoritmos y Programación I (001)",
        1,
        1,
        EstadoMateria.APROBADA,
      ),
      new Materia("Bases de Datos (003)", 2, 1, EstadoMateria.REGULARIZADA),
      new Materia(
        "Ingeniería de Software (004)",
        3,
        1,
        EstadoMateria.PENDIENTE,
      ),
    ]);

    let llamadasAlPuerto = 0;
    const puertoStub: PuertoPlanDeEstudio = {
      obtenerPlanDesdeHtml: async () => planActualizado,
      obtenerCorrelativasDeMateria: async () => {
        llamadasAlPuerto++;
        return [];
      },
    };

    const programa = new Programa(puertoStub, repositorio);
    const correlativas = await programa.consultarCorrelativasDeMateria(
      planActualizado,
      "Ingeniería de Software",
    );

    expect(llamadasAlPuerto).toBe(0);
    expect(correlativas.map((c) => c.obtenerNombre())).toEqual([
      "Algoritmos y Programación I (001)",
      "Bases de Datos (003)",
    ]);
    expect(correlativas[0].estaAprobada()).toBe(true);
    expect(correlativas[1].estaRegularizada()).toBe(true);
  });

  test("deberia cargar y agregar todas las correlativas del plan notificando el progreso", async () => {
    const algebra = new Materia(
      "Álgebra I (001)",
      1,
      1,
      EstadoMateria.APROBADA,
    );
    const basesDeDatos = new Materia(
      "Bases de Datos (003)",
      2,
      1,
      EstadoMateria.PENDIENTE,
    );
    const optativa = new Materia(
      "Optativa IA (901)",
      4,
      1,
      EstadoMateria.PENDIENTE,
    );

    const plan = new PlanDeEstudio(
      [algebra, basesDeDatos],
      [new PlanDeEstudio([optativa], [], "Optativas", 1)],
    );

    const puertoStub: PuertoPlanDeEstudio = {
      obtenerPlanDesdeHtml: async () => plan,
      obtenerCorrelativasDeMateria: async (materia: Materia) => {
        if (materia.obtenerNombre() === "Bases de Datos (003)") {
          return [new Materia("Álgebra I (001)", 1, 1)];
        }
        if (materia.obtenerNombre() === "Optativa IA (901)") {
          return [new Materia("Bases de Datos (003)", 1, 1)];
        }
        return [];
      },
    };

    const repositorio = new RepositorioCorrelativasEnMemoria();
    const programa = new Programa(puertoStub, repositorio);
    const progresos: Array<[number, number]> = [];

    const planConCorrelativas = await programa.cargarCorrelativasDelPlan(
      plan,
      (completadas, total) => {
        progresos.push([completadas, total]);
      },
    );

    expect(progresos).toEqual([
      [1, 3],
      [2, 3],
      [3, 3],
    ]);

    const bdConCorrelativas = planConCorrelativas.buscarMateriaPorNombre(
      "Bases de Datos (003)",
    );
    const optativaConCorrelativas =
      planConCorrelativas.buscarMateriaPorNombre("Optativa IA (901)");

    expect(bdConCorrelativas?.estaDisponibleParaCursar()).toBe(true);
    expect(bdConCorrelativas?.obtenerCorrelativas()[0].estaAprobada()).toBe(
      true,
    );
    expect(optativaConCorrelativas?.estaDisponibleParaCursar()).toBe(false);
    expect(repositorio.buscarPorMateria("Bases de Datos (003)")).toHaveLength(
      1,
    );
    expect(repositorio.buscarPorMateria("Optativa IA (901)")).toHaveLength(1);
  });
});

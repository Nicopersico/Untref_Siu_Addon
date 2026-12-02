import { EstadoMateria, Materia } from "../../app/dominio/Materia";
import { PlanDeEstudio } from "../../app/dominio/PlanDeEstudio";

describe("PlanDeEstudio", () => {
  test("deberia ordenar las materias por anio, cuatrimestre y nombre sin perder ninguna", () => {
    const materiasDesordenadas = [
      new Materia("Base de Datos (1717)", 3, 1),
      new Materia("Programación de bajo nivel (1707)", 1, 2),
      new Materia("Algoritmos y Programación I (1701)", 1, 1),
      new Materia("Álgebra I (1702)", 1, 1),
      new Materia("Diseño Lógico (1706)", 1, 2),
    ];

    const plan = new PlanDeEstudio(materiasDesordenadas);
    const planOrdenado = plan.ordenar();

    expect(planOrdenado.obtenerMaterias().map((m) => m.obtenerNombre())).toEqual([
      "Álgebra I (1702)",
      "Algoritmos y Programación I (1701)",
      "Diseño Lógico (1706)",
      "Programación de bajo nivel (1707)",
      "Base de Datos (1717)",
    ]);
  });

  test("deberia ordenar las materias de cada agrupamiento conservando sus nombres originales y agrupamientos", () => {
    const materiasPrincipales = [
      new Materia("Sistemas Operativos (1715)", 2, 2),
      new Materia("Álgebra I (1702)", 1, 1),
    ];
    const agrupamientos = [
      new PlanDeEstudio(
        [
          new Materia("Optativa B (1902)", 3, 2),
          new Materia("Optativa A (1901)", 3, 1),
        ],
        [],
        "Materia Genérica: Asignatura Optativa de Tecnicaturas (1740)",
      ),
      new PlanDeEstudio(
        [
          new Materia("Electiva Z (1910)", 5, 1),
          new Materia("Electiva A (1909)", 5, 1),
        ],
        [],
        "Idioma Extranjero (9001)",
      ),
    ];

    const plan = new PlanDeEstudio(materiasPrincipales, agrupamientos);
    const planOrdenado = plan.ordenar();

    expect(planOrdenado.obtenerMaterias().map((m) => m.obtenerNombre())).toEqual([
      "Álgebra I (1702)",
      "Sistemas Operativos (1715)",
    ]);

    const agrupamientosOrdenados = planOrdenado.obtenerAgrupamientos();
    expect(agrupamientosOrdenados).toHaveLength(2);
    expect(agrupamientosOrdenados[0].obtenerNombre()).toBe(
      "Materia Genérica: Asignatura Optativa de Tecnicaturas (1740)",
    );
    expect(
      agrupamientosOrdenados[0].obtenerMaterias().map((m) => m.obtenerNombre()),
    ).toEqual(["Optativa A (1901)", "Optativa B (1902)"]);

    expect(agrupamientosOrdenados[1].obtenerNombre()).toBe(
      "Idioma Extranjero (9001)",
    );
    expect(
      agrupamientosOrdenados[1].obtenerMaterias().map((m) => m.obtenerNombre()),
    ).toEqual(["Electiva A (1909)", "Electiva Z (1910)"]);
  });

  test("deberia mantener sin cambios un plan de estudios que ya esta ordenado o que no tiene materias", () => {
    const planVacio = new PlanDeEstudio([]);
    const planVacioOrdenado = planVacio.ordenar();

    expect(planVacioOrdenado.obtenerMaterias()).toEqual([]);
    expect(planVacioOrdenado.obtenerAgrupamientos()).toEqual([]);
  });

  test.each([
    ["Optativas Área A", 1, 2, 0, 1, 0, "Cumplido (1/1)"],
    ["Optativas Área B", 2, 3, 0, 2, 0, "Cumplido (2/2)"],
    ["Optativas Área C", 2, 1, 1, 1, 1, "En progreso (1/2)"],
    ["Optativas Área D", 1, 0, 0, 0, 0, "Pendiente (0/1)"],
    ["Optativas Área E", 1, 1, 1, 1, 0, "Cumplido (1/1)"],
  ])(
    "deberia contabilizar para '%s' con %i requeridas (%i aprobadas reales, %i regularizadas reales) -> %i aprobadas, %i regularizadas y estado '%s'",
    (
      nombreGrupo,
      requeridas,
      aprobadasReales,
      regularizadasReales,
      aprobadasEsperadas,
      regularizadasEsperadas,
      estadoEsperado,
    ) => {
      const materias: Materia[] = [];
      for (let i = 0; i < aprobadasReales; i++) {
        materias.push(
          new Materia(`Aprobada ${i + 1}`, 3, 1, EstadoMateria.APROBADA),
        );
      }
      for (let i = 0; i < regularizadasReales; i++) {
        materias.push(
          new Materia(
            `Regularizada ${i + 1}`,
            3,
            1,
            EstadoMateria.REGULARIZADA,
          ),
        );
      }

      const agrupamiento = new PlanDeEstudio(
        materias,
        [],
        nombreGrupo,
        requeridas,
      );

      expect(agrupamiento.obtenerCantidadAprobadasContabilizadas()).toBe(
        aprobadasEsperadas,
      );
      expect(agrupamiento.obtenerCantidadRegularizadasContabilizadas()).toBe(
        regularizadasEsperadas,
      );
      expect(agrupamiento.obtenerEstadoCumplimiento()).toBe(estadoEsperado);
    },
  );

  test("deberia contabilizar todas las materias aprobadas cuando el agrupamiento no tiene regla de cumplimiento", () => {
    const agrupamientoSinRegla = new PlanDeEstudio(
      [
        new Materia("Extracurricular 1", 1, 1, EstadoMateria.APROBADA),
        new Materia("Extracurricular 2", 1, 2, EstadoMateria.APROBADA),
      ],
      [],
      "Actividades Extracurriculares",
      0,
    );

    const plan = new PlanDeEstudio([], [agrupamientoSinRegla]);

    expect(plan.obtenerMateriasAprobadas()).toHaveLength(2);
  });

  test("deberia generar el informe total de aprobadas y regularizadas con sus porcentajes y listado detallado", () => {
    const obligatorias = [
      new Materia("Obligatoria 1", 1, 1, EstadoMateria.APROBADA),
      new Materia("Obligatoria 2", 1, 2, EstadoMateria.APROBADA),
      new Materia("Obligatoria 3", 2, 1, EstadoMateria.REGULARIZADA),
      new Materia("Obligatoria 4", 2, 2, EstadoMateria.PENDIENTE),
    ];
    const optativasAreaA = new PlanDeEstudio(
      [
        new Materia("Optativa A1", 3, 1, EstadoMateria.APROBADA),
        new Materia("Optativa A2", 3, 2, EstadoMateria.APROBADA),
        new Materia("Optativa A3", 3, 2, EstadoMateria.PENDIENTE),
      ],
      [],
      "Optativas Área A",
      1,
    );
    const optativasAreaB = new PlanDeEstudio(
      [
        new Materia("Optativa B1", 4, 1, EstadoMateria.REGULARIZADA),
        new Materia("Optativa B2", 4, 2, EstadoMateria.PENDIENTE),
      ],
      [],
      "Optativas Área B",
      1,
    );

    const plan = new PlanDeEstudio(obligatorias, [
      optativasAreaA,
      optativasAreaB,
    ]);

    expect(plan.obtenerResumenAprobadas()).toBe("APROBADAS: 3 de 6 (50%)");
    expect(plan.obtenerResumenRegularizadas()).toBe(
      "REGULARIZADAS: 2 (83.3%)",
    );
    expect(
      plan.obtenerMateriasAprobadas().map((m) => m.obtenerNombre()),
    ).toEqual(["Obligatoria 1", "Obligatoria 2", "Optativa A1"]);
    expect(
      plan.obtenerMateriasRegularizadas().map((m) => m.obtenerNombre()),
    ).toEqual(["Obligatoria 3", "Optativa B1"]);
  });

  test("deberia agrupar las materias por anio ascendente y dentro de cada anio por cuatrimestre ascendente manteniendo agrupamientos independientes", () => {
    const obligatorias = [
      new Materia("Ingeniería de Software", 2, 2),
      new Materia("Física", 1, 2),
      new Materia("Análisis", 1, 1),
      new Materia("Bases de Datos", 2, 1),
      new Materia("Álgebra", 1, 1),
      new Materia("Programación", 1, 2),
      new Materia("Estadística", 2, 1),
    ];
    const optativas = new PlanDeEstudio(
      [
        new Materia("Seguridad Informática", 3, 2),
        new Materia("Desarrollo Web Avanzado", 3, 1),
      ],
      [],
      "Materias Optativas",
      1,
    );
    const electivas = new PlanDeEstudio(
      [
        new Materia("Taller de Linux", 4, 1),
        new Materia("Gestión Ágil de Proyectos", 4, 2),
      ],
      [],
      "Materias Electivas",
      1,
    );

    const plan = new PlanDeEstudio(obligatorias, [optativas, electivas]);
    const anios = plan.obtenerAniosDelDiagrama();

    expect(anios.map((anio) => anio.obtenerNombre())).toEqual([
      "1.er año",
      "2.º año",
    ]);

    const cuatrimestresPrimerAnio = anios[0].obtenerAgrupamientos();
    expect(cuatrimestresPrimerAnio.map((c) => c.obtenerNombre())).toEqual([
      "1.er cuatrimestre",
      "2.º cuatrimestre",
    ]);
    expect(
      cuatrimestresPrimerAnio[0].obtenerMaterias().map((m) => m.obtenerNombre()),
    ).toEqual(["Álgebra", "Análisis"]);
    expect(
      cuatrimestresPrimerAnio[1].obtenerMaterias().map((m) => m.obtenerNombre()),
    ).toEqual(["Física", "Programación"]);

    const cuatrimestresSegundoAnio = anios[1].obtenerAgrupamientos();
    expect(cuatrimestresSegundoAnio.map((c) => c.obtenerNombre())).toEqual([
      "1.er cuatrimestre",
      "2.º cuatrimestre",
    ]);
    expect(
      cuatrimestresSegundoAnio[0]
        .obtenerMaterias()
        .map((m) => m.obtenerNombre()),
    ).toEqual(["Bases de Datos", "Estadística"]);
    expect(
      cuatrimestresSegundoAnio[1]
        .obtenerMaterias()
        .map((m) => m.obtenerNombre()),
    ).toEqual(["Ingeniería de Software"]);

    expect(
      plan.obtenerAgrupamientos().map((grupo) => grupo.obtenerNombre()),
    ).toEqual(["Materias Optativas", "Materias Electivas"]);
  });

  test("deberia devolver el diagrama vacio cuando el plan de estudios no contiene materias", () => {
    const planVacio = new PlanDeEstudio([]);

    expect(planVacio.obtenerAniosDelDiagrama()).toEqual([]);
  });

  test("deberia buscar una materia por nombre y resolver el estado aprobado de sus correlativas segun el plan", () => {
    const algoritmos = new Materia(
      "Algoritmos y Programación I (001)",
      1,
      1,
      EstadoMateria.APROBADA,
      "101",
    );
    const basesDeDatos = new Materia(
      "Bases de Datos (003)",
      2,
      1,
      EstadoMateria.PENDIENTE,
      "103",
    );
    const ingenieriaSoftware = new Materia(
      "Ingeniería de Software (004)",
      3,
      1,
      EstadoMateria.PENDIENTE,
      "104",
    );

    const plan = new PlanDeEstudio([
      algoritmos,
      basesDeDatos,
      ingenieriaSoftware,
    ]);

    const materiaEncontrada = plan.buscarMateriaPorNombre(
      "Ingeniería de Software",
    );
    expect(materiaEncontrada?.obtenerNombre()).toBe(
      "Ingeniería de Software (004)",
    );

    const correlativasSincronizadas = plan.sincronizarEstadoCorrelativas([
      new Materia("Algoritmos y Programación I (001)", 1, 1),
      new Materia("Bases de Datos (003)", 1, 1),
    ]);

    expect(correlativasSincronizadas[0].estaAprobada()).toBe(true);
    expect(correlativasSincronizadas[1].estaAprobada()).toBe(false);
  });

  test("deberia listar materias consultables y agregar correlativas sincronizadas a materias principales y agrupamientos", () => {
    const algebra = new Materia(
      "Álgebra I (001)",
      1,
      1,
      EstadoMateria.APROBADA,
      "",
    );
    const basesDeDatos = new Materia(
      "Bases de Datos (003)",
      2,
      1,
      EstadoMateria.PENDIENTE,
      "103",
    );
    const optativa = new Materia(
      "Optativa IA (901)",
      4,
      1,
      EstadoMateria.PENDIENTE,
      "901",
    );

    const plan = new PlanDeEstudio(
      [algebra, basesDeDatos],
      [new PlanDeEstudio([optativa], [], "Optativas", 1)],
    );

    expect(
      plan
        .obtenerMateriasConCorrelativasConsultables()
        .map((m) => m.obtenerNombre()),
    ).toEqual(["Bases de Datos (003)", "Optativa IA (901)"]);

    const mapaCorrelativas = new Map<string, ReadonlyArray<Materia>>([
      ["Bases de Datos (003)", [new Materia("Álgebra I (001)", 1, 1)]],
      ["Optativa IA (901)", [new Materia("Bases de Datos (003)", 1, 1)]],
    ]);

    const planConCorrelativas = plan.agregarCorrelativas(mapaCorrelativas);
    const bdConCorrelativas = planConCorrelativas.buscarMateriaPorNombre(
      "Bases de Datos (003)",
    );
    const optativaConCorrelativas =
      planConCorrelativas.buscarMateriaPorNombre("Optativa IA (901)");

    expect(bdConCorrelativas?.tieneCorrelativas()).toBe(true);
    expect(bdConCorrelativas?.obtenerCorrelativas()[0].estaAprobada()).toBe(
      true,
    );
    expect(bdConCorrelativas?.estaDisponibleParaCursar()).toBe(true);

    expect(optativaConCorrelativas?.tieneCorrelativas()).toBe(true);
    expect(
      optativaConCorrelativas?.obtenerCorrelativas()[0].estaAprobada(),
    ).toBe(false);
    expect(optativaConCorrelativas?.estaDisponibleParaCursar()).toBe(false);
    expect(
      planConCorrelativas
        .buscarAgrupamientoPorNombre("Optativas")
        ?.obtenerCantidadRequerida(),
    ).toBe(1);
  });
});

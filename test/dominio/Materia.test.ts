import { Materia } from "../../app/dominio/Materia";

describe("Materia", () => {
  test("deberia crear una materia con su nombre, anio y cuatrimestre", () => {
    const materia = new Materia("Algoritmos y Programación I (1701)", 1, 1);

    expect(materia.obtenerNombre()).toBe("Algoritmos y Programación I (1701)");
    expect(materia.obtenerAnio()).toBe(1);
    expect(materia.obtenerCuatrimestre()).toBe(1);
  });

  test("deberia comparar dos materias ordenando primero por anio ascendente", () => {
    const materiaAnio2 = new Materia("Análisis Matemático I (1708)", 2, 1);
    const materiaAnio1 = new Materia("Algoritmos y Programación I (1701)", 1, 2);

    expect(materiaAnio1.compararCon(materiaAnio2)).toBeLessThan(0);
    expect(materiaAnio2.compararCon(materiaAnio1)).toBeGreaterThan(0);
  });

  test("deberia comparar dos materias del mismo anio ordenando por cuatrimestre ascendente", () => {
    const materiaCuatrimestre2 = new Materia("Algoritmos y Programación II (1704)", 1, 2);
    const materiaCuatrimestre1 = new Materia("Matemática Discreta (1703)", 1, 1);

    expect(materiaCuatrimestre1.compararCon(materiaCuatrimestre2)).toBeLessThan(0);
    expect(materiaCuatrimestre2.compararCon(materiaCuatrimestre1)).toBeGreaterThan(0);
  });

  test.each([
    ["Álgebra I (1702)", "Algoritmos y Programación I (1701)"],
    ["álgebra i (1702)", "ALGORITMOS Y PROGRAMACIÓN I (1701)"],
    ["Ética y Legislación (1733)", "Higiene y Seguridad (1734)"],
    ["ética y legislación (1733)", "HIGIENE Y SEGURIDAD (1734)"],
  ])(
    "deberia ordenar alfabeticamente '%s' antes que '%s' sin distinguir mayusculas, minusculas ni tildes",
    (nombrePrimero, nombreSegundo) => {
      const primera = new Materia(nombrePrimero, 1, 1);
      const segunda = new Materia(nombreSegundo, 1, 1);

      expect(primera.compararCon(segunda)).toBeLessThan(0);
      expect(segunda.compararCon(primera)).toBeGreaterThan(0);
    },
  );

  test.each([
    ["Examen", true, false, false],
    ["Promocion", true, false, false],
    ["Promoción", true, false, false],
    ["Equivalencia", true, false, false],
    ["Regularidad", false, true, false],
    ["EnCurso", false, false, true],
    ["", false, false, false],
  ])(
    "deberia identificar si la materia con origen '%s' esta aprobada (%s), regularizada (%s) o en curso (%s)",
    (origen, aprobadaEsperada, regularizadaEsperada, enCursoEsperada) => {
      const materia = new Materia("Base de Datos (1717)", 3, 1, origen);

      expect(materia.obtenerOrigen()).toBe(origen);
      expect(materia.estaAprobada()).toBe(aprobadaEsperada);
      expect(materia.estaRegularizada()).toBe(regularizadaEsperada);
      expect(materia.estaEnCurso()).toBe(enCursoEsperada);
    },
  );

  test.each([
    ["sin correlativas", new Materia("Álgebra I (1702)", 1, 1), true],
    [
      "con correlativas consultadas vacias",
      new Materia("Bases de Datos (1717)", 2, 2, "", "1560").conCorrelativas(
        [],
      ),
      true,
    ],
    [
      "con todas sus correlativas aprobadas o regularizadas",
      new Materia(
        "Ingeniería de Software (1720)",
        3,
        1,
        "",
        "1570",
      ).conCorrelativas([
        new Materia("Algoritmos I (1701)", 1, 1, "Examen"),
        new Materia("Bases de Datos (1717)", 2, 2, "Regularidad"),
      ]),
      true,
    ],
    [
      "con al menos una correlativa pendiente",
      new Materia(
        "Ingeniería de Software (1720)",
        3,
        1,
        "",
        "1570",
      ).conCorrelativas([
        new Materia("Algoritmos I (1701)", 1, 1, "Examen"),
        new Materia("Bases de Datos (1717)", 2, 2, ""),
      ]),
      false,
    ],
    [
      "con correlativas aun no consultadas",
      new Materia("Bases de Datos (1717)", 2, 2, "", "1560"),
      false,
    ],
    ["ya aprobada", new Materia("Álgebra I (1702)", 1, 1, "Examen"), false],
    [
      "ya regularizada",
      new Materia("Álgebra I (1702)", 1, 1, "Regularidad"),
      false,
    ],
    [
      "actualmente en curso",
      new Materia("Álgebra I (1702)", 1, 1, "EnCurso"),
      false,
    ],
  ])(
    "deberia determinar si una materia %s esta disponible para cursar",
    (_descripcion, materia, esperada) => {
      expect(materia.estaDisponibleParaCursar()).toBe(esperada);
    },
  );

  test("deberia almacenar su identificador de elemento y sus materias correlativas", () => {
    const correlativa1 = new Materia(
      "Algoritmos y Programación I (001)",
      1,
      1,
      "Examen",
    );
    const correlativa2 = new Materia("Matemática Discreta (002)", 1, 1, "");
    const materia = new Materia("Bases de Datos (1717)", 3, 1, "", "1570", [
      correlativa1,
      correlativa2,
    ]);

    expect(materia.obtenerIdElemento()).toBe("1570");
    expect(materia.tieneCorrelativas()).toBe(true);
    expect(
      materia.obtenerCorrelativas().map((c) => c.obtenerNombre()),
    ).toEqual([
      "Algoritmos y Programación I (001)",
      "Matemática Discreta (002)",
    ]);
    expect(materia.obtenerCorrelativas()[0].estaAprobada()).toBe(true);
    expect(materia.obtenerCorrelativas()[1].estaAprobada()).toBe(false);
  });

  test("deberia indicar que no tiene correlativas cuando la lista esta vacia", () => {
    const materia = new Materia("Álgebra (1702)", 1, 1);

    expect(materia.obtenerIdElemento()).toBe("");
    expect(materia.tieneCorrelativas()).toBe(false);
    expect(materia.obtenerCorrelativas()).toEqual([]);
  });
});

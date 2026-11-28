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

  test("deberia mantener su nombre original y ordenar sus submaterias cuando es una materia agrupadora", () => {
    const submateriasDesordenadas = [
      new Materia("Tópicos Avanzados (1802)", 5, 2),
      new Materia("Introducción a la Robótica (1801)", 4, 1),
      new Materia("Análisis de Datos (1803)", 4, 1),
    ];

    const materiaGenerica = Materia.crearAgrupadora(
      "Materia Genérica: Asignatura Optativa de Ingeniería (1742)",
      submateriasDesordenadas,
    );

    const materiaOrdenada = materiaGenerica.ordenarSubmaterias();

    expect(materiaOrdenada.obtenerNombre()).toBe(
      "Materia Genérica: Asignatura Optativa de Ingeniería (1742)",
    );
    expect(
      materiaOrdenada.obtenerSubmaterias().map((m) => m.obtenerNombre()),
    ).toEqual([
      "Análisis de Datos (1803)",
      "Introducción a la Robótica (1801)",
      "Tópicos Avanzados (1802)",
    ]);
  });
});

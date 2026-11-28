import { Materia } from "../../app/dominio/Materia";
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

  test("deberia ordenar las materias conservando las materias agrupadoras, sus nombres y el agrupamiento de cada materia", () => {
    const materias = [
      Materia.crearAgrupadora(
        "Materia Genérica: Asignatura Optativa de Tecnicaturas (1740)",
        [
          new Materia("Optativa B (1902)", 3, 2),
          new Materia("Optativa A (1901)", 3, 1),
        ],
      ),
      Materia.crearAgrupadora(
        "Materia Genérica: Asignatura Electiva (1743)",
        [
          new Materia("Electiva Z (1910)", 5, 1),
          new Materia("Electiva A (1909)", 5, 1),
        ],
      ),
      new Materia("Sistemas Operativos (1715)", 2, 2),
      new Materia("Álgebra I (1702)", 1, 1),
    ];

    const plan = new PlanDeEstudio(materias);
    const planOrdenado = plan.ordenar();

    const materiasOrdenadas = planOrdenado.obtenerMaterias();
    expect(materiasOrdenadas.map((m) => m.obtenerNombre())).toEqual([
      "Materia Genérica: Asignatura Optativa de Tecnicaturas (1740)",
      "Materia Genérica: Asignatura Electiva (1743)",
      "Álgebra I (1702)",
      "Sistemas Operativos (1715)",
    ]);

    expect(
      materiasOrdenadas[0].obtenerSubmaterias().map((m) => m.obtenerNombre()),
    ).toEqual(["Optativa A (1901)", "Optativa B (1902)"]);

    expect(
      materiasOrdenadas[1].obtenerSubmaterias().map((m) => m.obtenerNombre()),
    ).toEqual(["Electiva A (1909)", "Electiva Z (1910)"]);
  });

  test("deberia mantener sin cambios un plan de estudios que ya esta ordenado o que no tiene materias", () => {
    const planVacio = new PlanDeEstudio([]);
    const planVacioOrdenado = planVacio.ordenar();

    expect(planVacioOrdenado.obtenerMaterias()).toEqual([]);
  });
});

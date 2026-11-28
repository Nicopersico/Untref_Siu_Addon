import { Acordeon } from "../../app/dominio/Acordeon";
import { Materia } from "../../app/dominio/Materia";

describe("Acordeon", () => {
  test("deberia mantener su nombre original y ordenar sus materias internas sin perder ninguna", () => {
    const materiasDesordenadas = [
      new Materia("Tópicos Avanzados (1802)", 5, 2),
      new Materia("Introducción a la Robótica (1801)", 4, 1),
      new Materia("Análisis de Datos (1803)", 4, 1),
    ];

    const acordeon = new Acordeon(
      "Materia Genérica: Asignatura Optativa de Ingeniería (1742)",
      materiasDesordenadas,
    );

    const acordeonOrdenado = acordeon.ordenarMaterias();

    expect(acordeonOrdenado.obtenerNombre()).toBe(
      "Materia Genérica: Asignatura Optativa de Ingeniería (1742)",
    );
    expect(
      acordeonOrdenado.obtenerMaterias().map((m) => m.obtenerNombre()),
    ).toEqual([
      "Análisis de Datos (1803)",
      "Introducción a la Robótica (1801)",
      "Tópicos Avanzados (1802)",
    ]);
  });
});

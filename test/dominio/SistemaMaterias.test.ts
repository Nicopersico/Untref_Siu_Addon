import { Materia } from "../../app/dominio/Materia";
import { SistemaMaterias } from "../../app/dominio/SistemaMaterias";

describe("SistemaMaterias", () => {
  test("deberia ordenar sus materias por anio, cuatrimestre y nombre conservando su nombre de sistema", () => {
    const materiasDesordenadas = [
      new Materia("Tópicos Avanzados (1802)", 5, 2),
      new Materia("Introducción a la Robótica (1801)", 4, 1),
      new Materia("Análisis de Datos (1803)", 4, 1),
    ];

    const sistema = new SistemaMaterias(
      materiasDesordenadas,
      "Materia Genérica: Asignatura Optativa de Ingeniería (1742)",
    );

    const sistemaOrdenado = sistema.ordenar();

    expect(sistemaOrdenado.obtenerNombre()).toBe(
      "Materia Genérica: Asignatura Optativa de Ingeniería (1742)",
    );
    expect(
      sistemaOrdenado.obtenerMaterias().map((m) => m.obtenerNombre()),
    ).toEqual([
      "Análisis de Datos (1803)",
      "Introducción a la Robótica (1801)",
      "Tópicos Avanzados (1802)",
    ]);
  });
});

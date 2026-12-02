import { Materia } from "../../app/dominio/Materia";
import { ReglaDeCumplimiento } from "../../app/dominio/ReglaDeCumplimiento";

function crearMaterias(cantidad: number, origen: string): Materia[] {
  return Array.from(
    { length: cantidad },
    (_, indice) => new Materia(`Materia ${indice + 1}`, 1, 1, origen),
  );
}

describe("ReglaDeCumplimiento", () => {
  test("deberia rechazar una cantidad requerida negativa", () => {
    expect(() => new ReglaDeCumplimiento(-1)).toThrow();
  });

  test("deberia contabilizar todas las materias cuando no hay limite definido", () => {
    const regla = new ReglaDeCumplimiento(0);
    const aprobadas = crearMaterias(3, "Examen");
    const regularizadas = crearMaterias(2, "Regularidad");

    expect(regla.estaDefinida()).toBe(false);
    expect(regla.obtenerCantidadRequerida()).toBe(0);
    expect(regla.contabilizarAprobadas(aprobadas)).toHaveLength(3);
    expect(regla.contabilizarRegularizadas(regularizadas, 3)).toHaveLength(2);
  });

  test.each([
    [1, 2, 0, 1, 0, "Cumplido (1/1)"],
    [2, 3, 0, 2, 0, "Cumplido (2/2)"],
    [2, 1, 1, 1, 1, "En progreso (1/2)"],
    [1, 0, 0, 0, 0, "Pendiente (0/1)"],
    [1, 1, 1, 1, 0, "Cumplido (1/1)"],
  ])(
    "deberia aplicar tope para %i requeridas (%i aprobadas, %i regularizadas) -> %i aprobadas, %i regularizadas y estado '%s'",
    (
      requeridas,
      cantidadAprobadas,
      cantidadRegularizadas,
      aprobadasEsperadas,
      regularizadasEsperadas,
      estadoEsperado,
    ) => {
      const regla = new ReglaDeCumplimiento(requeridas);
      const aprobadas = crearMaterias(cantidadAprobadas, "Examen");
      const regularizadas = crearMaterias(cantidadRegularizadas, "Regularidad");

      const aprobadasContadas = regla.contabilizarAprobadas(aprobadas);
      const regularizadasContadas = regla.contabilizarRegularizadas(
        regularizadas,
        aprobadasContadas.length,
      );

      expect(regla.estaDefinida()).toBe(true);
      expect(aprobadasContadas).toHaveLength(aprobadasEsperadas);
      expect(regularizadasContadas).toHaveLength(regularizadasEsperadas);
      expect(
        regla.obtenerEstadoCumplimiento(
          aprobadasContadas.length,
          regularizadasContadas.length,
        ),
      ).toBe(estadoEsperado);
    },
  );
});

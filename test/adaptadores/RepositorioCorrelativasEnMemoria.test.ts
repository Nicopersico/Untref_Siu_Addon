import { RepositorioCorrelativasEnMemoria } from "../../app/adaptadores/RepositorioCorrelativasEnMemoria";
import { Materia } from "../../app/dominio/Materia";

describe("RepositorioCorrelativasEnMemoria", () => {
  test("deberia devolver null cuando la materia no fue guardada en el repositorio", () => {
    const repositorio = new RepositorioCorrelativasEnMemoria();

    expect(repositorio.buscarPorMateria("Bases de Datos (1717)")).toBeNull();
  });

  test("deberia guardar y recuperar las correlativas de una materia", () => {
    const repositorio = new RepositorioCorrelativasEnMemoria();
    const correlativas = [
      new Materia("Algoritmos y Programación I (1701)", 1, 1),
      new Materia("Matemática Discreta (1703)", 1, 1),
    ];

    repositorio.guardar("Bases de Datos (1717)", correlativas);
    const recuperadas = repositorio.buscarPorMateria("Bases de Datos (1717)");

    expect(recuperadas).not.toBeNull();
    expect(recuperadas?.map((m) => m.obtenerNombre())).toEqual([
      "Algoritmos y Programación I (1701)",
      "Matemática Discreta (1703)",
    ]);
  });

  test("deberia distinguir una lista vacia guardada de una materia no consultada", () => {
    const repositorio = new RepositorioCorrelativasEnMemoria();

    repositorio.guardar("Álgebra I (1702)", []);

    expect(repositorio.buscarPorMateria("Álgebra I (1702)")).toEqual([]);
  });
});

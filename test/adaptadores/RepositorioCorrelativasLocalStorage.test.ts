import {
  AlmacenamientoClaveValor,
  RepositorioCorrelativasLocalStorage,
} from "../../app/adaptadores/RepositorioCorrelativasLocalStorage";
import { EstadoMateria, Materia } from "../../app/dominio/Materia";

function crearAlmacenamientoFalso(
  datosIniciales: Record<string, string> = {},
): AlmacenamientoClaveValor {
  const mapa = new Map<string, string>(Object.entries(datosIniciales));

  return {
    getItem: (clave: string) => mapa.get(clave) ?? null,
    setItem: (clave: string, valor: string) => {
      mapa.set(clave, valor);
    },
  };
}

describe("RepositorioCorrelativasLocalStorage", () => {
  test("deberia devolver null cuando la materia no esta guardada en el almacenamiento", () => {
    const almacenamiento = crearAlmacenamientoFalso();
    const repositorio = new RepositorioCorrelativasLocalStorage(almacenamiento);

    expect(repositorio.buscarPorMateria("Bases de Datos (1717)")).toBeNull();
  });

  test("deberia persistir correlativas y recuperarlas desde una nueva instancia del repositorio", () => {
    const almacenamiento = crearAlmacenamientoFalso();
    const repositorioEscritura = new RepositorioCorrelativasLocalStorage(
      almacenamiento,
    );
    const correlativas = [
      new Materia(
        "Algoritmos y Programación I (1701)",
        1,
        1,
        EstadoMateria.APROBADA,
      ),
      new Materia("Matemática Discreta (1703)", 1, 2, EstadoMateria.PENDIENTE),
    ];

    repositorioEscritura.guardar("Bases de Datos (1717)", correlativas);

    const repositorioLectura = new RepositorioCorrelativasLocalStorage(
      almacenamiento,
    );
    const recuperadas = repositorioLectura.buscarPorMateria(
      "Bases de Datos (1717)",
    );

    expect(recuperadas).not.toBeNull();
    expect(recuperadas?.map((m) => m.obtenerNombre())).toEqual([
      "Algoritmos y Programación I (1701)",
      "Matemática Discreta (1703)",
    ]);
    expect(recuperadas?.[0].obtenerAnio()).toBe(1);
    expect(recuperadas?.[1].obtenerCuatrimestre()).toBe(2);
  });

  test("deberia tolerar datos corruptos o almacenamiento no disponible sin fallar", () => {
    const almacenamientoCorrupto = crearAlmacenamientoFalso({
      untref_addon_correlativas_repo_v1: "{json-invalido",
    });
    const repositorio = new RepositorioCorrelativasLocalStorage(
      almacenamientoCorrupto,
    );

    expect(repositorio.buscarPorMateria("Bases de Datos (1717)")).toBeNull();

    const repositorioSinStorage = new RepositorioCorrelativasLocalStorage(null);
    repositorioSinStorage.guardar("Álgebra I (1702)", []);
    expect(repositorioSinStorage.buscarPorMateria("Álgebra I (1702)")).toEqual(
      [],
    );
  });
});

import {
  AdaptadorDomSiu,
  ElementoDomSiu,
} from "../../app/adaptadores/AdaptadorDomSiu";
import { PuertoOptativasSiu } from "../../app/puertos/PuertoOptativasSiu";

interface OpcionesElementoFalso {
  innerHTML?: string;
  clases?: string[];
  atributos?: Record<string, string>;
  hijosPorSelector?: Record<string, ElementoDomSiu | null>;
  ancestrosPorSelector?: Record<string, ElementoDomSiu | null>;
  siguienteHermano?: ElementoDomSiu | null;
  alHacerClick?: () => void;
}

function crearElementoFalso(
  opciones: OpcionesElementoFalso = {},
): ElementoDomSiu {
  const atributos = new Map<string, string>(
    Object.entries(opciones.atributos ?? {}),
  );
  const clases = new Set<string>(opciones.clases ?? []);

  const elemento: ElementoDomSiu = {
    innerHTML: opciones.innerHTML ?? "",
    classList: {
      contains: (clase: string) => clases.has(clase),
    },
    nextElementSibling: opciones.siguienteHermano ?? null,
    getAttribute: (nombre: string) => atributos.get(nombre) ?? null,
    setAttribute: (nombre: string, valor: string) => {
      atributos.set(nombre, valor);
    },
    querySelector: (selector: string) =>
      opciones.hijosPorSelector?.[selector] ?? null,
    closest: (selector: string) =>
      opciones.ancestrosPorSelector?.[selector] ?? null,
    click: () => {
      opciones.alHacerClick?.();
    },
  };

  return elemento;
}

describe("AdaptadorDomSiu", () => {
  test("deberia leer optativas ya presentes en el DOM sin consultar al puerto remoto", async () => {
    let llamadasRemotas = 0;
    const puertoRemoto: PuertoOptativasSiu = {
      obtenerHtmlOptativasPorElemento: async () => {
        llamadasRemotas++;
        return "<table>remoto</table>";
      },
    };

    const contenedorOptativas = crearElementoFalso({
      innerHTML: "<table><tr class='materia'><td>Optativa DOM</td></tr></table>",
      hijosPorSelector: {
        "tr.materia": crearElementoFalso(),
      },
    });
    const acordeon = crearElementoFalso({
      hijosPorSelector: {
        ".js-optativas": contenedorOptativas,
      },
    });
    const contenedor = crearElementoFalso({
      hijosPorSelector: {
        '.accordion[data-elemento="5087"]': acordeon,
      },
    });

    const adaptador = new AdaptadorDomSiu(puertoRemoto, () => contenedor);

    const html = await adaptador.obtenerHtmlOptativasPorElemento("5087");

    expect(html).toBe(
      "<table><tr class='materia'><td>Optativa DOM</td></tr></table>",
    );
    expect(llamadasRemotas).toBe(0);
  });

  test("no deberia consultar por red hasta que se habilite la precarga y luego debe inyectar en DOM y cachear", async () => {
    let llamadasRemotas = 0;
    const puertoRemoto: PuertoOptativasSiu = {
      obtenerHtmlOptativasPorElemento: async () => {
        llamadasRemotas++;
        return "<table><tbody><tr class='materia'><td>Optativa Remota</td></tr></tbody></table>";
      },
    };

    const enlaceToggle = crearElementoFalso();
    const contenedorOptativas = crearElementoFalso();
    const acordeon = crearElementoFalso({
      atributos: { "data-cargado": "false" },
      hijosPorSelector: {
        ".js-optativas": contenedorOptativas,
        ".accordion-toggle": enlaceToggle,
      },
    });
    const contenedor = crearElementoFalso({
      hijosPorSelector: {
        '.accordion[data-elemento="5087"]': acordeon,
      },
    });

    const adaptador = new AdaptadorDomSiu(puertoRemoto, () => contenedor);

    expect(await adaptador.obtenerHtmlOptativasPorElemento("5087")).toBe("");
    expect(llamadasRemotas).toBe(0);

    adaptador.habilitarPrecargaPorRed();

    const primera = await adaptador.obtenerHtmlOptativasPorElemento("5087");
    const segunda = await adaptador.obtenerHtmlOptativasPorElemento("5087");

    expect(primera).toContain("Optativa Remota");
    expect(segunda).toBe(primera);
    expect(llamadasRemotas).toBe(1);
    expect(contenedorOptativas.innerHTML).toBe(primera);
    expect(acordeon.getAttribute("data-cargado")).toBe("true");
    expect(enlaceToggle.getAttribute("data-toggle")).toBe("collapse");
  });

  test("deberia precargar el acordeon desde el DOM cuando el puerto remoto devuelve vacio", async () => {
    const puertoRemoto: PuertoOptativasSiu = {
      obtenerHtmlOptativasPorElemento: async () => "",
    };

    let filaInyectada: ElementoDomSiu | null = null;
    const contenedorOptativas = crearElementoFalso();
    contenedorOptativas.querySelector = (selector: string) =>
      selector === "tr.materia" ? filaInyectada : null;

    let clicksToggle = 0;
    const cuerpoColapsable = crearElementoFalso({ clases: ["in"] });
    const enlaceToggle = crearElementoFalso({
      alHacerClick: () => {
        clicksToggle++;
        contenedorOptativas.innerHTML =
          "<table><tr class='materia'><td>Desplegada</td></tr></table>";
        filaInyectada = crearElementoFalso();
      },
    });
    const acordeon = crearElementoFalso({
      atributos: { "data-cargado": "false" },
      hijosPorSelector: {
        ".js-optativas": contenedorOptativas,
        ".accordion-toggle": enlaceToggle,
        ".accordion-body": cuerpoColapsable,
      },
    });
    const contenedor = crearElementoFalso({
      hijosPorSelector: {
        '.accordion[data-elemento="5087"]': acordeon,
      },
    });

    const adaptador = new AdaptadorDomSiu(puertoRemoto, () => contenedor, {
      esperarMs: async () => undefined,
    });
    adaptador.habilitarPrecargaPorRed();

    const html = await adaptador.obtenerHtmlOptativasPorElemento("5087");

    expect(html).toContain("Desplegada");
    expect(clicksToggle).toBe(2);
  });

  test("deberia leer correlativas del DOM si existen o consultar al puerto remoto con data-elemento-padre", async () => {
    const llamadasCorrelativas: Array<[string, string | undefined]> = [];
    const puertoRemoto: PuertoOptativasSiu = {
      obtenerHtmlOptativasPorElemento: async () => "",
      obtenerHtmlCorrelativasPorElemento: async (id, padre) => {
        llamadasCorrelativas.push([id, padre]);
        return "<table><td>Álgebra I</td></table>";
      },
    };

    const filaCorrelatividadesDom = crearElementoFalso({
      clases: ["correlatividades"],
      innerHTML: "<td>Correlativa DOM</td>",
      hijosPorSelector: {
        td: crearElementoFalso(),
      },
    });
    const filaMateriaConDom = crearElementoFalso({
      siguienteHermano: filaCorrelatividadesDom,
    });
    const enlaceConDom = crearElementoFalso({
      ancestrosPorSelector: {
        "tr.materia": filaMateriaConDom,
      },
    });
    const enlaceSinDom = crearElementoFalso({
      atributos: { "data-elemento-padre": "5087" },
    });
    const contenedor = crearElementoFalso({
      hijosPorSelector: {
        'a.ver_correlatividades[data-elemento="1001"]': enlaceConDom,
        'a.ver_correlatividades[data-elemento="1002"]': enlaceSinDom,
      },
    });

    const adaptador = new AdaptadorDomSiu(puertoRemoto, () => contenedor);

    expect(await adaptador.obtenerHtmlCorrelativasPorElemento("1001")).toBe(
      "<td>Correlativa DOM</td>",
    );
    expect(await adaptador.obtenerHtmlCorrelativasPorElemento("1002")).toBe(
      "<table><td>Álgebra I</td></table>",
    );
    expect(llamadasCorrelativas).toEqual([["1002", "5087"]]);
  });
});

import {
  AdaptadorHttpSiu,
  FuncionFetchSiu,
} from "../../app/adaptadores/AdaptadorHttpSiu";

describe("AdaptadorHttpSiu", () => {
  test("deberia consultar optativas por POST usando la URL de scripts, desempaquetar el JSON de SIU y reutilizar la cache", async () => {
    const llamadas: Array<{ url: string; opciones: RequestInit }> = [];
    const fetchStub: FuncionFetchSiu = async (url, opciones) => {
      llamadas.push({ url, opciones });
      return {
        ok: true,
        text: async () =>
          JSON.stringify({
            cod: 1,
            cont: "<table><tbody><tr class='materia'><td>Optativa 1</td></tr></tbody></table>",
          }),
      };
    };

    const adaptador = new AdaptadorHttpSiu({
      fetchFn: fetchStub,
      demoraMinimaMs: 0,
      obtenerHtmlDocumento: () =>
        `<script>var cfg = {"url_optativas":"https:\\/\\/autogestion.untref.edu.ar\\/grado\\/plan_estudio\\/optativas"};</script>`,
      obtenerProtocolo: () => "https:",
      obtenerOrigen: () => "https://autogestion.untref.edu.ar",
    });

    const primera = await adaptador.obtenerHtmlOptativasPorElemento("5087");
    const segunda = await adaptador.obtenerHtmlOptativasPorElemento("5087");

    expect(llamadas).toHaveLength(1);
    expect(llamadas[0].url).toBe(
      "https://autogestion.untref.edu.ar/grado/plan_estudio/optativas",
    );
    expect(llamadas[0].opciones.method).toBe("POST");
    expect(llamadas[0].opciones.body).toBe("elemento=5087");
    expect(primera).toBe(
      "<table><tbody><tr class='materia'><td>Optativa 1</td></tr></tbody></table>",
    );
    expect(segunda).toBe(primera);
    expect(adaptador.obtenerOptativasEnCache("5087")).toBe(primera);
  });

  test("deberia consultar correlativas usando la ruta por defecto cuando no existe URL en scripts", async () => {
    const llamadas: Array<{ url: string; opciones: RequestInit }> = [];
    const fetchStub: FuncionFetchSiu = async (url, opciones) => {
      llamadas.push({ url, opciones });
      return {
        ok: true,
        text: async () =>
          JSON.stringify({
            cod: 1,
            cont: "<table><tbody><tr><td class='td-mat-req'>Álgebra I</td></tr></tbody></table>",
          }),
      };
    };

    const adaptador = new AdaptadorHttpSiu({
      fetchFn: fetchStub,
      demoraMinimaMs: 0,
      obtenerHtmlDocumento: () => "<html></html>",
      obtenerProtocolo: () => "https:",
      obtenerOrigen: () => "https://autogestion.untref.edu.ar",
    });

    const html = await adaptador.obtenerHtmlCorrelativasPorElemento(
      "1558",
      "5087",
    );

    expect(llamadas).toHaveLength(1);
    expect(llamadas[0].url).toBe(
      "https://autogestion.untref.edu.ar/grado/plan_estudio/correlativas",
    );
    expect(llamadas[0].opciones.body).toBe(
      "elemento=1558&elemento_padre=5087",
    );
    expect(html).toBe(
      "<table><tbody><tr><td class='td-mat-req'>Álgebra I</td></tr></tbody></table>",
    );
  });

  test("deberia respetar la demora minima entre peticiones consecutivas mediante la cola de red", async () => {
    const esperasRegistradas: number[] = [];
    let relojActual = 1000;

    const adaptador = new AdaptadorHttpSiu({
      fetchFn: async () => ({
        ok: true,
        text: async () => "<table></table>",
      }),
      demoraMinimaMs: 100,
      obtenerHtmlDocumento: () => "",
      obtenerProtocolo: () => "https:",
      obtenerOrigen: () => "https://autogestion.untref.edu.ar",
      ahoraMs: () => relojActual,
      esperarMs: async (ms: number) => {
        esperasRegistradas.push(ms);
        relojActual += ms;
      },
    });

    await adaptador.obtenerHtmlCorrelativasPorElemento("1001");
    relojActual += 30;
    await adaptador.obtenerHtmlCorrelativasPorElemento("1002");

    expect(esperasRegistradas).toEqual([70]);
  });

  test.each([
    [
      "protocolo file:",
      "file:",
      async () => ({ ok: true, text: async () => "<table></table>" }),
    ],
    [
      "respuesta HTTP no ok",
      "https:",
      async () => ({ ok: false, text: async () => "Error 500" }),
    ],
    [
      "error de red en fetch",
      "https:",
      async () => {
        throw new Error("fallo de red");
      },
    ],
  ])(
    "deberia devolver cadena vacia sin fallar ante %s",
    async (_caso, protocolo, fetchFn) => {
      const adaptador = new AdaptadorHttpSiu({
        fetchFn,
        demoraMinimaMs: 0,
        obtenerHtmlDocumento: () => "",
        obtenerProtocolo: () => protocolo,
        obtenerOrigen: () => "https://autogestion.untref.edu.ar",
      });

      expect(await adaptador.obtenerHtmlOptativasPorElemento("5087")).toBe("");
      expect(await adaptador.obtenerHtmlCorrelativasPorElemento("1558")).toBe(
        "",
      );
    },
  );

  test.each([
    ['{"cod":1,"cont":"<table>A</table>"}', "<table>A</table>"],
    ['{"content":"<table>B</table>"}', "<table>B</table>"],
    ["{json-invalido}", "{json-invalido}"],
    ["<table>C</table>", "<table>C</table>"],
  ])(
    "deberia extraer HTML de la respuesta SIU '%s' como '%s'",
    (respuestaCruda, esperado) => {
      const adaptador = new AdaptadorHttpSiu({
        obtenerProtocolo: () => "file:",
      });

      expect(adaptador.extraerHtmlDeRespuestaSiu(respuestaCruda)).toBe(
        esperado,
      );
    },
  );
});

import { Materia } from "../../app/dominio/Materia";

describe("Materia", () => {
  test("deberia crear una materia con su nombre, anio y cuatrimestre", () => {
    const materia = new Materia("Algoritmos y Programación I (1701)", 1, 1);

    expect(materia.obtenerNombre()).toBe("Algoritmos y Programación I (1701)");
    expect(materia.obtenerAnio()).toBe(1);
    expect(materia.obtenerCuatrimestre()).toBe(1);
  });
});

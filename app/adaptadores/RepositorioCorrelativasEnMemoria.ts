import { Materia } from "../dominio/Materia";
import { RepositorioCorrelativas } from "../puertos/RepositorioCorrelativas";

export class RepositorioCorrelativasEnMemoria
  implements RepositorioCorrelativas
{
  private readonly correlativasPorMateria: Map<string, ReadonlyArray<Materia>> =
    new Map();

  public buscarPorMateria(
    nombreMateria: string,
  ): ReadonlyArray<Materia> | null {
    const encontradas = this.correlativasPorMateria.get(nombreMateria);
    if (encontradas === undefined) {
      return null;
    }

    return [...encontradas];
  }

  public guardar(
    nombreMateria: string,
    correlativas: ReadonlyArray<Materia>,
  ): void {
    this.correlativasPorMateria.set(nombreMateria, [...correlativas]);
  }
}

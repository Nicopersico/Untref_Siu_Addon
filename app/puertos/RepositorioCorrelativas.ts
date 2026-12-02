import { Materia } from "../dominio/Materia";

export interface RepositorioCorrelativas {
  buscarPorMateria(nombreMateria: string): ReadonlyArray<Materia> | null;
  guardar(nombreMateria: string, correlativas: ReadonlyArray<Materia>): void;
}

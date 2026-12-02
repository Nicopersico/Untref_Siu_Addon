import { Materia } from "../dominio/Materia";
import { RepositorioCorrelativas } from "../puertos/RepositorioCorrelativas";

export interface AlmacenamientoClaveValor {
  getItem(clave: string): string | null;
  setItem(clave: string, valor: string): void;
}

interface CorrelativaSerializada {
  nombre: string;
  anio: number;
  cuatrimestre: number;
  idElemento: string;
}

export class RepositorioCorrelativasLocalStorage
  implements RepositorioCorrelativas
{
  private static readonly CLAVE_STORAGE = "untref_addon_correlativas_repo_v1";
  private static readonly ANIO_POR_DEFECTO = 1;
  private static readonly CUATRIMESTRE_POR_DEFECTO = 1;
  private static readonly ORIGEN_SIN_SINCRONIZAR = "";
  private static readonly ID_ELEMENTO_POR_DEFECTO = "";

  private readonly almacenamiento: AlmacenamientoClaveValor | null;
  private readonly cacheEnMemoria: Map<string, ReadonlyArray<Materia>> =
    new Map();

  constructor(
    almacenamiento: AlmacenamientoClaveValor | null = RepositorioCorrelativasLocalStorage.resolverStoragePorDefecto(),
  ) {
    this.almacenamiento = almacenamiento;
    this.cargarDesdeAlmacenamiento();
  }

  public buscarPorMateria(
    nombreMateria: string,
  ): ReadonlyArray<Materia> | null {
    const encontradas = this.cacheEnMemoria.get(nombreMateria);
    if (encontradas === undefined) {
      return null;
    }

    return [...encontradas];
  }

  public guardar(
    nombreMateria: string,
    correlativas: ReadonlyArray<Materia>,
  ): void {
    this.cacheEnMemoria.set(nombreMateria, [...correlativas]);
    this.persistirEnAlmacenamiento();
  }

  private cargarDesdeAlmacenamiento(): void {
    if (!this.almacenamiento) {
      return;
    }

    try {
      const textoGuardado = this.almacenamiento.getItem(
        RepositorioCorrelativasLocalStorage.CLAVE_STORAGE,
      );
      if (!textoGuardado) {
        return;
      }

      const registro = JSON.parse(textoGuardado) as Record<
        string,
        CorrelativaSerializada[]
      >;
      this.hidratarCacheDesdeRegistro(registro);
    } catch {
      // Ignorar almacenamiento corrupto o inaccesible
    }
  }

  private hidratarCacheDesdeRegistro(
    registro: Record<string, CorrelativaSerializada[]>,
  ): void {
    for (const [nombreMateria, listaSerializada] of Object.entries(registro)) {
      if (!Array.isArray(listaSerializada)) {
        continue;
      }

      const correlativas = listaSerializada.map((item) =>
        this.deserializarMateria(item),
      );
      this.cacheEnMemoria.set(nombreMateria, correlativas);
    }
  }

  private persistirEnAlmacenamiento(): void {
    if (!this.almacenamiento) {
      return;
    }

    try {
      const registro: Record<string, CorrelativaSerializada[]> = {};
      for (const [nombreMateria, correlativas] of this.cacheEnMemoria.entries()) {
        registro[nombreMateria] = correlativas.map((materia) =>
          this.serializarMateria(materia),
        );
      }

      this.almacenamiento.setItem(
        RepositorioCorrelativasLocalStorage.CLAVE_STORAGE,
        JSON.stringify(registro),
      );
    } catch {
      // Ignorar si el almacenamiento no permite escritura
    }
  }

  private serializarMateria(materia: Materia): CorrelativaSerializada {
    return {
      nombre: materia.obtenerNombre(),
      anio: materia.obtenerAnio(),
      cuatrimestre: materia.obtenerCuatrimestre(),
      idElemento: materia.obtenerIdElemento(),
    };
  }

  private deserializarMateria(item: CorrelativaSerializada): Materia {
    return new Materia(
      item.nombre,
      item.anio ?? RepositorioCorrelativasLocalStorage.ANIO_POR_DEFECTO,
      item.cuatrimestre ??
        RepositorioCorrelativasLocalStorage.CUATRIMESTRE_POR_DEFECTO,
      RepositorioCorrelativasLocalStorage.ORIGEN_SIN_SINCRONIZAR,
      item.idElemento ??
        RepositorioCorrelativasLocalStorage.ID_ELEMENTO_POR_DEFECTO,
    );
  }

  private static resolverStoragePorDefecto(): AlmacenamientoClaveValor | null {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        return window.localStorage;
      }
    } catch {
      return null;
    }
    return null;
  }
}

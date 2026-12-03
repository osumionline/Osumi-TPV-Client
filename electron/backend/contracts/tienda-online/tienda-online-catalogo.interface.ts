/** Valores comerciales recuperados de SQLite. */
export interface TiendaOnlineCatalogoRecord {
  readonly localizador: number;
  readonly stock: number;
  readonly priceCents: number;
  readonly discountPriceCents: number | null;
  readonly activo: boolean;
}

/** Referencia comercial normalizada para el protocolo remoto. */
export interface TiendaOnlineCatalogoItem {
  readonly localizador: string;
  readonly stock: number;
  readonly priceCents: number;
  readonly discountPriceCents: number | null;
}

/**
 * Obtiene un snapshot comercial del catálogo local.
 *
 * No mantiene cursores ni modifica existencias.
 */
export interface TiendaOnlineCatalogoRepository {
  readSnapshot(): Promise<readonly TiendaOnlineCatalogoRecord[]>;
}

/**
 * Operaciones remotas de publicación.
 *
 * Las respuestas externas se mantienen como unknown
 * hasta que hayan superado la validación del protocolo.
 */
export interface TiendaOnlineCatalogoClient {
  catalogState(): Promise<unknown>;

  publishCatalog(revision: string, items: readonly TiendaOnlineCatalogoItem[]): Promise<unknown>;

  completeCatalog(revision: string, localizadores: readonly string[]): Promise<unknown>;
}

export type TiendaOnlineCatalogoEstado =
  | 'completed'
  | 'orders-not-ready'
  | 'pending-orders'
  | 'conflict'
  | 'invalid-local-data'
  | 'technical-error';

export type TiendaOnlineCatalogoFase = 'state' | 'snapshot' | 'publish' | 'complete';

export interface TiendaOnlineCatalogoResultado {
  readonly estado: TiendaOnlineCatalogoEstado;
  readonly lotes: number;
  readonly actualizados: number;
  readonly noEncontrados: number;
  readonly ambiguos: readonly string[];
  readonly localizadorInvalido: string | null;
  readonly faseError: TiendaOnlineCatalogoFase | null;
}

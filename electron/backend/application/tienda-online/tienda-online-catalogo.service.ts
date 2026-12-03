import type {
  TiendaOnlineCatalogoClient,
  TiendaOnlineCatalogoEstado,
  TiendaOnlineCatalogoFase,
  TiendaOnlineCatalogoItem,
  TiendaOnlineCatalogoRecord,
  TiendaOnlineCatalogoRepository,
  TiendaOnlineCatalogoResultado,
} from '@backend/contracts/tienda-online/tienda-online-catalogo.interface';

const BATCH_SIZE: number = 100;
const MAX_STOCK: number = 2_147_483_647;
const MAX_PRICE_CENTS: number = 9_999_999;
const MAX_LOCALIZADORES: number = 50_000;

interface CatalogoItemResult {
  readonly localizador: string;
  readonly status: 'updated' | 'not-found' | 'ambiguous';
}

type CatalogoBatchResult =
  | {
      readonly status: 'pending-orders' | 'conflict';
    }
  | {
      readonly status: 'ok';
      readonly revision: string;
      readonly items: readonly CatalogoItemResult[];
    };

/** Construye un resultado sin publicaciones realizadas. */
export function createEmptyCatalogoResult(
  estado: TiendaOnlineCatalogoEstado,
): TiendaOnlineCatalogoResultado {
  return {
    estado,
    lotes: 0,
    actualizados: 0,
    noEncontrados: 0,
    ambiguos: [],
    localizadorInvalido: null,
    faseError: null,
  };
}

/**
 * Publica existencias y precios absolutos del TPV.
 *
 * No persiste revisiones ni snapshots anteriores.
 * Una nueva ejecución siempre comienza consultando
 * el estado remoto y leyendo los valores locales.
 */
export class TiendaOnlineCatalogoService {
  constructor(
    private readonly repository: TiendaOnlineCatalogoRepository,
    private readonly client: TiendaOnlineCatalogoClient,
  ) {}

  /**
   * Realiza una pasada de publicación de catálogo.
   *
   * La revisión se obtiene antes de leer SQLite.
   * Los lotes se publican secuencialmente y cada uno
   * utiliza la revisión confirmada por el anterior.
   */
  async runOnce(): Promise<TiendaOnlineCatalogoResultado> {
    let lotes: number = 0;
    let actualizados: number = 0;
    let noEncontrados: number = 0;
    const ambiguos: string[] = [];

    let fase: TiendaOnlineCatalogoFase = 'state';

    const finish = (
      estado: TiendaOnlineCatalogoEstado,
      localizadorInvalido: string | null = null,
      faseError: TiendaOnlineCatalogoFase | null = null,
    ): TiendaOnlineCatalogoResultado => ({
      estado,
      lotes,
      actualizados,
      noEncontrados,
      ambiguos,
      localizadorInvalido,
      faseError,
    });

    try {
      const state: unknown = await this.client.catalogState();

      const initialRevision: string | null = this.parseState(state);

      if (initialRevision === null) {
        return finish('pending-orders');
      }

      let revision: string = initialRevision;

      fase = 'snapshot';

      const records: readonly TiendaOnlineCatalogoRecord[] = await this.repository.readSnapshot();

      const items: TiendaOnlineCatalogoItem[] = [];
      const seen: Set<string> = new Set<string>();
      const localizadoresActivos: string[] = [];

      /*
       * Validamos el snapshot completo antes de enviar
       * el primer lote.
       */
      for (const record of records) {
        const item: TiendaOnlineCatalogoItem | null = this.normalizeItem(record);

        if (item === null || seen.has(item.localizador)) {
          return finish('invalid-local-data', String(record.localizador));
        }

        seen.add(item.localizador);
        items.push(item);
        if (record.activo) {
          localizadoresActivos.push(item.localizador);
        }
      }

      if (localizadoresActivos.length > MAX_LOCALIZADORES) {
        return finish('invalid-local-data', null, 'snapshot');
      }

      fase = 'publish';

      for (let offset: number = 0; offset < items.length; offset += BATCH_SIZE) {
        const batch: readonly TiendaOnlineCatalogoItem[] = items.slice(offset, offset + BATCH_SIZE);

        const payload: unknown = await this.client.publishCatalog(revision, batch);

        const result: CatalogoBatchResult = this.parseBatch(payload, revision, batch);

        if (result.status !== 'ok') {
          return finish(result.status);
        }

        lotes += 1;

        for (const item of result.items) {
          switch (item.status) {
            case 'updated':
              actualizados += 1;
              break;

            case 'not-found':
              noEncontrados += 1;
              break;

            case 'ambiguous':
              ambiguos.push(item.localizador);
              break;
          }
        }

        revision = result.revision;
      }

      fase = 'complete';

      const completion: unknown = await this.client.completeCatalog(revision, localizadoresActivos);

      const completionStatus = this.parseCompletion(
        completion,
        revision,
        localizadoresActivos.length,
      );

      return finish(completionStatus);
    } catch {
      /*
       * No reintentamos una petición cuyo resultado
       * remoto puede ser desconocido.
       *
       * Conservamos solamente los lotes cuya respuesta
       * ha sido recibida y validada expresamente.
       */
      return finish('technical-error', null, fase);
    }
  }

  /**
   * Normaliza los valores comerciales de SQLite
   * según los límites acordados en el protocolo.
   */
  private normalizeItem(record: TiendaOnlineCatalogoRecord): TiendaOnlineCatalogoItem | null {
    if (
      typeof record.activo !== 'boolean' ||
      !Number.isSafeInteger(record.localizador) ||
      record.localizador <= 0 ||
      !Number.isSafeInteger(record.stock) ||
      record.stock > MAX_STOCK ||
      !Number.isSafeInteger(record.priceCents) ||
      record.priceCents < 0 ||
      record.priceCents > MAX_PRICE_CENTS
    ) {
      return null;
    }

    const discount: number | null =
      record.discountPriceCents === 0 ? null : record.discountPriceCents;

    if (
      discount !== null &&
      (!Number.isSafeInteger(discount) || discount <= 0 || discount >= record.priceCents)
    ) {
      return null;
    }

    return {
      localizador: String(record.localizador),
      stock: record.activo ? Math.max(0, record.stock) : 0,
      priceCents: record.priceCents,
      discountPriceCents: discount,
    };
  }

  /**
   * Valida la respuesta de consulta de catálogo.
   *
   * NULL significa que todavía existen pedidos
   * pendientes de confirmación por el TPV.
   */
  private parseState(payload: unknown): string | null {
    if (!this.isRecord(payload) || payload['version'] !== 1) {
      throw new Error('La respuesta de estado del catálogo no es válida.');
    }

    const status: unknown = payload['status'];
    const revision: unknown = payload['revision'];

    if (status === 'pending-orders' && revision === null) {
      return null;
    }

    if (status === 'ok' && this.isRevision(revision)) {
      return revision;
    }

    throw new Error('La revisión remota del catálogo no es válida.');
  }

  /**
   * Valida completamente la respuesta de un lote.
   *
   * Debe existir exactamente un resultado por cada
   * referencia enviada, sin duplicados ni referencias
   * ajenas a la petición.
   */
  private parseBatch(
    payload: unknown,
    previousRevision: string,
    batch: readonly TiendaOnlineCatalogoItem[],
  ): CatalogoBatchResult {
    if (!this.isRecord(payload) || payload['version'] !== 1 || !Array.isArray(payload['items'])) {
      throw new Error('La respuesta de publicación del catálogo no es válida.');
    }

    const status: unknown = payload['status'];
    const revision: unknown = payload['revision'];

    const responseItems: readonly unknown[] = payload['items'];

    if (status === 'pending-orders' || status === 'conflict') {
      if (revision !== null || responseItems.length !== 0) {
        throw new Error('La respuesta de conflicto de catálogo no es coherente.');
      }

      return { status };
    }

    if (
      status !== 'ok' ||
      !this.isRevision(revision) ||
      revision === previousRevision ||
      responseItems.length !== batch.length
    ) {
      throw new Error('La confirmación del lote de catálogo no es válida.');
    }

    const remaining: Set<string> = new Set<string>(
      batch.map((item: TiendaOnlineCatalogoItem): string => item.localizador),
    );

    const items: CatalogoItemResult[] = [];

    for (const responseItem of responseItems) {
      if (!this.isRecord(responseItem)) {
        throw new Error('El resultado individual de catálogo no es válido.');
      }

      const localizador: unknown = responseItem['localizador'];

      const itemStatus: unknown = responseItem['status'];

      if (
        typeof localizador !== 'string' ||
        !remaining.delete(localizador) ||
        (itemStatus !== 'updated' && itemStatus !== 'not-found' && itemStatus !== 'ambiguous')
      ) {
        throw new Error('La respuesta contiene una referencia de catálogo no válida.');
      }

      items.push({
        localizador,
        status: itemStatus,
      });
    }

    return {
      status: 'ok',
      revision,
      items,
    };
  }

  /**
   * Comprueba la consolidación expresa del último
   * listado completo de localizadores.
   *
   * Una respuesta incorrecta no equivale a una
   * publicación completada.
   */
  private parseCompletion(
    payload: unknown,
    previousRevision: string,
    expectedCount: number,
  ): 'completed' | 'pending-orders' | 'conflict' {
    if (!this.isRecord(payload) || payload['version'] !== 1) {
      throw new Error('La respuesta de consolidación del catálogo no es válida.');
    }

    const status: unknown = payload['status'];
    const revision: unknown = payload['revision'];
    const count: unknown = payload['count'];

    if (status === 'pending-orders' || status === 'conflict') {
      if (revision !== null || count !== 0) {
        throw new Error('La respuesta de conflicto de consolidación no es coherente.');
      }

      return status;
    }

    if (
      status !== 'ok' ||
      !this.isRevision(revision) ||
      revision === previousRevision ||
      count !== expectedCount
    ) {
      throw new Error('La confirmación del listado de localizadores no es válida.');
    }

    return 'completed';
  }

  /** Comprueba el formato de una revisión remota. */
  private isRevision(value: unknown): value is string {
    return typeof value === 'string' && value.length === 32 && /^[a-f0-9]{32}$/.test(value);
  }

  /** Comprueba que un valor es un objeto JSON. */
  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
}

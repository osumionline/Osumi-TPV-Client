import type {
  TiendaOnlineCatalogoRecord,
  TiendaOnlineCatalogoRepository,
} from '@backend/contracts/tienda-online/tienda-online-catalogo.interface';
import TypeOrmApplicationDatabase from '@infrastructure/database/typeorm/typeorm-application-database';
import type { DataSource } from 'typeorm';

interface CatalogoDatabaseRow {
  readonly localizador: number;
  readonly stock: number;
  readonly price_cents: number;
  readonly discount_price_cents: number | null;
  readonly activo: number;
}

/**
 * Recupera los valores comerciales del catálogo local
 * necesarios para sincronizar la tienda online.
 *
 * Los artículos eliminados conservan su localizador,
 * pero se publican sin existencias.
 */
export default class TypeOrmTiendaOnlineCatalogoRepository implements TiendaOnlineCatalogoRepository {
  constructor(private readonly applicationDatabase: TypeOrmApplicationDatabase) {}

  /**
   * Obtiene una referencia por localizador mediante
   * una única consulta SQLite.
   *
   * Incluye artículos activos y eliminados, dando
   * prioridad al activo cuando se reutiliza el
   * localizador de un artículo histórico.
   */
  async readSnapshot(): Promise<readonly TiendaOnlineCatalogoRecord[]> {
    const dataSource: DataSource = await this.applicationDatabase.connect();

    const rows: readonly CatalogoDatabaseRow[] = (await dataSource.query(`
      WITH ranked_articles AS (
        SELECT
          localizador,
          CASE
            WHEN deleted_at IS NOT NULL THEN 0
            ELSE stock
          END AS stock,
          CASE
            WHEN deleted_at IS NULL THEN 1
            ELSE 0
          END AS activo,
          pvp_cents AS price_cents,
          pvp_descuento_cents AS discount_price_cents,
          ROW_NUMBER() OVER (
            PARTITION BY localizador
            ORDER BY
              CASE
                WHEN deleted_at IS NULL THEN 0
                ELSE 1
              END,
              id DESC
          ) AS position
        FROM articulo
        WHERE localizador > 0
      )
      SELECT
        localizador,
        stock,
        activo,
        price_cents,
        discount_price_cents
      FROM ranked_articles
      WHERE position = 1
      ORDER BY localizador
    `)) as readonly CatalogoDatabaseRow[];

    return rows.map((row: CatalogoDatabaseRow): TiendaOnlineCatalogoRecord => ({
      localizador: row.localizador,
      stock: row.stock,
      priceCents: row.price_cents,
      discountPriceCents: row.discount_price_cents,
      activo: row.activo === 1,
    }));
  }
}

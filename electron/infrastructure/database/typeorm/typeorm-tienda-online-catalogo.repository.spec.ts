import completeDatabaseSchema from '@infrastructure/database/schema/complete-database-schema';
import TypeOrmApplicationDatabase from '@infrastructure/database/typeorm/typeorm-application-database';
import TypeOrmDataSourceFactory from '@infrastructure/database/typeorm/typeorm-data-source.factory';
import TypeOrmTiendaOnlineCatalogoRepository from '@infrastructure/database/typeorm/typeorm-tienda-online-catalogo.repository';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DataSource } from 'typeorm';
import { describe, expect, it } from 'vitest';

describe('TypeOrmTiendaOnlineCatalogoRepository', (): void => {
  it('recupera referencias activas y eliminadas sin duplicar localizadores', async (): Promise<void> => {
    const directory: string = await mkdtemp(join(tmpdir(), 'tpv-online-catalogo-'));

    const database = new TypeOrmApplicationDatabase(
      join(directory, 'catalogo.sqlite'),
      new TypeOrmDataSourceFactory(),
    );

    try {
      const dataSource: DataSource = await database.connect();

      for (const schema of completeDatabaseSchema) {
        for (const statement of schema.statements) {
          await dataSource.query(statement);
        }
      }

      await dataSource.query(`
        INSERT INTO marca (id, public_id, nombre)
        VALUES (1, 'marca-1', 'Marca de prueba')
      `);

      await dataSource.query(`
        INSERT INTO articulo (
          id,
          public_id,
          localizador,
          nombre,
          slug,
          id_marca,
          stock,
          pvp_cents,
          pvp_descuento_cents,
          venta_online,
          mostrar_en_web,
          deleted_at
        )
        VALUES
          (
            1, 'articulo-1', 123,
            'Artículo histórico', 'articulo-1',
            1, 15, 1500, NULL, 1, 1,
            '2026-11-01T10:00:00.000Z'
          ),
          (
            2, 'articulo-2', 123,
            'Artículo activo', 'articulo-2',
            1, 7, 1295, 995, 0, 0,
            NULL
          ),
          (
            3, 'articulo-3', 456,
            'Artículo eliminado', 'articulo-3',
            1, 8, 450, NULL, 1, 1,
            '2026-11-02T10:00:00.000Z'
          ),
          (
            4, 'articulo-4', 789,
            'Artículo con stock negativo', 'articulo-4',
            1, -3, 795, NULL, 0, 0,
            NULL
          ),
          (
            5, 'articulo-5', 0,
            'Artículo legacy eliminado', 'articulo-5',
            1, 10, 500, NULL, 0, 0,
            '2026-11-03T10:00:00.000Z'
          ),
          (
            6, 'articulo-6', 456,
            'Último artículo eliminado', 'articulo-6',
            1, 12, 550, NULL, 1, 1,
            '2026-11-04T10:00:00.000Z'
          )
      `);

      const repository = new TypeOrmTiendaOnlineCatalogoRepository(database);

      await expect(repository.readSnapshot()).resolves.toEqual([
        {
          localizador: 123,
          stock: 7,
          priceCents: 1295,
          discountPriceCents: 995,
          activo: true,
        },
        {
          localizador: 456,
          stock: 0,
          priceCents: 550,
          discountPriceCents: null,
          activo: false,
        },
        {
          localizador: 789,
          stock: -3,
          priceCents: 795,
          discountPriceCents: null,
          activo: true,
        },
      ]);

      /*
       * La lectura de catálogo no modifica las
       * existencias ni los registros históricos.
       */
      await expect(
        dataSource.query(`
          SELECT id, stock
          FROM articulo
          ORDER BY id
        `),
      ).resolves.toEqual([
        { id: 1, stock: 15 },
        { id: 2, stock: 7 },
        { id: 3, stock: 8 },
        { id: 4, stock: -3 },
        { id: 5, stock: 10 },
        { id: 6, stock: 12 },
      ]);
    } finally {
      try {
        await database.disconnect();
      } finally {
        await rm(directory, {
          recursive: true,
          force: true,
        });
      }
    }
  });
});

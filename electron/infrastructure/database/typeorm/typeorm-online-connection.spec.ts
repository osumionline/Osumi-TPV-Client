import TypeOrmApplicationDatabase from '@infrastructure/database/typeorm/typeorm-application-database';
import TypeOrmDataSourceFactory from '@infrastructure/database/typeorm/typeorm-data-source.factory';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DataSource, QueryRunner } from 'typeorm';
import { describe, expect, it } from 'vitest';

describe('TypeOrmOnlineConnection', (): void => {
  it('aísla las transacciones presenciales de las operaciones online', async (): Promise<void> => {
    const directory: string = await mkdtemp(join(tmpdir(), 'osumi-tpv-online-db-'));

    const databaseFile: string = join(directory, 'test.sqlite');

    const operationalDatabase = new TypeOrmApplicationDatabase(
      databaseFile,
      new TypeOrmDataSourceFactory(),
    );

    const onlineDatabase = new TypeOrmApplicationDatabase(
      databaseFile,
      new TypeOrmDataSourceFactory(50),
    );

    try {
      const operational: DataSource = await operationalDatabase.connect();

      await operational.query(`
        CREATE TABLE sync_test (
          id INTEGER PRIMARY KEY,
          value TEXT NOT NULL
        )
      `);

      await operational.query('INSERT INTO sync_test (id, value) VALUES (?, ?)', [1, 'original']);

      const online: DataSource = await onlineDatabase.connect();

      expect(online).not.toBe(operational);

      const runner: QueryRunner = operational.createQueryRunner();

      await runner.connect();

      try {
        await runner.startTransaction();

        await runner.query('UPDATE sync_test SET value = ? WHERE id = ?', [
          'presencial-pendiente',
          1,
        ]);

        /*
         * La conexión online no debe observar cambios
         * que todavía no se han confirmado.
         */
        await expect(
          online.query('SELECT value FROM sync_test WHERE id = ?', [1]),
        ).resolves.toEqual([{ value: 'original' }]);

        /*
         * Una escritura online no puede incorporarse
         * accidentalmente a la transacción presencial.
         */
        await expect(
          online.query('INSERT INTO sync_test (id, value) VALUES (?, ?)', [2, 'online']),
        ).rejects.toThrow(/locked|busy/i);

        expect(runner.isTransactionActive).toBe(true);

        /*
         * La escritura presencial se revierte sin
         * afectar a la conexión secundaria.
         */
        await runner.rollbackTransaction();
      } finally {
        if (runner.isTransactionActive) {
          await runner.rollbackTransaction();
        }

        if (!runner.isReleased) {
          await runner.release();
        }
      }

      /*
       * La conexión online puede recuperarse después
       * de desaparecer el bloqueo de escritura.
       */
      await online.query('INSERT INTO sync_test (id, value) VALUES (?, ?)', [2, 'online']);

      await expect(
        operational.query('SELECT id, value FROM sync_test ORDER BY id'),
      ).resolves.toEqual([
        {
          id: 1,
          value: 'original',
        },
        {
          id: 2,
          value: 'online',
        },
      ]);
    } finally {
      try {
        await Promise.all([onlineDatabase.disconnect(), operationalDatabase.disconnect()]);
      } finally {
        await rm(directory, {
          recursive: true,
          force: true,
        });
      }
    }
  });
});

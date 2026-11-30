import { DataSource } from 'typeorm';

export default class TypeOrmDataSourceFactory {
  /**
   * Permite configurar el tiempo de espera ante
   * bloqueos de escritura de SQLite.
   */
  constructor(private readonly writeTimeoutMs: number = 5000) {}

  /**
   * Crea una conexión operativa de lectura/escritura
   * utilizando WAL.
   */
  create(databaseFile: string): DataSource {
    return new DataSource({
      type: 'better-sqlite3',
      database: databaseFile,

      synchronize: false,
      migrationsRun: false,
      logging: ['error'],

      entities: [],
      migrations: [],

      enableWAL: true,
      timeout: this.writeTimeoutMs,
    });
  }

  /**
   * Crea una conexión estrictamente de solo lectura
   * para validar una base SQLite ya existente.
   */
  createReadonly(databaseFile: string): DataSource {
    return new DataSource({
      type: 'better-sqlite3',
      database: databaseFile,

      synchronize: false,
      migrationsRun: false,
      logging: ['error'],

      entities: [],
      migrations: [],

      readonly: true,
      fileMustExist: true,
      enableWAL: false,
      timeout: 5000,
    });
  }
}

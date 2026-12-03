import {
  createEmptyCatalogoResult,
  TiendaOnlineCatalogoService,
} from '@backend/application/tienda-online/tienda-online-catalogo.service';
import type {
  TiendaOnlineCatalogoItem,
  TiendaOnlineCatalogoRecord,
} from '@backend/contracts/tienda-online/tienda-online-catalogo.interface';
import { describe, expect, it, vi } from 'vitest';

const R1: string = '1'.repeat(32);
const R2: string = '2'.repeat(32);
const R3: string = '3'.repeat(32);
const R4: string = '4'.repeat(32);
const R5: string = '5'.repeat(32);

/** Construye un artículo del snapshot local. */
function createRecord(
  localizador: number,
  overrides: Partial<TiendaOnlineCatalogoRecord> = {},
): TiendaOnlineCatalogoRecord {
  return {
    localizador,
    stock: 10,
    priceCents: 1295,
    discountPriceCents: null,
    activo: true,
    ...overrides,
  };
}

/** Construye una respuesta correcta de publicación. */
function createPublished(revision: string, items: readonly TiendaOnlineCatalogoItem[]): unknown {
  return {
    status: 'ok',
    version: 1,
    revision,
    items: items.map((item: TiendaOnlineCatalogoItem) => ({
      localizador: item.localizador,
      status: 'updated',
    })),
  };
}

/** Prepara el servicio con sus fronteras simuladas. */
function createFixture(records: readonly TiendaOnlineCatalogoRecord[] = []) {
  const repository = {
    readSnapshot: vi.fn(async (): Promise<readonly TiendaOnlineCatalogoRecord[]> => records),
  };

  const client = {
    catalogState: vi.fn(async (): Promise<unknown> => ({
      status: 'ok',
      version: 1,
      revision: R1,
    })),

    publishCatalog: vi.fn(
      async (revision: string, items: readonly TiendaOnlineCatalogoItem[]): Promise<unknown> =>
        createPublished(revision === R1 ? R2 : R3, items),
    ),

    completeCatalog: vi.fn(
      async (_revision: string, localizadores: readonly string[]): Promise<unknown> => ({
        status: 'ok',
        version: 1,
        revision: R5,
        count: localizadores.length,
      }),
    ),
  };

  const service = new TiendaOnlineCatalogoService(repository, client);

  return {
    repository,
    client,
    service,
  };
}

describe('TiendaOnlineCatalogoService', (): void => {
  it('obtiene la revisión antes de leer el snapshot local', async (): Promise<void> => {
    const fixture = createFixture([createRecord(123)]);

    const events: string[] = [];

    fixture.client.catalogState.mockImplementationOnce(async (): Promise<unknown> => {
      events.push('state');

      return {
        status: 'ok',
        version: 1,
        revision: R1,
      };
    });

    fixture.repository.readSnapshot.mockImplementationOnce(
      async (): Promise<readonly TiendaOnlineCatalogoRecord[]> => {
        events.push('snapshot');

        return [createRecord(123)];
      },
    );

    fixture.client.publishCatalog.mockImplementationOnce(
      async (_revision, items): Promise<unknown> => {
        events.push('publish');

        return createPublished(R2, items);
      },
    );

    await fixture.service.runOnce();

    expect(events).toEqual(['state', 'snapshot', 'publish']);
  });

  it('no lee SQLite cuando existen pedidos pendientes', async (): Promise<void> => {
    const fixture = createFixture();

    fixture.client.catalogState.mockResolvedValueOnce({
      status: 'pending-orders',
      version: 1,
      revision: null,
    });

    await expect(fixture.service.runOnce()).resolves.toEqual(
      createEmptyCatalogoResult('pending-orders'),
    );

    expect(fixture.repository.readSnapshot).not.toHaveBeenCalled();

    expect(fixture.client.publishCatalog).not.toHaveBeenCalled();

    expect(fixture.client.completeCatalog).not.toHaveBeenCalled();
  });

  it('no publica lotes vacíos', async (): Promise<void> => {
    const fixture = createFixture();

    await expect(fixture.service.runOnce()).resolves.toEqual(
      createEmptyCatalogoResult('completed'),
    );

    expect(fixture.client.publishCatalog).not.toHaveBeenCalled();
    expect(fixture.client.completeCatalog).toHaveBeenCalledExactlyOnceWith(R1, []);
  });

  it('normaliza el stock negativo y conserva los precios en céntimos', async (): Promise<void> => {
    const fixture = createFixture([
      createRecord(123, {
        stock: -3,
        discountPriceCents: 995,
      }),
      createRecord(456, {
        stock: 5,
        discountPriceCents: 0,
      }),
    ]);

    await expect(fixture.service.runOnce()).resolves.toMatchObject({
      estado: 'completed',
      lotes: 1,
      actualizados: 2,
    });

    expect(fixture.client.publishCatalog).toHaveBeenCalledExactlyOnceWith(R1, [
      {
        localizador: '123',
        stock: 0,
        priceCents: 1295,
        discountPriceCents: 995,
      },
      {
        localizador: '456',
        stock: 5,
        priceCents: 1295,
        discountPriceCents: null,
      },
    ]);
  });

  it('publica lotes de cien referencias encadenando revisiones', async (): Promise<void> => {
    const fixture = createFixture(
      Array.from({ length: 205 }, (_, index): TiendaOnlineCatalogoRecord =>
        createRecord(index + 1),
      ),
    );

    fixture.client.publishCatalog
      .mockImplementationOnce(async (_revision, items): Promise<unknown> =>
        createPublished(R2, items),
      )
      .mockImplementationOnce(async (_revision, items): Promise<unknown> =>
        createPublished(R3, items),
      )
      .mockImplementationOnce(async (_revision, items): Promise<unknown> =>
        createPublished(R4, items),
      );

    await expect(fixture.service.runOnce()).resolves.toMatchObject({
      estado: 'completed',
      lotes: 3,
      actualizados: 205,
    });

    const calls = fixture.client.publishCatalog.mock.calls;

    expect(calls.map(([revision]) => revision)).toEqual([R1, R2, R3]);

    expect(calls.map(([, items]) => items.length)).toEqual([100, 100, 5]);

    expect(fixture.client.completeCatalog).toHaveBeenCalledExactlyOnceWith(
      R4,
      Array.from({ length: 205 }, (_, index): string => String(index + 1)),
    );
  });

  it.each(['conflict', 'pending-orders'] as const)(
    'interrumpe la publicación ante %s',
    async (status): Promise<void> => {
      const fixture = createFixture(
        Array.from({ length: 205 }, (_, index): TiendaOnlineCatalogoRecord =>
          createRecord(index + 1),
        ),
      );

      fixture.client.publishCatalog
        .mockImplementationOnce(async (_revision, items): Promise<unknown> =>
          createPublished(R2, items),
        )
        .mockResolvedValueOnce({
          status,
          version: 1,
          revision: null,
          items: [],
        });

      await expect(fixture.service.runOnce()).resolves.toMatchObject({
        estado: status,
        lotes: 1,
        actualizados: 100,
      });

      expect(fixture.client.publishCatalog).toHaveBeenCalledTimes(2);

      expect(fixture.client.completeCatalog).not.toHaveBeenCalled();
    },
  );

  it('recupera una publicación fallida utilizando un snapshot nuevo', async (): Promise<void> => {
    const fixture = createFixture([createRecord(123)]);

    fixture.client.publishCatalog.mockRejectedValueOnce(new Error('Respuesta HTTP perdida.'));

    await expect(fixture.service.runOnce()).resolves.toMatchObject({
      estado: 'technical-error',
      lotes: 0,
      faseError: 'publish',
    });

    fixture.client.catalogState.mockResolvedValueOnce({
      status: 'ok',
      version: 1,
      revision: R2,
    });

    fixture.repository.readSnapshot.mockResolvedValueOnce([createRecord(123, { stock: 4 })]);

    await expect(fixture.service.runOnce()).resolves.toMatchObject({
      estado: 'completed',
      actualizados: 1,
    });

    expect(fixture.client.publishCatalog).toHaveBeenNthCalledWith(2, R2, [
      {
        localizador: '123',
        stock: 4,
        priceCents: 1295,
        discountPriceCents: null,
      },
    ]);

    expect(fixture.repository.readSnapshot).toHaveBeenCalledTimes(2);
  });

  it('distingue referencias actualizadas, desconocidas y ambiguas', async (): Promise<void> => {
    const fixture = createFixture([createRecord(123), createRecord(456), createRecord(789)]);

    fixture.client.publishCatalog.mockResolvedValueOnce({
      status: 'ok',
      version: 1,
      revision: R2,
      items: [
        {
          localizador: '123',
          status: 'updated',
        },
        {
          localizador: '456',
          status: 'not-found',
        },
        {
          localizador: '789',
          status: 'ambiguous',
        },
      ],
    });

    await expect(fixture.service.runOnce()).resolves.toMatchObject({
      estado: 'completed',
      lotes: 1,
      actualizados: 1,
      noEncontrados: 1,
      ambiguos: ['789'],
    });
  });

  it('valida todos los artículos antes de publicar el primer lote', async (): Promise<void> => {
    const fixture = createFixture([
      ...Array.from({ length: 100 }, (_, index): TiendaOnlineCatalogoRecord =>
        createRecord(index + 1),
      ),
      createRecord(101, {
        discountPriceCents: 2000,
      }),
    ]);

    await expect(fixture.service.runOnce()).resolves.toMatchObject({
      estado: 'invalid-local-data',
      lotes: 0,
      localizadorInvalido: '101',
    });

    expect(fixture.client.publishCatalog).not.toHaveBeenCalled();

    expect(fixture.client.completeCatalog).not.toHaveBeenCalled();
  });

  it('rechaza localizadores duplicados en el snapshot', async (): Promise<void> => {
    const fixture = createFixture([createRecord(123), createRecord(123)]);

    await expect(fixture.service.runOnce()).resolves.toMatchObject({
      estado: 'invalid-local-data',
      localizadorInvalido: '123',
    });

    expect(fixture.client.publishCatalog).not.toHaveBeenCalled();
  });

  it.each([
    {
      status: 'ok',
      version: 2,
      revision: R1,
    },
    {
      status: 'ok',
      version: 1,
      revision: 'incorrecta',
    },
    {
      status: 'pending-orders',
      version: 1,
      revision: R1,
    },
    null,
  ])('rechaza un estado remoto incompatible: %j', async (payload): Promise<void> => {
    const fixture = createFixture();

    fixture.client.catalogState.mockResolvedValueOnce(payload);

    await expect(fixture.service.runOnce()).resolves.toMatchObject({
      estado: 'technical-error',
      faseError: 'state',
    });

    expect(fixture.repository.readSnapshot).not.toHaveBeenCalled();
  });

  it.each([
    {
      revision: R1,
      items: [
        { localizador: '123', status: 'updated' },
        { localizador: '456', status: 'updated' },
      ],
    },
    {
      revision: R2,
      items: [{ localizador: '123', status: 'updated' }],
    },
    {
      revision: R2,
      items: [
        { localizador: '123', status: 'updated' },
        { localizador: '123', status: 'updated' },
      ],
    },
    {
      revision: R2,
      items: [
        { localizador: '123', status: 'updated' },
        { localizador: '999', status: 'updated' },
      ],
    },
    {
      revision: R2,
      items: [
        { localizador: '123', status: 'updated' },
        { localizador: '456', status: 'unknown' },
      ],
    },
  ])('rechaza una confirmación de lote incoherente: %j', async (payload): Promise<void> => {
    const fixture = createFixture([createRecord(123), createRecord(456)]);

    fixture.client.publishCatalog.mockResolvedValueOnce({
      status: 'ok',
      version: 1,
      ...payload,
    });

    await expect(fixture.service.runOnce()).resolves.toMatchObject({
      estado: 'technical-error',
      faseError: 'publish',
      lotes: 0,
      actualizados: 0,
    });

    expect(fixture.client.completeCatalog).not.toHaveBeenCalled();
  });

  it('consolida solamente los localizadores de artículos activos', async (): Promise<void> => {
    const fixture = createFixture([
      createRecord(123, {
        stock: 8,
      }),
      createRecord(456, {
        stock: 0,
      }),
      createRecord(789, {
        stock: 12,
        activo: false,
      }),
      createRecord(999, {
        stock: -2,
      }),
    ]);

    await expect(fixture.service.runOnce()).resolves.toMatchObject({
      estado: 'completed',
      lotes: 1,
      actualizados: 4,
    });

    expect(fixture.client.publishCatalog).toHaveBeenCalledExactlyOnceWith(R1, [
      {
        localizador: '123',
        stock: 8,
        priceCents: 1295,
        discountPriceCents: null,
      },
      {
        localizador: '456',
        stock: 0,
        priceCents: 1295,
        discountPriceCents: null,
      },
      {
        localizador: '789',
        stock: 0,
        priceCents: 1295,
        discountPriceCents: null,
      },
      {
        localizador: '999',
        stock: 0,
        priceCents: 1295,
        discountPriceCents: null,
      },
    ]);

    expect(fixture.client.completeCatalog).toHaveBeenCalledExactlyOnceWith(R2, [
      '123',
      '456',
      '999',
    ]);
  });

  it.each(['conflict', 'pending-orders'] as const)(
    'conserva los lotes confirmados cuando la consolidación devuelve %s',
    async (status): Promise<void> => {
      const fixture = createFixture([createRecord(123)]);

      fixture.client.completeCatalog.mockResolvedValueOnce({
        status,
        version: 1,
        revision: null,
        count: 0,
      });

      await expect(fixture.service.runOnce()).resolves.toMatchObject({
        estado: status,
        lotes: 1,
        actualizados: 1,
        faseError: null,
      });

      expect(fixture.client.completeCatalog).toHaveBeenCalledExactlyOnceWith(R2, ['123']);
    },
  );

  it('reconstruye el listado desde SQLite tras una consolidación fallida', async (): Promise<void> => {
    const fixture = createFixture([createRecord(123)]);

    fixture.client.completeCatalog.mockRejectedValueOnce(new Error('Respuesta perdida.'));

    await expect(fixture.service.runOnce()).resolves.toMatchObject({
      estado: 'technical-error',
      faseError: 'complete',
      lotes: 1,
      actualizados: 1,
    });

    fixture.client.catalogState.mockResolvedValueOnce({
      status: 'ok',
      version: 1,
      revision: R3,
    });

    fixture.repository.readSnapshot.mockResolvedValueOnce([createRecord(456)]);

    fixture.client.publishCatalog.mockImplementationOnce(
      async (_revision, items): Promise<unknown> => createPublished(R4, items),
    );

    await expect(fixture.service.runOnce()).resolves.toMatchObject({
      estado: 'completed',
      lotes: 1,
      actualizados: 1,
    });

    expect(fixture.client.completeCatalog).toHaveBeenNthCalledWith(1, R2, ['123']);

    expect(fixture.client.completeCatalog).toHaveBeenNthCalledWith(2, R4, ['456']);

    expect(fixture.repository.readSnapshot).toHaveBeenCalledTimes(2);
  });

  it.each([
    {
      status: 'ok',
      version: 1,
      revision: R2,
      count: 1,
    },
    {
      status: 'ok',
      version: 1,
      revision: R5,
      count: 0,
    },
    {
      status: 'ok',
      version: 2,
      revision: R5,
      count: 1,
    },
    {
      status: 'conflict',
      version: 1,
      revision: R5,
      count: 0,
    },
    {
      status: 'pending-orders',
      version: 1,
      revision: null,
      count: 1,
    },
    null,
  ])('rechaza una confirmación de listado incompatible: %j', async (payload): Promise<void> => {
    const fixture = createFixture([createRecord(123)]);

    fixture.client.completeCatalog.mockResolvedValueOnce(payload);

    await expect(fixture.service.runOnce()).resolves.toMatchObject({
      estado: 'technical-error',
      faseError: 'complete',
      lotes: 1,
      actualizados: 1,
    });
  });

  it('rechaza un listado excesivamente grande antes de publicar existencias', async (): Promise<void> => {
    const fixture = createFixture(
      Array.from({ length: 50_001 }, (_, index): TiendaOnlineCatalogoRecord =>
        createRecord(index + 1),
      ),
    );

    await expect(fixture.service.runOnce()).resolves.toMatchObject({
      estado: 'invalid-local-data',
      faseError: 'snapshot',
      lotes: 0,
      actualizados: 0,
    });

    expect(fixture.client.publishCatalog).not.toHaveBeenCalled();

    expect(fixture.client.completeCatalog).not.toHaveBeenCalled();
  });
});

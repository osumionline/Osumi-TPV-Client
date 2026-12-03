import HttpTiendaOnlinePedidosClient from '@infrastructure/tienda-online/http-tienda-online-pedidos.client';
import { describe, expect, it } from 'vitest';

type FetchInput = Parameters<typeof globalThis.fetch>[0];

const TOKEN: string = 'a'.repeat(64);

/** Construye una respuesta HTTP JSON para las pruebas. */
function jsonResponse(payload: unknown, status: number = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('HttpTiendaOnlinePedidosClient', (): void => {
  it('consulta pedidos usando POST, cursor y Bearer', async (): Promise<void> => {
    let capturedInput: FetchInput | null = null;
    let capturedInit: RequestInit | undefined;

    const mockFetch: typeof globalThis.fetch = async (
      input: FetchInput,
      init?: RequestInit,
    ): Promise<Response> => {
      capturedInput = input;
      capturedInit = init;

      return jsonResponse({
        status: 'ok',
        version: 1,
        orders: [],
      });
    };

    const client = new HttpTiendaOnlinePedidosClient(
      'https://tienda.example/api/',
      TOKEN,
      mockFetch,
    );

    const response = await client.pending(25);

    expect(capturedInput).toBe('https://tienda.example/api/tpv/orders/pending');
    expect(capturedInit?.method).toBe('POST');
    expect(capturedInit?.redirect).toBe('error');
    expect(capturedInit?.cache).toBe('no-store');

    const headers = new Headers(capturedInit?.headers);

    expect(headers.get('Authorization')).toBe(`Bearer ${TOKEN}`);
    expect(headers.get('Content-Type')).toBe('application/json');
    expect(JSON.parse(String(capturedInit?.body))).toEqual({
      afterId: 25,
    });

    expect(response).toEqual({
      status: 'ok',
      version: 1,
      orders: [],
    });
  });

  it('permite un ACK únicamente con confirmación explícita', async (): Promise<void> => {
    let capturedBody: unknown = null;
    let capturedUrl: FetchInput | null = null;

    const mockFetch: typeof globalThis.fetch = async (
      input: FetchInput,
      init?: RequestInit,
    ): Promise<Response> => {
      capturedUrl = input;
      capturedBody = JSON.parse(String(init?.body)) as unknown;

      return jsonResponse({
        status: 'ok',
        acknowledged: true,
      });
    };

    const client = new HttpTiendaOnlinePedidosClient('https://tienda.example', TOKEN, mockFetch);

    await expect(client.acknowledge(123)).resolves.toBeUndefined();

    expect(capturedUrl).toBe('https://tienda.example/tpv/orders/ack');
    expect(capturedBody).toEqual({ id: 123 });
  });

  it('rechaza un ACK no confirmado', async (): Promise<void> => {
    const mockFetch: typeof globalThis.fetch = async (): Promise<Response> =>
      jsonResponse({
        status: 'error',
        acknowledged: false,
      });

    const client = new HttpTiendaOnlinePedidosClient('https://tienda.example', TOKEN, mockFetch);

    await expect(client.acknowledge(123)).rejects.toThrow('no ha confirmado la recepción del ACK');
  });

  it('rechaza errores HTTP sin incluir el secreto', async (): Promise<void> => {
    const mockFetch: typeof globalThis.fetch = async (): Promise<Response> =>
      jsonResponse({ status: 'error' }, 403);

    const client = new HttpTiendaOnlinePedidosClient('https://tienda.example', TOKEN, mockFetch);

    const error: unknown = await client.pending(0).catch((reason: unknown): unknown => reason);

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toContain('HTTP 403');
    expect((error as Error).message).not.toContain(TOKEN);
  });

  it('rechaza JSON incorrecto y fallos de conexión', async (): Promise<void> => {
    const invalidFetch: typeof globalThis.fetch = async (): Promise<Response> =>
      new Response('No es JSON', { status: 200 });

    const invalidClient = new HttpTiendaOnlinePedidosClient(
      'https://tienda.example',
      TOKEN,
      invalidFetch,
    );

    await expect(invalidClient.pending(0)).rejects.toThrow(
      'no ha devuelto un documento JSON válido',
    );

    const failingFetch: typeof globalThis.fetch = async (): Promise<Response> => {
      throw new Error('Error técnico');
    };

    const failingClient = new HttpTiendaOnlinePedidosClient(
      'https://tienda.example',
      TOKEN,
      failingFetch,
    );

    await expect(failingClient.pending(0)).rejects.toThrow(
      'No se ha podido establecer la comunicación',
    );
  });

  it('utiliza la configuración de tienda online', async (): Promise<void> => {
    let called: boolean = false;

    const mockFetch: typeof globalThis.fetch = async (): Promise<Response> => {
      called = true;
      return jsonResponse({
        status: 'ok',
        version: 1,
        orders: [],
      });
    };

    const client = HttpTiendaOnlinePedidosClient.fromConfiguration(
      {
        ventaOnline: true,
        urlApi: 'https://tienda.example/api',
      },
      { secretApi: TOKEN },
      mockFetch,
    );

    await client.pending(0);

    expect(called).toBe(true);

    expect((): void => {
      HttpTiendaOnlinePedidosClient.fromConfiguration(
        {
          ventaOnline: false,
          urlApi: 'https://tienda.example',
        },
        { secretApi: TOKEN },
      );
    }).toThrow('no está activada');
  });

  it('protege la credencial frente a URLs inseguras', (): void => {
    expect((): void => {
      new HttpTiendaOnlinePedidosClient('http://tienda.example', TOKEN);
    }).toThrow('debe ser HTTPS');

    expect((): void => {
      new HttpTiendaOnlinePedidosClient('https://usuario:pass@tienda.example', TOKEN);
    }).toThrow('debe ser HTTPS');

    expect((): void => {
      new HttpTiendaOnlinePedidosClient('https://tienda.example', 'token-invalido');
    }).toThrow('La credencial de sincronización');

    expect((): void => {
      new HttpTiendaOnlinePedidosClient('http://localhost:4500', TOKEN);
    }).not.toThrow();
  });

  it('rechaza cursores e identificadores incorrectos', async (): Promise<void> => {
    const client = new HttpTiendaOnlinePedidosClient('https://tienda.example', TOKEN);

    await expect(client.pending(-1)).rejects.toThrow('El cursor de sincronización no es válido.');

    await expect(client.acknowledge(0)).rejects.toThrow(
      'El identificador de pedido para ACK no es válido.',
    );
  });

  it('consulta el estado del catálogo mediante POST autenticado', async (): Promise<void> => {
    let capturedInput: FetchInput | null = null;
    let capturedInit: RequestInit | undefined;

    const response = {
      status: 'ok',
      version: 1,
      revision: '1'.repeat(32),
    };

    const mockFetch: typeof globalThis.fetch = async (input, init): Promise<Response> => {
      capturedInput = input;
      capturedInit = init;

      return jsonResponse(response);
    };

    const client = new HttpTiendaOnlinePedidosClient(
      'https://tienda.example/api/',
      TOKEN,
      mockFetch,
    );

    await expect(client.catalogState()).resolves.toEqual(response);

    expect(capturedInput).toBe('https://tienda.example/api/tpv/catalog/state');

    expect(capturedInit?.method).toBe('POST');
    expect(capturedInit?.redirect).toBe('error');

    expect(new Headers(capturedInit?.headers).get('Authorization')).toBe(`Bearer ${TOKEN}`);

    expect(capturedInit?.body).toBe('{}');
  });

  it('publica una revisión y sus referencias comerciales', async (): Promise<void> => {
    let capturedInput: FetchInput | null = null;
    let capturedInit: RequestInit | undefined;

    const revision: string = '1'.repeat(32);

    const items = [
      {
        localizador: '123',
        stock: 7,
        priceCents: 1295,
        discountPriceCents: null,
      },
    ];

    const response = {
      status: 'ok',
      version: 1,
      revision: '2'.repeat(32),
      items: [
        {
          localizador: '123',
          status: 'updated',
        },
      ],
    };

    const mockFetch: typeof globalThis.fetch = async (input, init): Promise<Response> => {
      capturedInput = input;
      capturedInit = init;

      return jsonResponse(response);
    };

    const client = new HttpTiendaOnlinePedidosClient(
      'https://tienda.example/api/',
      TOKEN,
      mockFetch,
    );

    await expect(client.publishCatalog(revision, items)).resolves.toEqual(response);

    expect(capturedInput).toBe('https://tienda.example/api/tpv/catalog/update');

    expect(capturedInit?.method).toBe('POST');

    expect(new Headers(capturedInit?.headers).get('Authorization')).toBe(`Bearer ${TOKEN}`);

    expect(JSON.parse(String(capturedInit?.body))).toEqual({
      revision,
      items,
    });
  });

  it('rechaza lotes de catálogo inválidos antes de conectar', async (): Promise<void> => {
    const mockFetch: typeof globalThis.fetch = async (): Promise<Response> => {
      throw new Error('No debería realizarse una petición.');
    };

    const client = new HttpTiendaOnlinePedidosClient('https://tienda.example', TOKEN, mockFetch);

    const revision: string = '1'.repeat(32);

    const item = {
      localizador: '123',
      stock: 7,
      priceCents: 1295,
      discountPriceCents: null,
    };

    await expect(client.publishCatalog(revision, [])).rejects.toThrow(
      'El lote de publicación de catálogo no es válido.',
    );

    await expect(client.publishCatalog('incorrecta', [item])).rejects.toThrow(
      'El lote de publicación de catálogo no es válido.',
    );

    await expect(
      client.publishCatalog(
        revision,
        Array.from({ length: 101 }, () => item),
      ),
    ).rejects.toThrow('El lote de publicación de catálogo no es válido.');
  });

  it('consolida el listado completo mediante POST autenticado', async (): Promise<void> => {
    let capturedInput: FetchInput | null = null;
    let capturedInit: RequestInit | undefined;

    const revision: string = '1'.repeat(32);

    const response = {
      status: 'ok',
      version: 1,
      revision: '2'.repeat(32),
      count: 2,
    };

    const mockFetch: typeof globalThis.fetch = async (input, init): Promise<Response> => {
      capturedInput = input;
      capturedInit = init;

      return jsonResponse(response);
    };

    const client = new HttpTiendaOnlinePedidosClient(
      'https://tienda.example/api/',
      TOKEN,
      mockFetch,
    );

    await expect(client.completeCatalog(revision, ['123', '456'])).resolves.toEqual(response);

    expect(capturedInput).toBe('https://tienda.example/api/tpv/catalog/complete');

    expect(capturedInit?.method).toBe('POST');
    expect(capturedInit?.redirect).toBe('error');

    expect(new Headers(capturedInit?.headers).get('Authorization')).toBe(`Bearer ${TOKEN}`);

    expect(JSON.parse(String(capturedInit?.body))).toEqual({
      revision,
      localizadores: ['123', '456'],
    });
  });

  it('rechaza listados inválidos antes de realizar una petición', async (): Promise<void> => {
    const mockFetch: typeof globalThis.fetch = async (): Promise<Response> => {
      throw new Error('No debería realizarse una petición.');
    };

    const client = new HttpTiendaOnlinePedidosClient('https://tienda.example', TOKEN, mockFetch);

    const revision: string = '1'.repeat(32);

    await expect(client.completeCatalog('incorrecta', ['123'])).rejects.toThrow(
      'La consolidación del catálogo no es válida.',
    );

    const invalidLists: readonly (readonly string[])[] = [
      ['0'],
      ['000123'],
      ['ABC123'],
      ['123', '123'],
      ['9007199254740992'],
    ];

    for (const localizadores of invalidLists) {
      await expect(client.completeCatalog(revision, localizadores)).rejects.toThrow(
        'El listado de localizadores no es válido.',
      );
    }

    await expect(
      client.completeCatalog(
        revision,
        Array.from({ length: 50_001 }, (_, index): string => String(index + 1)),
      ),
    ).rejects.toThrow('La consolidación del catálogo no es válida.');
  });
});

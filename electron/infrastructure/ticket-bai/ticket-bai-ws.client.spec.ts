import { TicketBaiClientError } from '@backend/contracts/ticket-bai/ticket-bai-client.error';
import type {
  TicketBaiClientConfiguration,
  TicketBaiCreateInvoiceRequest,
  TicketBaiCreateInvoiceResult,
  TicketBaiGetInvoiceResult,
  TicketBaiResendInvoiceResult,
} from '@backend/contracts/ticket-bai/ticket-bai-client.interface';
import TicketBaiWsTicketBaiClient from '@infrastructure/ticket-bai/ticket-bai-ws.client';
import { describe, expect, it, vi } from 'vitest';

type FetchInput = Parameters<typeof globalThis.fetch>[0];

describe('TicketBaiWsTicketBaiClient', (): void => {
  it('envía el DTO mediante el SDK y normaliza una respuesta TicketBAI', async (): Promise<void> => {
    let capturedInput: FetchInput | null = null;

    let capturedInit: RequestInit | undefined;

    const fetchImplementation: typeof globalThis.fetch = async (
      input: FetchInput,
      init?: RequestInit,
    ): Promise<Response> => {
      capturedInput = input;
      capturedInit = init;

      return new Response(
        JSON.stringify({
          result: 'OK',
          return: {
            huella_tbai: 'TBAI-HUELLA',
            qr: 'QR-BASE64',
            url: 'https://example.test/tbai',
          },
          msg: null,
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
          },
        },
      );
    };

    const client = new TicketBaiWsTicketBaiClient(fetchImplementation);

    const result: TicketBaiCreateInvoiceResult = await client.createInvoice(
      createConfiguration(),
      createRequest(),
    );

    expect(result.status).toBe('accepted');
    expect(result.huella).toBe('TBAI-HUELLA');
    expect(result.qr).toBe('QR-BASE64');
    expect(result.url).toBe('https://example.test/tbai');
    expect(getInputUrl(capturedInput)).toContain('api-test.ticketbaiws.eus/tbai/');

    const headers: Headers = new Headers(capturedInit?.headers);

    expect(headers.get('Token')).toBe('test-token');
    expect(headers.get('Nif')).toBe('B12345678');

    const body: unknown = JSON.parse(String(capturedInit?.body));

    expect(body).toEqual({
      fecha: '27/08/2026',
      hora: '16:15:16',
      simplificada: true,
      serie: 'TPV01',
      numero: '000123',
      rectificativa: false,
      retencion: 0,
      modo_recargo_equivalencia: true,

      lineas: [
        {
          descripcion: 'Artículo',
          cantidad: 1,
          importe_unitario: 10,
          tipo_iva: 21,
          tipo_req: 0,
        },
      ],

      total_factura: 12.1,
    });
  });

  it('normaliza PENDING conservando el artefacto fiscal', async (): Promise<void> => {
    const fetchImplementation: typeof globalThis.fetch = async (): Promise<Response> => {
      return new Response(
        JSON.stringify({
          result: 'PENDING',
          return: {
            huella_tbai: 'TBAI-HUELLA-PENDING',
            qr: 'QR-BASE64-PENDING',
            url: 'https://example.test/tbai/pending',
          },
          msg: null,
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
          },
        },
      );
    };

    const client = new TicketBaiWsTicketBaiClient(fetchImplementation);

    const result: TicketBaiCreateInvoiceResult = await client.createInvoice(
      createConfiguration(),
      createRequest(),
    );

    expect(result.status).toBe('pending');
    expect(result.huella).toBe('TBAI-HUELLA-PENDING');
    expect(result.qr).toBe('QR-BASE64-PENDING');
    expect(result.url).toBe('https://example.test/tbai/pending');
  });

  it('consulta una factura pendiente sin perder su artefacto fiscal', async (): Promise<void> => {
    let capturedInput: FetchInput | null = null;

    const fetchImplementation: typeof globalThis.fetch = async (
      input: FetchInput,
    ): Promise<Response> => {
      capturedInput = input;

      return new Response(
        JSON.stringify({
          result: 'OK',
          return: {
            status: 'PENDING',
            huella_tbai: 'TBAI-HUELLA-PENDING',
            qr: 'QR-BASE64-PENDING',
            url: 'https://example.test/tbai/pending',
          },
          msg: null,
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
          },
        },
      );
    };

    const client = new TicketBaiWsTicketBaiClient(fetchImplementation);

    const result: TicketBaiGetInvoiceResult = await client.getInvoice(createConfiguration(), {
      serie: 'TPV01',
      numero: '000123',
    });

    expect(result.status).toBe('pending');
    expect(result.huella).toBe('TBAI-HUELLA-PENDING');
    expect(result.qr).toBe('QR-BASE64-PENDING');
    expect(result.url).toBe('https://example.test/tbai/pending');

    const url: string = getInputUrl(capturedInput);

    expect(url).toContain('serie=TPV01');
    expect(url).toContain('numero=000123');
  });

  it('normaliza como accepted una factura remota ya procesada', async (): Promise<void> => {
    const fetchImplementation: typeof globalThis.fetch = async (): Promise<Response> => {
      return new Response(
        JSON.stringify({
          result: 'OK',
          return: {
            status: 'OK',
            huella_tbai: 'TBAI-HUELLA-OK',
            qr: 'QR-BASE64-OK',
            url: 'https://example.test/tbai/ok',
          },
          msg: null,
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
          },
        },
      );
    };

    const client = new TicketBaiWsTicketBaiClient(fetchImplementation);

    const result: TicketBaiGetInvoiceResult = await client.getInvoice(createConfiguration(), {
      serie: 'TPV01',
      numero: '000123',
    });

    expect(result.status).toBe('accepted');
    expect(result.huella).toBe('TBAI-HUELLA-OK');
    expect(result.qr).toBe('QR-BASE64-OK');
    expect(result.url).toBe('https://example.test/tbai/ok');
  });

  it('normaliza como rejected una factura cuyo estado remoto es ERROR', async (): Promise<void> => {
    const fetchImplementation: typeof globalThis.fetch = async (): Promise<Response> => {
      return new Response(
        JSON.stringify({
          result: 'OK',
          return: {
            status: 'ERROR',
            huella_tbai: 'TBAI-HUELLA-ERROR',
            qr: 'QR-BASE64-ERROR',
            url: 'https://example.test/tbai/error',
          },
          msg: null,
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
          },
        },
      );
    };

    const client = new TicketBaiWsTicketBaiClient(fetchImplementation);

    const result: TicketBaiGetInvoiceResult = await client.getInvoice(createConfiguration(), {
      serie: 'TPV01',
      numero: '000123',
    });

    expect(result.status).toBe('rejected');
    expect(result.huella).toBe('TBAI-HUELLA-ERROR');
    expect(result.qr).toBe('QR-BASE64-ERROR');
    expect(result.url).toBe('https://example.test/tbai/error');
  });

  it('solicita el reenvío de una factura existente sin recrearla', async (): Promise<void> => {
    let capturedInput: FetchInput | null = null;
    let capturedInit: RequestInit | undefined;

    const fetchImplementation: typeof globalThis.fetch = async (
      input: FetchInput,
      init?: RequestInit,
    ): Promise<Response> => {
      capturedInput = input;
      capturedInit = init;

      return new Response(
        JSON.stringify({
          result: 'OK',
          return: {},
          msg: null,
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
          },
        },
      );
    };

    const client = new TicketBaiWsTicketBaiClient(fetchImplementation);

    const result: TicketBaiResendInvoiceResult = await client.resendInvoice(createConfiguration(), {
      serie: 'TPV01',
      numero: '000123',
    });

    expect(result.responsePayload).toBe('{"result":"OK","return":{},"msg":null}');
    expect(capturedInit?.method).toBe('PUT');
    expect(getInputUrl(capturedInput)).toContain('reset-tbai/');
  });

  it('clasifica un rechazo del API como rejected', async (): Promise<void> => {
    const client = new TicketBaiWsTicketBaiClient(createApiErrorFetch());

    try {
      await client.createInvoice(createConfiguration(), createRequest());

      throw new Error('Se esperaba un rechazo TicketBAI.');
    } catch (error: unknown) {
      expect(error).toBeInstanceOf(TicketBaiClientError);

      if (!(error instanceof TicketBaiClientError)) {
        return;
      }

      expect(error.kind).toBe('rejected');

      expect(error.responsePayload).not.toBeNull();
    }
  });

  it('clasifica un fallo de red como temporal', async (): Promise<void> => {
    const fetchImplementation: typeof globalThis.fetch = async (): Promise<Response> => {
      throw new Error('network unavailable');
    };

    const client = new TicketBaiWsTicketBaiClient(fetchImplementation);

    try {
      await client.createInvoice(createConfiguration(), createRequest());

      throw new Error('Se esperaba un error temporal.');
    } catch (error: unknown) {
      expect(error).toBeInstanceOf(TicketBaiClientError);

      if (!(error instanceof TicketBaiClientError)) {
        return;
      }

      expect(error.kind).toBe('temporary');
    }
  });

  it('rechaza como permanente una respuesta Verifactu inesperada', async (): Promise<void> => {
    const fetchImplementation: typeof globalThis.fetch = async (): Promise<Response> =>
      new Response(
        JSON.stringify({
          result: 'OK',
          return: {
            huella: 'VERIFACTU-HUELLA',
            qr: 'QR',
            url: 'https://example.test/verifactu',
          },
          msg: null,
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
          },
        },
      );

    const client = new TicketBaiWsTicketBaiClient(fetchImplementation);

    try {
      await client.createInvoice(createConfiguration(), createRequest());

      throw new Error('Se esperaba una respuesta no TicketBAI.');
    } catch (error: unknown) {
      expect(error).toBeInstanceOf(TicketBaiClientError);

      if (!(error instanceof TicketBaiClientError)) {
        return;
      }

      expect(error.kind).toBe('permanent');
    }
  });

  it.each(['create', 'get', 'resend'] as const)(
    'no interpreta PARTIAL como un resultado válido de %s',
    async (operation): Promise<void> => {
      const payload = {
        result: 'PARTIAL',
        return: {
          huella_tbai: 'TBAI-HUELLA',
          qr: 'QR-BASE64',
          url: 'https://example.test/tbai',
        },
        msg: ['Resultado parcial inesperado.'],
      };

      const fetchImplementation = vi.fn<typeof globalThis.fetch>((): Promise<Response> =>
        Promise.resolve(
          new Response(JSON.stringify(payload), {
            status: 200,
            headers: {
              'Content-Type': 'application/json',
            },
          }),
        ),
      );

      const client = new TicketBaiWsTicketBaiClient(fetchImplementation);

      const configuration = createConfiguration();

      const reference = {
        serie: 'TPV01',
        numero: '000123',
      };

      const execution =
        operation === 'create'
          ? client.createInvoice(configuration, createRequest())
          : operation === 'get'
            ? client.getInvoice(configuration, reference)
            : client.resendInvoice(configuration, reference);

      await expect(execution).rejects.toMatchObject({
        name: 'TicketBaiClientError',
        kind: 'temporary',
        responsePayload: JSON.stringify(payload),
      });

      expect(fetchImplementation).toHaveBeenCalledTimes(1);
    },
  );

  it('clasifica HTTP 429 como temporal sin repetir automáticamente el envío', async (): Promise<void> => {
    const payload = JSON.stringify({
      result: 'ERROR',
      return: null,
      msg: 'Too many requests',
    });

    const fetchImplementation = vi.fn<typeof globalThis.fetch>((): Promise<Response> =>
      Promise.resolve(
        new Response(payload, {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': '1',
          },
        }),
      ),
    );

    const client = new TicketBaiWsTicketBaiClient(fetchImplementation);

    await expect(
      client.createInvoice(createConfiguration(), createRequest()),
    ).rejects.toMatchObject({
      name: 'TicketBaiClientError',
      kind: 'temporary',
      httpStatus: 429,
      responsePayload: payload,
    });

    expect(fetchImplementation).toHaveBeenCalledTimes(1);
  });

  it('conserva los mensajes múltiples de un rechazo del API', async (): Promise<void> => {
    const payload = {
      result: 'ERROR',
      return: [],
      msg: ['Primer error de validación.', 'Segundo error de validación.'],
    };

    const fetchImplementation = vi.fn<typeof globalThis.fetch>((): Promise<Response> =>
      Promise.resolve(
        new Response(JSON.stringify(payload), {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
          },
        }),
      ),
    );

    const client = new TicketBaiWsTicketBaiClient(fetchImplementation);

    await expect(
      client.createInvoice(createConfiguration(), createRequest()),
    ).rejects.toMatchObject({
      name: 'TicketBaiClientError',
      kind: 'rejected',
      message: 'TicketBaiWS ha rechazado el documento.',
      responsePayload: JSON.stringify(payload),
    });

    expect(fetchImplementation).toHaveBeenCalledTimes(1);
  });
});

/**
 * Construye la configuración utilizada
 * por los tests del adaptador.
 */
function createConfiguration(): TicketBaiClientConfiguration {
  return {
    token: 'test-token',
    issuerNif: 'B12345678',
    environment: 'test',
  };
}

/**
 * Construye un request TicketBAI interno
 * mínimo para probar la frontera del SDK.
 */
function createRequest(): TicketBaiCreateInvoiceRequest {
  return {
    fecha: '27/08/2026',
    hora: '16:15:16',
    simplificada: true,
    serie: 'TPV01',
    numero: '000123',
    rectificativa: false,
    retencion: 0,
    modoRecargoEquivalencia: true,
    lineas: [
      {
        descripcion: 'Artículo',
        cantidad: 1,
        importeUnitario: 10,
        tipoIva: 21,
        tipoReq: 0,
      },
    ],
    totalFactura: 12.1,
  };
}

/**
 * Crea un fetch que simula un rechazo
 * funcional del API TicketBaiWS.
 */
function createApiErrorFetch(): typeof globalThis.fetch {
  return async (): Promise<Response> =>
    new Response(
      JSON.stringify({
        result: 'ERROR',
        return: [],
        msg: 'Documento rechazado para pruebas.',
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
        },
      },
    );
}

/**
 * Obtiene una representación textual
 * de la URL recibida por fetch.
 */
function getInputUrl(input: FetchInput | null): string {
  if (input === null) {
    throw new Error('El adaptador no ha realizado ninguna petición.');
  }

  if (typeof input === 'string') {
    return input;
  }

  if (input instanceof URL) {
    return input.toString();
  }

  return input.url;
}

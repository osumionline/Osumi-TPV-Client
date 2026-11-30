import type { TiendaOnlineSincronizacionPedidoResultado } from '@backend/application/tienda-online/tienda-online-sincronizacion.service';
import type { ApplicationLogEvent } from '@backend/domain/logging/application-log.types';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TiendaOnlineEjecucionResultado } from './tienda-online-ejecucion.service';
import {
  TIENDA_ONLINE_SYNC_INTERVAL_MS,
  TiendaOnlineSchedulerService,
} from './tienda-online-scheduler.service';

const TEST_URL: string = 'https://tienda.example.test';

/**
 * Construye el resultado de una sincronización
 * completada.
 */
function createCompleted(
  pedidos: readonly TiendaOnlineSincronizacionPedidoResultado[] = [],
  limiteAlcanzado: boolean = false,
): TiendaOnlineEjecucionResultado {
  return {
    outcome: 'completed',
    result: {
      paginas: 1,
      cursorFinal: pedidos[pedidos.length - 1]?.orderId ?? 0,
      limiteAlcanzado,
      pedidos,
    },
  };
}

/**
 * Construye un pedido con el resultado indicado.
 */
function createPedido(
  estado: TiendaOnlineSincronizacionPedidoResultado['estado'],
): TiendaOnlineSincronizacionPedidoResultado {
  return {
    orderId: 42,
    reference: 'REFERENCIA-QUE-NO-DEBE-REGISTRARSE',
    ventaId: 10,
    estado,
    estadoFiscal: estado === 'acknowledged' ? 'aceptada' : 'pendiente_remoto',
    error: 'MENSAJE-EXTERNO-QUE-NO-DEBE-REGISTRARSE',
  };
}

/**
 * Crea una promesa cuyo resultado puede controlarse
 * desde el test.
 */
function createDeferred<T>() {
  let complete: (value: T) => void = (): void => {
    throw new Error('La promesa no está inicializada.');
  };

  const promise = new Promise<T>((resolve): void => {
    complete = resolve;
  });

  return {
    promise,
    complete,
  };
}

/**
 * Construye un scheduler con dependencias controladas.
 */
function createFixture() {
  const executor = {
    execute: vi.fn(async (): Promise<TiendaOnlineEjecucionResultado> => {
      return createCompleted();
    }),
  };

  const logger = {
    info: vi.fn<(event: ApplicationLogEvent) => void>(),
    warn: vi.fn<(event: ApplicationLogEvent) => void>(),
    error: vi.fn<(event: ApplicationLogEvent) => void>(),
  };

  const scheduler = new TiendaOnlineSchedulerService(executor, logger);

  return {
    executor,
    logger,
    scheduler,
  };
}

describe('TiendaOnlineSchedulerService', (): void => {
  let fixture: ReturnType<typeof createFixture>;

  beforeEach((): void => {
    vi.useFakeTimers();

    fixture = createFixture();
  });

  afterEach(async (): Promise<void> => {
    await fixture.scheduler.stop();

    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it('no ejecuta sincronizaciones antes de arrancar', async (): Promise<void> => {
    fixture.scheduler.reevaluate();

    await vi.advanceTimersByTimeAsync(TIENDA_ONLINE_SYNC_INTERVAL_MS);

    expect(fixture.executor.execute).not.toHaveBeenCalled();
  });

  it('realiza una primera evaluación asíncrona', async (): Promise<void> => {
    fixture.scheduler.start(TEST_URL);

    expect(fixture.executor.execute).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(0);

    expect(fixture.executor.execute).toHaveBeenCalledExactlyOnceWith(TEST_URL);
  });

  it('programa la siguiente ejecución cinco minutos después', async (): Promise<void> => {
    fixture.scheduler.start(TEST_URL);

    await vi.advanceTimersByTimeAsync(0);

    await vi.advanceTimersByTimeAsync(TIENDA_ONLINE_SYNC_INTERVAL_MS - 1);

    expect(fixture.executor.execute).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1);

    expect(fixture.executor.execute).toHaveBeenCalledTimes(2);
  });

  it('no duplica el scheduler al arrancarlo varias veces', async (): Promise<void> => {
    fixture.scheduler.start(TEST_URL);
    fixture.scheduler.start(TEST_URL);
    fixture.scheduler.start(TEST_URL);

    await vi.advanceTimersByTimeAsync(0);

    expect(fixture.executor.execute).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(TIENDA_ONLINE_SYNC_INTERVAL_MS);

    expect(fixture.executor.execute).toHaveBeenCalledTimes(2);
  });

  it('permite forzar una nueva evaluación inmediata', async (): Promise<void> => {
    fixture.scheduler.start(TEST_URL);

    await vi.advanceTimersByTimeAsync(0);

    fixture.scheduler.reevaluate();

    await vi.advanceTimersByTimeAsync(1);

    expect(fixture.executor.execute).toHaveBeenCalledTimes(2);
  });

  it('no solapa ejecuciones cuando una pasada dura más que el intervalo', async (): Promise<void> => {
    const deferred = createDeferred<TiendaOnlineEjecucionResultado>();

    fixture.executor.execute.mockReturnValueOnce(deferred.promise);

    fixture.scheduler.start(TEST_URL);

    await vi.advanceTimersByTimeAsync(0);

    try {
      await vi.advanceTimersByTimeAsync(TIENDA_ONLINE_SYNC_INTERVAL_MS * 3);

      expect(fixture.executor.execute).toHaveBeenCalledTimes(1);
    } finally {
      deferred.complete(createCompleted());
    }

    await vi.advanceTimersByTimeAsync(0);

    await vi.advanceTimersByTimeAsync(TIENDA_ONLINE_SYNC_INTERVAL_MS);

    expect(fixture.executor.execute).toHaveBeenCalledTimes(2);
  });

  it('agrupa las reevaluaciones solicitadas durante una pasada activa', async (): Promise<void> => {
    const deferred = createDeferred<TiendaOnlineEjecucionResultado>();

    fixture.executor.execute.mockReturnValueOnce(deferred.promise);

    fixture.scheduler.start(TEST_URL);

    await vi.advanceTimersByTimeAsync(0);

    try {
      fixture.scheduler.reevaluate();
      fixture.scheduler.reevaluate();
      fixture.scheduler.reevaluate();

      await vi.advanceTimersByTimeAsync(0);

      expect(fixture.executor.execute).toHaveBeenCalledTimes(1);
    } finally {
      deferred.complete(createCompleted());
    }

    await vi.advanceTimersByTimeAsync(1);

    expect(fixture.executor.execute).toHaveBeenCalledTimes(2);
  });

  it('recupera el ciclo después de un error general', async (): Promise<void> => {
    fixture.executor.execute.mockRejectedValueOnce(new Error('ERROR-CON-CREDENCIAL-SENSIBLE'));

    fixture.scheduler.start(TEST_URL);

    await vi.advanceTimersByTimeAsync(0);

    expect(fixture.logger.error).toHaveBeenCalledTimes(1);

    expect(fixture.logger.error).toHaveBeenCalledWith({
      area: 'tienda-online',
      operation: 'automatic-sync',
      message: 'No se ha podido completar la sincronización de tienda online.',
      context: {
        manual: false,
        retryDelayMs: TIENDA_ONLINE_SYNC_INTERVAL_MS,
      },
    });

    await vi.advanceTimersByTimeAsync(TIENDA_ONLINE_SYNC_INTERVAL_MS);

    expect(fixture.executor.execute).toHaveBeenCalledTimes(2);
  });

  it('mantiene el ciclo cuando la instalación está desactivada', async (): Promise<void> => {
    fixture.executor.execute.mockResolvedValueOnce({
      outcome: 'disabled',
      result: null,
    });

    fixture.scheduler.start(TEST_URL);

    await vi.advanceTimersByTimeAsync(0);

    expect(fixture.logger.error).not.toHaveBeenCalled();
    expect(fixture.logger.info).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(TIENDA_ONLINE_SYNC_INTERVAL_MS);

    expect(fixture.executor.execute).toHaveBeenCalledTimes(2);
  });

  it('no genera entradas periódicas cuando no existen pedidos', async (): Promise<void> => {
    fixture.scheduler.start(TEST_URL);

    await vi.advanceTimersByTimeAsync(0);

    expect(fixture.logger.info).not.toHaveBeenCalled();
    expect(fixture.logger.warn).not.toHaveBeenCalled();
    expect(fixture.logger.error).not.toHaveBeenCalled();
  });

  it('registra incidencias sin volcar referencias ni errores externos', async (): Promise<void> => {
    fixture.executor.execute.mockResolvedValueOnce(
      createCompleted([createPedido('fiscal-not-ready')]),
    );

    fixture.scheduler.start(TEST_URL);

    await vi.advanceTimersByTimeAsync(0);

    expect(fixture.logger.info).toHaveBeenCalledTimes(1);

    expect(fixture.logger.warn).toHaveBeenCalledExactlyOnceWith({
      area: 'tienda-online',
      operation: 'order-pending',
      message: 'Un pedido online permanece pendiente de sincronización.',
      context: {
        orderId: 42,
        ventaId: 10,
        estado: 'fiscal-not-ready',
        estadoFiscal: 'pendiente_remoto',
      },
    });

    const logs: string = JSON.stringify([
      ...fixture.logger.info.mock.calls,
      ...fixture.logger.warn.mock.calls,
      ...fixture.logger.error.mock.calls,
    ]);

    expect(logs).not.toContain('REFERENCIA-QUE-NO-DEBE-REGISTRARSE');

    expect(logs).not.toContain('MENSAJE-EXTERNO-QUE-NO-DEBE-REGISTRARSE');
  });

  it('registra el límite de páginas alcanzado', async (): Promise<void> => {
    fixture.executor.execute.mockResolvedValueOnce(
      createCompleted([createPedido('acknowledged')], true),
    );

    fixture.scheduler.start(TEST_URL);

    await vi.advanceTimersByTimeAsync(0);

    expect(fixture.logger.warn).toHaveBeenCalledExactlyOnceWith({
      area: 'tienda-online',
      operation: 'page-limit-reached',
      message: 'Se ha alcanzado el límite de páginas de sincronización.',
      context: {
        paginas: 1,
        cursorFinal: 42,
      },
    });
  });

  it('permite una ejecución manual sin iniciar el scheduler', async (): Promise<void> => {
    await fixture.scheduler.runOnce(TEST_URL);

    expect(fixture.executor.execute).toHaveBeenCalledExactlyOnceWith(TEST_URL);

    await vi.advanceTimersByTimeAsync(TIENDA_ONLINE_SYNC_INTERVAL_MS * 3);

    expect(fixture.executor.execute).toHaveBeenCalledTimes(1);
  });

  it('espera a que termine la sincronización antes de modificar la configuración', async (): Promise<void> => {
    const deferred = createDeferred<TiendaOnlineEjecucionResultado>();

    fixture.executor.execute.mockReturnValueOnce(deferred.promise);

    const change = vi.fn(async (): Promise<string> => 'configuracion-actualizada');

    fixture.scheduler.start(TEST_URL);

    await vi.advanceTimersByTimeAsync(0);

    const modification = fixture.scheduler.runConfigurationChange(change);

    try {
      await vi.advanceTimersByTimeAsync(0);

      expect(change).not.toHaveBeenCalled();
    } finally {
      deferred.complete(createCompleted());
    }

    await expect(modification).resolves.toBe('configuracion-actualizada');

    expect(change).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1);

    expect(fixture.executor.execute).toHaveBeenCalledTimes(2);
  });

  it('no ejecuta sincronizaciones mientras se guardan los ajustes', async (): Promise<void> => {
    const deferred = createDeferred<void>();

    fixture.scheduler.start(TEST_URL);

    await vi.advanceTimersByTimeAsync(0);

    const modification = fixture.scheduler.runConfigurationChange(
      (): Promise<void> => deferred.promise,
    );

    try {
      fixture.scheduler.reevaluate();

      await vi.advanceTimersByTimeAsync(TIENDA_ONLINE_SYNC_INTERVAL_MS * 2);

      expect(fixture.executor.execute).toHaveBeenCalledTimes(1);
    } finally {
      deferred.complete(undefined);
    }

    await modification;

    await vi.advanceTimersByTimeAsync(1);

    expect(fixture.executor.execute).toHaveBeenCalledTimes(2);
  });

  it('rechaza modificaciones de configuración simultáneas', async (): Promise<void> => {
    const deferred = createDeferred<void>();

    const modification = fixture.scheduler.runConfigurationChange(
      (): Promise<void> => deferred.promise,
    );

    try {
      await expect(
        fixture.scheduler.runConfigurationChange(async (): Promise<void> => undefined),
      ).rejects.toThrow('Ya existe un cambio de configuración en curso.');
    } finally {
      deferred.complete(undefined);
    }

    await modification;
  });

  it('recupera el scheduler después de un fallo guardando la configuración', async (): Promise<void> => {
    fixture.scheduler.start(TEST_URL);

    await vi.advanceTimersByTimeAsync(0);

    await expect(
      fixture.scheduler.runConfigurationChange(async (): Promise<void> => {
        throw new Error('Fallo guardando la configuración.');
      }),
    ).rejects.toThrow('Fallo guardando la configuración.');

    await vi.advanceTimersByTimeAsync(1);

    expect(fixture.executor.execute).toHaveBeenCalledTimes(2);
  });

  it('cancela futuras ejecuciones al detenerse', async (): Promise<void> => {
    fixture.scheduler.start(TEST_URL);

    await vi.advanceTimersByTimeAsync(0);

    await fixture.scheduler.stop();

    fixture.scheduler.reevaluate();

    await vi.advanceTimersByTimeAsync(TIENDA_ONLINE_SYNC_INTERVAL_MS * 3);

    expect(fixture.executor.execute).toHaveBeenCalledTimes(1);
  });

  it('espera la finalización de una pasada activa durante el cierre', async (): Promise<void> => {
    const deferred = createDeferred<TiendaOnlineEjecucionResultado>();

    fixture.executor.execute.mockReturnValueOnce(deferred.promise);

    fixture.scheduler.start(TEST_URL);

    await vi.advanceTimersByTimeAsync(0);

    let stopped: boolean = false;

    const stopping = fixture.scheduler.stop().then((): void => {
      stopped = true;
    });

    try {
      await vi.advanceTimersByTimeAsync(0);

      expect(stopped).toBe(false);
    } finally {
      deferred.complete(createCompleted());
    }

    await stopping;

    expect(stopped).toBe(true);

    await vi.advanceTimersByTimeAsync(TIENDA_ONLINE_SYNC_INTERVAL_MS);

    expect(fixture.executor.execute).toHaveBeenCalledTimes(1);
  });

  it('espera también una ejecución manual durante el cierre', async (): Promise<void> => {
    const deferred = createDeferred<TiendaOnlineEjecucionResultado>();

    fixture.executor.execute.mockReturnValueOnce(deferred.promise);

    const execution = fixture.scheduler.runOnce(TEST_URL);

    let stopped: boolean = false;

    const stopping = fixture.scheduler.stop().then((): void => {
      stopped = true;
    });

    try {
      await vi.advanceTimersByTimeAsync(0);

      expect(stopped).toBe(false);
    } finally {
      deferred.complete(createCompleted());
    }

    await execution;
    await stopping;

    expect(stopped).toBe(true);
  });

  it('espera un cambio de configuración pendiente durante el cierre', async (): Promise<void> => {
    const deferred = createDeferred<void>();

    const modification = fixture.scheduler.runConfigurationChange(
      (): Promise<void> => deferred.promise,
    );

    let stopped: boolean = false;

    const stopping = fixture.scheduler.stop().then((): void => {
      stopped = true;
    });

    try {
      await vi.advanceTimersByTimeAsync(0);

      expect(stopped).toBe(false);

      await expect(
        fixture.scheduler.runConfigurationChange(async (): Promise<void> => undefined),
      ).rejects.toThrow('La aplicación se está cerrando.');
    } finally {
      deferred.complete(undefined);
    }

    await modification;
    await stopping;

    expect(stopped).toBe(true);
  });
});

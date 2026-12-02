import type ApplicationLogger from '@backend/contracts/logging/application-logger.interface';
import type { TiendaOnlineCatalogoResultado } from '@backend/contracts/tienda-online/tienda-online-catalogo.interface';
import type {
  TiendaOnlineEjecucionResultado,
  TiendaOnlineEjecucionService,
} from './tienda-online-ejecucion.service';

export const TIENDA_ONLINE_SYNC_INTERVAL_MS: number = 5 * 60 * 1000;

/**
 * Coordina las ejecuciones periódicas de sincronización.
 *
 * Nunca solapa dos pasadas ni interrumpe una operación
 * comercial o fiscal que ya haya comenzado.
 */
export class TiendaOnlineSchedulerService {
  private timer: ReturnType<typeof setTimeout> | null = null;

  private started: boolean = false;
  private stopping: boolean = false;

  private activeRun: Promise<void> | null = null;
  private configurationChange: Promise<void> | null = null;

  private reevaluateRequested: boolean = false;

  private expectedTestUrl: string | undefined;

  constructor(
    private readonly executor: Pick<TiendaOnlineEjecucionService, 'execute'>,
    private readonly applicationLogger: Pick<ApplicationLogger, 'info' | 'warn' | 'error'>,
  ) {}

  /**
   * Inicia el ciclo periódico de sincronización.
   *
   * La primera ejecución se programa de forma asíncrona.
   */
  start(expectedTestUrl?: string): void {
    if (this.started || this.stopping) {
      return;
    }

    this.expectedTestUrl = expectedTestUrl;
    this.started = true;

    this.reevaluate();
  }

  /**
   * Ejecuta una única pasada manual sin activar
   * la programación periódica.
   */
  async runOnce(expectedTestUrl: string): Promise<void> {
    if (
      this.started ||
      this.stopping ||
      this.activeRun !== null ||
      this.configurationChange !== null
    ) {
      throw new Error('No se puede iniciar una sincronización manual en este momento.');
    }

    await this.run(expectedTestUrl, true);
  }

  /**
   * Solicita una nueva evaluación inmediata.
   *
   * Si existe una ejecución activa, se agrupan las
   * solicitudes pendientes en una única reevaluación.
   */
  reevaluate(): void {
    if (!this.started || this.stopping) {
      return;
    }

    if (this.activeRun !== null || this.configurationChange !== null) {
      this.reevaluateRequested = true;

      return;
    }

    this.scheduleAfter(0);
  }

  /**
   * Ejecuta un cambio de configuración o instalación
   * sin solaparlo con la sincronización de pedidos.
   *
   * Los errores de la operación se propagan al llamante.
   * La programación se recupera incluso si esta falla.
   */
  async runConfigurationChange<T>(change: () => Promise<T>): Promise<T> {
    if (this.stopping) {
      throw new Error('La aplicación se está cerrando.');
    }

    if (this.configurationChange !== null) {
      throw new Error('Ya existe un cambio de configuración en curso.');
    }

    this.clearTimer();

    const currentRun: Promise<void> | null = this.activeRun;

    const operation: Promise<T> = Promise.resolve().then(async (): Promise<T> => {
      if (currentRun !== null) {
        await currentRun;
      }

      return change();
    });

    const completion: Promise<void> = operation.then(
      (): void => undefined,
      (): void => undefined,
    );

    this.configurationChange = completion;

    try {
      return await operation;
    } finally {
      if (this.configurationChange === completion) {
        this.configurationChange = null;
      }

      this.reevaluate();
    }
  }

  /**
   * Detiene futuras ejecuciones y espera a que terminen
   * las operaciones ya iniciadas.
   *
   * No cancela peticiones fiscales ni transacciones
   * comerciales en curso.
   */
  async stop(): Promise<void> {
    this.stopping = true;
    this.started = false;
    this.reevaluateRequested = false;

    this.clearTimer();

    await Promise.allSettled([this.activeRun, this.configurationChange]);
  }

  /**
   * Ejecuta una pasada y programa la siguiente
   * únicamente cuando corresponde.
   */
  private async run(expectedTestUrl: string | undefined, manual: boolean): Promise<void> {
    if (this.stopping || this.activeRun !== null || this.configurationChange !== null) {
      return;
    }

    this.reevaluateRequested = false;

    const operation: Promise<void> = Promise.resolve().then((): Promise<void> =>
      this.evaluate(expectedTestUrl, manual),
    );

    this.activeRun = operation;

    try {
      await operation;
    } finally {
      if (this.activeRun === operation) {
        this.activeRun = null;
      }

      if (this.started && !this.stopping && this.configurationChange === null) {
        const delay: number = this.reevaluateRequested ? 0 : TIENDA_ONLINE_SYNC_INTERVAL_MS;

        this.reevaluateRequested = false;

        this.scheduleAfter(delay);
      }
    }
  }

  /**
   * Ejecuta y registra el resultado de una pasada.
   *
   * Los fallos técnicos no detienen el ciclo periódico.
   * No se registran excepciones externas sin filtrar.
   */
  private async evaluate(expectedTestUrl: string | undefined, manual: boolean): Promise<void> {
    try {
      const execution: TiendaOnlineEjecucionResultado =
        await this.executor.execute(expectedTestUrl);

      this.logResult(execution, manual);
    } catch {
      this.applicationLogger.error({
        area: 'tienda-online',
        operation: manual ? 'manual-sync' : 'automatic-sync',
        message: 'No se ha podido completar la sincronización de tienda online.',
        context: {
          manual,
          retryDelayMs: manual ? null : TIENDA_ONLINE_SYNC_INTERVAL_MS,
        },
      });
    }
  }

  /**
   * Registra información técnica seleccionada expresamente.
   *
   * No incluye referencias comerciales, nombres de clientes,
   * credenciales, payloads ni mensajes externos sin filtrar.
   */
  private logResult(execution: TiendaOnlineEjecucionResultado, manual: boolean): void {
    const operation: string = manual ? 'manual-sync' : 'automatic-sync';

    if (execution.outcome !== 'completed') {
      if (manual || execution.outcome === 'not-ready') {
        this.applicationLogger.info({
          area: 'tienda-online',
          operation,
          message: 'No se ha iniciado la sincronización.',
          context: {
            outcome: execution.outcome,
          },
        });
      }

      return;
    }

    const result = execution.result;

    const acknowledged: number = result.pedidos.filter(
      (pedido): boolean => pedido.estado === 'acknowledged',
    ).length;

    /*
     * Una comprobación periódica sin pedidos no genera
     * entradas innecesarias en el log.
     */
    if (manual || result.pedidos.length > 0 || result.limiteAlcanzado) {
      this.applicationLogger.info({
        area: 'tienda-online',
        operation,
        message: 'Finalizada la sincronización de tienda online.',
        context: {
          manual,
          paginas: result.paginas,
          pedidos: result.pedidos.length,
          confirmados: acknowledged,
          pendientes: result.pedidos.length - acknowledged,
          limiteAlcanzado: result.limiteAlcanzado,
        },
      });
    }

    this.logCatalogoResult(execution.catalogo, manual);

    for (const pedido of result.pedidos) {
      if (pedido.estado === 'acknowledged') {
        continue;
      }

      this.applicationLogger.warn({
        area: 'tienda-online',
        operation: 'order-pending',
        message: 'Un pedido online permanece pendiente de sincronización.',
        context: {
          orderId: pedido.orderId,
          ventaId: pedido.ventaId,
          estado: pedido.estado,
          estadoFiscal: pedido.estadoFiscal,
        },
      });
    }

    if (result.limiteAlcanzado) {
      this.applicationLogger.warn({
        area: 'tienda-online',
        operation: 'page-limit-reached',
        message: 'Se ha alcanzado el límite de páginas de sincronización.',
        context: {
          paginas: result.paginas,
          cursorFinal: result.cursorFinal,
        },
      });
    }
  }

  /**
   * Registra el resultado comercial de la publicación
   * de stock y precios, independientemente de los pedidos.
   *
   * No registra una incidencia por cada artículo que
   * solamente existe en el TPV presencial.
   */
  private logCatalogoResult(result: TiendaOnlineCatalogoResultado, manual: boolean): void {
    if (result.estado === 'orders-not-ready') {
      // Las incidencias de pedidos ya están registradas.
      return;
    }

    const context = {
      manual,
      estado: result.estado,
      lotes: result.lotes,
      actualizados: result.actualizados,
      noEncontrados: result.noEncontrados,
      ambiguos: result.ambiguos.length,
    };

    if (result.estado !== 'completed') {
      this.applicationLogger.warn({
        area: 'tienda-online',
        operation: 'catalog-sync',
        message: 'No se ha podido completar la publicación del catálogo.',
        context: {
          ...context,
          localizadorInvalido: result.localizadorInvalido,
          faseError: result.faseError,
        },
      });
    } else if (manual) {
      this.applicationLogger.info({
        area: 'tienda-online',
        operation: 'catalog-sync',
        message: 'Finalizada la publicación de stock y precios.',
        context,
      });
    }

    /*
     * Limitamos las entradas individuales para evitar
     * saturar el log si existen muchas referencias ambiguas.
     */
    for (const localizador of result.ambiguos.slice(0, 20)) {
      this.applicationLogger.warn({
        area: 'tienda-online',
        operation: 'catalog-reference-ambiguous',
        message: 'Una referencia corresponde a varios artículos de la tienda online.',
        context: {
          localizador,
        },
      });
    }

    if (result.ambiguos.length > 20) {
      this.applicationLogger.warn({
        area: 'tienda-online',
        operation: 'catalog-reference-ambiguous',
        message: 'Existen referencias ambiguas adicionales en el catálogo.',
        context: {
          total: result.ambiguos.length,
        },
      });
    }
  }

  /**
   * Programa la siguiente evaluación sin utilizar
   * un intervalo fijo que pueda solapar ejecuciones.
   */
  private scheduleAfter(delayMs: number): void {
    if (!this.started || this.stopping) {
      return;
    }

    this.clearTimer();

    this.timer = setTimeout((): void => {
      this.timer = null;

      void this.run(this.expectedTestUrl, false);
    }, delayMs);
  }

  /**
   * Cancela el temporizador pendiente.
   */
  private clearTimer(): void {
    if (this.timer === null) {
      return;
    }

    clearTimeout(this.timer);

    this.timer = null;
  }
}

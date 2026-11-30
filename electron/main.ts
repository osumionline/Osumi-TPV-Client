import 'reflect-metadata';

import { app, BrowserWindow, Menu, powerMonitor, protocol } from 'electron';

import type InstallationFinalizer from '@backend/contracts/configuration/installation-finalizer.interface';
import type ApplicationLogger from '@backend/contracts/logging/application-logger.interface';
import type ApplicationPaths from '@backend/contracts/system/application-paths.interface';
import createApplicationComposition from '@bootstrap/application-composition';
import type ApplicationComposition from '@bootstrap/application-composition.interface';
import ElectronApplicationPathsProvider from '@infrastructure/electron/electron-application-paths.provider';
import { createMainWindow, getRendererAssetsDirectory } from '@infrastructure/electron/main-window';
import registerAssetsProtocol from '@infrastructure/electron/register-assets-protocol';
import ApplicationDirectoriesService from '@infrastructure/filesystem/application-directories.service';
import FileInstallationFinalizer from '@infrastructure/filesystem/file-installation-finalizer';
import FileApplicationLogger from '@infrastructure/logging/file-application.logger';

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'osumi',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
    },
  },
]);

let applicationComposition: ApplicationComposition | null = null;
let applicationLogger: ApplicationLogger | null = null;

let applicationQuitPreparing: boolean = false;
let applicationQuitPrepared: boolean = false;

app.enableSandbox();

app
  .whenReady()
  .then(async (): Promise<void> => {
    Menu.setApplicationMenu(null);

    const applicationVersion: string = app.getVersion();

    /*
     * Rutas y directorios de la aplicación.
     */
    const pathsProvider: ElectronApplicationPathsProvider = new ElectronApplicationPathsProvider();

    const applicationPaths: ApplicationPaths = pathsProvider.getPaths();

    const directoriesService: ApplicationDirectoriesService = new ApplicationDirectoriesService(
      applicationPaths,
    );

    await directoriesService.ensureDirectories();

    app.setAppLogsPath(applicationPaths.logsDirectory);

    applicationLogger = new FileApplicationLogger(
      applicationPaths.logsDirectory,
      applicationVersion,
    );

    registerAssetsProtocol(applicationPaths, getRendererAssetsDirectory(), applicationLogger);

    /*
     * Recuperación de instalaciones interrumpidas.
     */
    const installationFinalizer: InstallationFinalizer = new FileInstallationFinalizer(
      applicationPaths,
      applicationLogger,
    );

    await installationFinalizer.recover();

    /*
     * Grafo de dependencias e IPC.
     */
    applicationComposition = createApplicationComposition(
      applicationPaths,
      applicationVersion,
      installationFinalizer,
      applicationLogger,
    );

    /*
     * Opciones explícitas de sincronización en desarrollo.
     *
     * La sincronización manual y la periódica son
     * mutuamente excluyentes.
     */
    const tiendaOnlineTestUrl: string | undefined = process.env['OSUMI_TPV_SYNC_TEST_URL'];

    const tiendaOnlineSchedulerTestUrl: string | undefined =
      process.env['OSUMI_TPV_SYNC_SCHEDULER_TEST_URL'];

    if (!app.isPackaged) {
      if (tiendaOnlineTestUrl !== undefined && tiendaOnlineSchedulerTestUrl !== undefined) {
        throw new Error(
          'No se pueden activar simultáneamente los dos modos de prueba de sincronización.',
        );
      }

      if (tiendaOnlineTestUrl !== undefined) {
        await applicationComposition.tiendaOnlineSchedulerService.runOnce(tiendaOnlineTestUrl);
      }
    }

    if (applicationQuitPreparing) {
      return;
    }

    /*
     * Ventana principal.
     */
    await createMainWindow();

    if (applicationQuitPreparing) {
      return;
    }

    /*
     * Copias remotas automáticas.
     *
     * El scheduler realiza una primera evaluación
     * asíncrona y no bloquea el arranque de la ventana.
     */
    applicationComposition.backupAutomaticSchedulerService.start();

    /*
     * Sincronización periódica de pedidos online.
     *
     * Durante el desarrollo se exige una activación
     * expresa y una URL de pruebas.
     */
    if (!app.isPackaged && tiendaOnlineSchedulerTestUrl !== undefined) {
      applicationComposition.tiendaOnlineSchedulerService.start(tiendaOnlineSchedulerTestUrl);
    }

    applicationComposition.applicationLogger.info({
      area: 'application',
      operation: 'startup',
      message: 'Osumi TPV Client se ha iniciado correctamente.',
    });

    /*
     * Al volver de una suspensión, el timer programado
     * puede haber vencido mientras el equipo dormía.
     *
     * Forzamos una reevaluación para crear inmediatamente
     * la copia pendiente si corresponde.
     */
    powerMonitor.on('resume', (): void => {
      applicationComposition?.backupAutomaticSchedulerService.reevaluate();

      applicationComposition?.tiendaOnlineSchedulerService.reevaluate();
    });

    app.on('activate', (): void => {
      if (BrowserWindow.getAllWindows().length === 0) {
        void createMainWindow();
      }
    });
  })
  .catch(async (error: unknown): Promise<void> => {
    if (applicationLogger === null) {
      console.error('Error iniciando Osumi TPV Client:', error);

      app.quit();

      return;
    }

    applicationLogger.error({
      area: 'application',
      operation: 'startup',
      message: 'No se ha podido iniciar Osumi TPV Client.',
      error,
    });

    await applicationLogger.flush();

    app.quit();
  });

app.on('before-quit', (event): void => {
  if (applicationQuitPrepared || applicationComposition === null) {
    return;
  }

  event.preventDefault();

  if (applicationQuitPreparing) {
    return;
  }

  applicationQuitPreparing = true;

  const composition: ApplicationComposition = applicationComposition;

  composition.backupAutomaticSchedulerService.stop();

  void (async (): Promise<void> => {
    try {
      /*
       * No desconectar SQLite mientras exista una
       * sincronización o modificación de configuración
       * coordinada por el scheduler online.
       */
      await composition.tiendaOnlineSchedulerService.stop();

      const results = await Promise.allSettled([
        composition.tiendaOnlineDatabase.disconnect(),
        composition.applicationDatabase.disconnect(),
      ]);

      for (const [index, result] of results.entries()) {
        if (result.status !== 'rejected') {
          continue;
        }

        composition.applicationLogger.error({
          area: 'database',
          operation: 'disconnect',
          message: 'No se ha podido cerrar una conexión SQLite.',
          error: result.reason,
          context: {
            connection: index === 0 ? 'tienda-online' : 'operational',
          },
        });
      }

      composition.applicationLogger.info({
        area: 'application',
        operation: 'shutdown',
        message: 'Finalizada la preparación del cierre de Osumi TPV Client.',
      });
    } catch (error: unknown) {
      composition.applicationLogger.error({
        area: 'application',
        operation: 'shutdown',
        message: 'Se ha producido un error preparando el cierre.',
        error,
      });
    } finally {
      try {
        await composition.applicationLogger.flush();
      } finally {
        applicationQuitPrepared = true;

        app.quit();
      }
    }
  })().catch((error: unknown): void => {
    console.error('No se han podido finalizar todas las operaciones de cierre:', error);
  });
});

app.on('window-all-closed', (): void => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

import type BackupAutomaticSchedulerService from '@backend/application/backup/backup-automatic-scheduler.service';
import type ConfigurationService from '@backend/application/configuration/configuration.service';
import type InstallationService from '@backend/application/configuration/installation.service';
import type { TiendaOnlineSchedulerService } from '@bootstrap/tienda-online-scheduler.service';
import type AppData from '@desktop-contracts/configuration/app-data.interface';
import type ConfigurationUpdateCommand from '@desktop-contracts/configuration/configuration-update-command.interface';
import type { InstallationResult } from '@desktop-contracts/configuration/installation-result.interface';
import { assertTrustedSender, type MainWindowProvider } from '@ipc/assert-trusted-sender';
import IPC_CHANNELS from '@ipc/channels';
import { ipcMain } from 'electron';

/**
 * Registra los casos de uso de Configuración expuestos
 * al renderer.
 */
export default function registerConfigurationIpc(
  getMainWindow: MainWindowProvider,
  configurationService: ConfigurationService,
  installationService: InstallationService,
  backupAutomaticSchedulerService: BackupAutomaticSchedulerService,
  tiendaOnlineSchedulerService: TiendaOnlineSchedulerService,
): void {
  ipcMain.handle(IPC_CHANNELS.configurationGetAppData, async (event): Promise<AppData | null> => {
    assertTrustedSender(event, getMainWindow);

    return configurationService.load();
  });

  ipcMain.handle(
    IPC_CHANNELS.configurationRevealSecret,
    async (event, secret: unknown): Promise<string | null> => {
      assertTrustedSender(event, getMainWindow);

      return configurationService.revealSecret(secret);
    },
  );

  ipcMain.handle(
    IPC_CHANNELS.configurationUpdateAppData,
    async (event, command: ConfigurationUpdateCommand): Promise<AppData> => {
      assertTrustedSender(event, getMainWindow);

      const appData: AppData = await tiendaOnlineSchedulerService.runConfigurationChange(
        (): Promise<AppData> => configurationService.update(command),
      );

      backupAutomaticSchedulerService.reevaluate();

      return appData;
    },
  );

  ipcMain.handle(
    IPC_CHANNELS.configurationInstall,
    async (event, command: unknown): Promise<InstallationResult> => {
      assertTrustedSender(event, getMainWindow);

      const result: InstallationResult = await tiendaOnlineSchedulerService.runConfigurationChange(
        (): Promise<InstallationResult> => installationService.install(command),
      );

      if (result.status === 'installed') {
        backupAutomaticSchedulerService.reevaluate();
      }

      return result;
    },
  );
}

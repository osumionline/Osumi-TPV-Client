import CaducidadReportService from '@backend/application/almacen/caducidades/caducidad-report.service';
import CaducidadesService from '@backend/application/almacen/caducidades/caducidades.service';
import ImprentaPrintService from '@backend/application/almacen/imprenta/imprenta-print.service';
import ImprentaService from '@backend/application/almacen/imprenta/imprenta.service';
import InventarioCsvBuilder from '@backend/application/almacen/inventario/inventario-csv.builder';
import InventarioCsvService from '@backend/application/almacen/inventario/inventario-csv.service';
import InventarioPrintService from '@backend/application/almacen/inventario/inventario-print.service';
import InventarioService from '@backend/application/almacen/inventario/inventario.service';
import ApplicationStateService from '@backend/application/application/application-state.service';
import ArticulosService from '@backend/application/articulos/articulos.service';
import BackupAutomaticExecutionService from '@backend/application/backup/backup-automatic-execution.service';
import BackupAutomaticQueryService from '@backend/application/backup/backup-automatic-query.service';
import BackupAutomaticScheduleResolver from '@backend/application/backup/backup-automatic-schedule.resolver';
import BackupAutomaticSchedulerService from '@backend/application/backup/backup-automatic-scheduler.service';
import BackupAutomaticStateService from '@backend/application/backup/backup-automatic-state.service';
import BackupRemoteCreateService from '@backend/application/backup/backup-remote-create.service';
import BackupRemoteDownloadService from '@backend/application/backup/backup-remote-download.service';
import BackupRemoteRestoreSelectionService from '@backend/application/backup/backup-remote-restore-selection.service';
import BackupRemoteRestoreSessionService from '@backend/application/backup/backup-remote-restore-session.service';
import BackupRemoteService from '@backend/application/backup/backup-remote.service';
import BackupRestoreSelectionService from '@backend/application/backup/backup-restore-selection.service';
import BackupService from '@backend/application/backup/backup.service';
import OtpvPackageSelectionService from '@backend/application/backup/otpv-package-selection.service';
import OtpvV3RestoreFinalizeService from '@backend/application/backup/otpv-v3-restore-finalize.service';
import OtpvV3RestoreUnlockService from '@backend/application/backup/otpv-v3-restore-unlock.service';
import CajaService from '@backend/application/caja/caja.service';
import CajaInformePrintService from '@backend/application/caja/informes/caja-informe-print.service';
import InformeDetalladoService from '@backend/application/caja/informes/informe-detallado.service';
import InformePeriodoResolver from '@backend/application/caja/informes/informe-periodo.resolver';
import InformeSimpleService from '@backend/application/caja/informes/informe-simple.service';
import InformeVentasService from '@backend/application/caja/informes/informe-ventas.service';
import CategoriasService from '@backend/application/categorias/categorias.service';
import ClienteFacturaDocumentosService from '@backend/application/clientes/cliente-factura-documentos.service';
import ClienteFacturaEmailService from '@backend/application/clientes/cliente-factura-email.service';
import ClienteFacturaPdfHtmlBuilder from '@backend/application/clientes/cliente-factura-pdf-html.builder';
import ClienteFacturaPdfService from '@backend/application/clientes/cliente-factura-pdf.service';
import ClienteFacturaPrintService from '@backend/application/clientes/cliente-factura-print.service';
import ClienteFacturasService from '@backend/application/clientes/cliente-facturas.service';
import ClientesService from '@backend/application/clientes/clientes.service';
import PedidoArchivosService from '@backend/application/compras/pedidos/pedido-archivos.service';
import PedidosService from '@backend/application/compras/pedidos/pedidos.service';
import ConfigurationService from '@backend/application/configuration/configuration.service';
import InstallationService from '@backend/application/configuration/installation.service';
import EmpleadosService from '@backend/application/empleados/empleados.service';
import ImageAssetPromotionService from '@backend/application/files/image-asset-promotion.service';
import ImageStagingService from '@backend/application/files/image-staging.service';
import LegacyImportService from '@backend/application/legacy-import/legacy-import.service';
import MarcasService from '@backend/application/marcas/marcas.service';
import PrintingService from '@backend/application/printing/printing.service';
import ProveedoresService from '@backend/application/proveedores/proveedores.service';
import ReservasService from '@backend/application/reservas/reservas.service';
import { SystemService } from '@backend/application/system/system.service';
import TiposPagoService from '@backend/application/tipos-pago/tipos-pago.service';
import VentaTicketBaiMapper from '@backend/application/ventas/venta-ticket-bai.mapper';
import VentasArticulosService from '@backend/application/ventas/ventas-articulos.service';
import VentasContextService from '@backend/application/ventas/ventas-context.service';
import VentasDevolucionesService from '@backend/application/ventas/ventas-devoluciones.service';
import VentasHistoricoService from '@backend/application/ventas/ventas-historico.service';
import VentasPersistenciaService from '@backend/application/ventas/ventas-persistencia.service';
import VentasPostventaService from '@backend/application/ventas/ventas-postventa.service';
import VentasTicketBaiService from '@backend/application/ventas/ventas-ticket-bai.service';
import VentasTicketEmailService from '@backend/application/ventas/ventas-ticket-email.service';
import VentasTicketsService from '@backend/application/ventas/ventas-tickets.service';
import type CaducidadReportWindow from '@backend/contracts/almacen/caducidades/caducidad-report-window.interface';
import type CaducidadesRepository from '@backend/contracts/almacen/caducidades/caducidades.repository.interface';
import type ImprentaPrintWindow from '@backend/contracts/almacen/imprenta/imprenta-print-window.interface';
import type ImprentaRepository from '@backend/contracts/almacen/imprenta/imprenta.repository.interface';
import type InventarioCsvFileSaver from '@backend/contracts/almacen/inventario/inventario-csv-file-saver.interface';
import type InventarioPrintWindow from '@backend/contracts/almacen/inventario/inventario-print-window.interface';
import type InventarioRepository from '@backend/contracts/almacen/inventario/inventario.repository.interface';
import type ArticulosRepository from '@backend/contracts/articulos/articulos.repository.interface';
import type BackupAutomaticStateRepository from '@backend/contracts/backup/backup-automatic-state.repository.interface';
import type { BackupRemoteClient } from '@backend/contracts/backup/backup-remote-client.interface';
import type BackupRemoteCredentialStorage from '@backend/contracts/backup/backup-remote-credential-storage.interface';
import type DatabaseSnapshot from '@backend/contracts/backup/database-snapshot.interface';
import type { OtpvV3Crypto } from '@backend/contracts/backup/otpv-v3-crypto.interface';
import type { OtpvV3PackageBuilder } from '@backend/contracts/backup/otpv-v3-package-builder.interface';
import type { OtpvV3PayloadBuilder } from '@backend/contracts/backup/otpv-v3-payload-builder.interface';
import type CajaRepository from '@backend/contracts/caja/caja.repository.interface';
import type CajaInformePrintWindow from '@backend/contracts/caja/informes/caja-informe-print-window.interface';
import type InformeDetalladoRepository from '@backend/contracts/caja/informes/informe-detallado.repository.interface';
import type InformeSimpleRepository from '@backend/contracts/caja/informes/informe-simple.repository.interface';
import type InformeVentasRepository from '@backend/contracts/caja/informes/informe-ventas.repository.interface';
import type CategoriaRepository from '@backend/contracts/categorias/categoria.repository.interface';
import type ClienteFacturaDocumentosRepository from '@backend/contracts/clientes/cliente-factura-documentos.repository.interface';
import type ClienteFacturaPdfStorage from '@backend/contracts/clientes/cliente-factura-pdf-storage.interface';
import type ClienteFacturaPreviewWindow from '@backend/contracts/clientes/cliente-factura-preview-window.interface';
import type ClienteFacturasRepository from '@backend/contracts/clientes/cliente-facturas.repository.interface';
import type ClienteRepository from '@backend/contracts/clientes/cliente.repository.interface';
import type PedidoArchivoDialog from '@backend/contracts/compras/pedidos/pedido-archivo-dialog.interface';
import type PedidoArchivoStorage from '@backend/contracts/compras/pedidos/pedido-archivo-storage.interface';
import type PedidoArchivosRepository from '@backend/contracts/compras/pedidos/pedido-archivos.repository.interface';
import type PedidosRepository from '@backend/contracts/compras/pedidos/pedidos.repository.interface';
import type AppDataRepository from '@backend/contracts/configuration/app-data.repository';
import type InstallationDatabase from '@backend/contracts/configuration/installation-database.interface';
import type InstallationFinalizer from '@backend/contracts/configuration/installation-finalizer.interface';
import type InstallationStaging from '@backend/contracts/configuration/installation-staging.interface';
import type LogoStorage from '@backend/contracts/configuration/logo-storage.interface';
import type SecretStorage from '@backend/contracts/configuration/secret-storage.interface';
import type { EmailSender } from '@backend/contracts/email/email-sender.interface';
import type EmpleadoRepository from '@backend/contracts/empleados/empleado.repository.interface';
import type ApplicationLogger from '@backend/contracts/logging/application-logger.interface';
import type MarcaRepository from '@backend/contracts/marcas/marca.repository.interface';
import type A4DocumentRenderer from '@backend/contracts/printing/a4-document-renderer.interface';
import type HtmlDocumentRenderer from '@backend/contracts/printing/html-document-renderer.interface';
import type PdfPrintDialog from '@backend/contracts/printing/pdf-print-dialog.interface';
import type PrinterProvider from '@backend/contracts/printing/printer.provider.interface';
import type PrintingSettingsRepository from '@backend/contracts/printing/printing-settings.repository.interface';
import type ProveedorRepository from '@backend/contracts/proveedores/proveedor.repository.interface';
import type ReservasRepository from '@backend/contracts/reservas/reservas.repository.interface';
import type LegacyPasswordVerifier from '@backend/contracts/security/legacy-password-verifier.interface';
import type PasswordHasher from '@backend/contracts/security/password-hasher.interface';
import type ApplicationPaths from '@backend/contracts/system/application-paths.interface';
import type AssetUrlBuilder from '@backend/contracts/system/asset-url-builder.interface';
import type { ImageProcessor } from '@backend/contracts/system/image-processor.interface';
import type { TicketBaiClient } from '@backend/contracts/ticket-bai/ticket-bai-client.interface';
import type TiendaOnlineArticulosRepository from '@backend/contracts/tienda-online/tienda-online-articulos.repository.interface';
import type { TiendaOnlineCatalogoRepository } from '@backend/contracts/tienda-online/tienda-online-catalogo.interface';
import type TipoPagoRepository from '@backend/contracts/tipos-pago/tipo-pago.repository.interface';
import type VentaTicketPdfStorage from '@backend/contracts/ventas/venta-ticket-pdf-storage.interface';
import type VentasArticulosRepository from '@backend/contracts/ventas/ventas-articulos.repository.interface';
import type VentasContextRepository from '@backend/contracts/ventas/ventas-context.repository.interface';
import type VentasDevolucionesRepository from '@backend/contracts/ventas/ventas-devoluciones.repository.interface';
import type VentasHistoricoRepository from '@backend/contracts/ventas/ventas-historico.repository.interface';
import type VentasPersistenciaRepository from '@backend/contracts/ventas/ventas-persistencia.repository.interface';
import type VentasPostventaRepository from '@backend/contracts/ventas/ventas-postventa.repository.interface';
import type VentasTicketBaiRepository from '@backend/contracts/ventas/ventas-ticket-bai.repository.interface';
import type VentasTicketsRepository from '@backend/contracts/ventas/ventas-tickets.repository.interface';
import DefaultLegacyImportReviewDecisionValidator from '@backend/domain/legacy-import/default-legacy-import-review-decision.validator';
import type ApplicationComposition from '@bootstrap/application-composition.interface';
import { TiendaOnlineEjecucionService } from '@bootstrap/tienda-online-ejecucion.service';
import { TiendaOnlineSchedulerService } from '@bootstrap/tienda-online-scheduler.service';
import FileOtpvV3RequiredContentValidator from '@infrastructure/backup/file-otpv-v3-required-content.validator';
import FileOtpvV3RestoreStagingPreparer from '@infrastructure/backup/file-otpv-v3-restore-staging.preparer';
import FileOtpvV3RestoreWorkspace from '@infrastructure/backup/file-otpv-v3-restore-workspace';
import HttpBackupRemoteClient from '@infrastructure/backup/http-backup-remote.client';
import InMemoryBackupRemoteCredentialStorage from '@infrastructure/backup/in-memory-backup-remote-credential.storage';
import InMemoryOtpvV3PreparedRestoreStore from '@infrastructure/backup/in-memory-otpv-v3-prepared-restore.store';
import InMemoryOtpvV3RestoreSelectionStore from '@infrastructure/backup/in-memory-otpv-v3-restore-selection.store';
import NodeOtpvV3Crypto from '@infrastructure/backup/node-otpv-v3-crypto';
import YauzlOtpvPackageInspector from '@infrastructure/backup/yauzl-otpv-package.inspector';
import YauzlOtpvV3EncryptedPayloadExtractor from '@infrastructure/backup/yauzl-otpv-v3-encrypted-payload.extractor';
import YauzlOtpvV3FilesExtractor from '@infrastructure/backup/yauzl-otpv-v3-files.extractor';
import YauzlOtpvV3PayloadInspector from '@infrastructure/backup/yauzl-otpv-v3-payload.inspector';
import YauzlOtpvV3RequiredContentExtractor from '@infrastructure/backup/yauzl-otpv-v3-required-content.extractor';
import YazlOtpvV3PackageBuilder from '@infrastructure/backup/yazl-otpv-v3-package.builder';
import YazlOtpvV3PayloadBuilder from '@infrastructure/backup/yazl-otpv-v3-payload.builder';
import BetterSqlite3DatabaseSnapshot from '@infrastructure/database/better-sqlite3/better-sqlite3-database-snapshot';
import NewInstallationDataService from '@infrastructure/database/initial-data/new-installation-data.service';
import completeDatabaseSchema from '@infrastructure/database/schema/complete-database-schema';
import completeDatabaseSchemaTables from '@infrastructure/database/schema/complete-database-schema.tables';
import DatabaseSchemaService from '@infrastructure/database/schema/database-schema.service';
import TypeOrmCaducidadesRepository from '@infrastructure/database/typeorm/almacen/caducidades/typeorm-caducidades.repository';
import TypeOrmImprentaRepository from '@infrastructure/database/typeorm/almacen/imprenta/typeorm-imprenta.repository';
import TypeOrmInventarioRepository from '@infrastructure/database/typeorm/almacen/inventario/typeorm-inventario.repository';
import TypeOrmInformeDetalladoRepository from '@infrastructure/database/typeorm/caja/informes/typeorm-informe-detallado.repository';
import TypeOrmInformeSimpleRepository from '@infrastructure/database/typeorm/caja/informes/typeorm-informe-simple.repository';
import TypeOrmInformeVentasRepository from '@infrastructure/database/typeorm/caja/informes/typeorm-informe-ventas.repository';
import TypeOrmPedidosRepository from '@infrastructure/database/typeorm/compras/pedidos/typeorm-pedidos.repository';
import TypeOrmApplicationDatabase from '@infrastructure/database/typeorm/typeorm-application-database';
import TypeOrmArticulosRepository from '@infrastructure/database/typeorm/typeorm-articulos.repository';
import TypeOrmCajaRepository from '@infrastructure/database/typeorm/typeorm-caja.repository';
import TypeOrmCategoriaRepository from '@infrastructure/database/typeorm/typeorm-categoria.repository';
import TypeOrmClienteFacturasRepository from '@infrastructure/database/typeorm/typeorm-cliente-facturas.repository';
import TypeOrmClienteRepository from '@infrastructure/database/typeorm/typeorm-cliente.repository';
import TypeOrmDataSourceFactory from '@infrastructure/database/typeorm/typeorm-data-source.factory';
import TypeOrmEmpleadoRepository from '@infrastructure/database/typeorm/typeorm-empleado.repository';
import TypeOrmInstallationDatabase from '@infrastructure/database/typeorm/typeorm-installation-database';
import TypeOrmMarcaRepository from '@infrastructure/database/typeorm/typeorm-marca.repository';
import TypeOrmProveedorRepository from '@infrastructure/database/typeorm/typeorm-proveedor.repository';
import TypeOrmReservasRepository from '@infrastructure/database/typeorm/typeorm-reservas.repository';
import TypeOrmTiendaOnlineCatalogoRepository from '@infrastructure/database/typeorm/typeorm-tienda-online-catalogo.repository';
import TypeOrmTipoPagoRepository from '@infrastructure/database/typeorm/typeorm-tipo-pago.repository';
import TypeOrmVentasArticulosRepository from '@infrastructure/database/typeorm/typeorm-ventas-articulos.repository';
import TypeOrmVentasContextRepository from '@infrastructure/database/typeorm/typeorm-ventas-context.repository';
import TypeOrmVentasDevolucionesRepository from '@infrastructure/database/typeorm/typeorm-ventas-devoluciones.repository';
import TypeOrmVentasHistoricoRepository from '@infrastructure/database/typeorm/typeorm-ventas-historico.repository';
import TypeOrmVentasPersistenciaRepository from '@infrastructure/database/typeorm/typeorm-ventas-persistencia.repository';
import TypeOrmVentasPostventaRepository from '@infrastructure/database/typeorm/typeorm-ventas-postventa.repository';
import TypeOrmVentasTicketBaiRepository from '@infrastructure/database/typeorm/typeorm-ventas-ticket-bai.repository';
import TypeOrmVentasTicketsRepository from '@infrastructure/database/typeorm/typeorm-ventas-tickets.repository';
import ElectronCaducidadReportWindow from '@infrastructure/electron/almacen/electron-caducidad-report-window';
import ElectronImprentaPrintWindow from '@infrastructure/electron/almacen/electron-imprenta-print-window';
import ElectronInventarioCsvFileSaver from '@infrastructure/electron/almacen/electron-inventario-csv-file-saver';
import ElectronInventarioPrintWindow from '@infrastructure/electron/almacen/electron-inventario-print-window';
import ElectronCajaInformePrintWindow from '@infrastructure/electron/caja/electron-caja-informe-print-window';
import ElectronPedidoArchivoDialog from '@infrastructure/electron/compras/electron-pedido-archivo-dialog';
import ElectronA4DocumentRenderer from '@infrastructure/electron/electron-a4-document.renderer';
import ElectronAssetUrlBuilder from '@infrastructure/electron/electron-asset-url.builder';
import ElectronClienteFacturaPreviewWindow from '@infrastructure/electron/electron-cliente-factura-preview-window';
import ElectronHtmlDocumentRenderer from '@infrastructure/electron/electron-html-document.renderer';
import ElectronLegacyImportDialog from '@infrastructure/electron/electron-legacy-import-dialog';
import ElectronLogoStorage from '@infrastructure/electron/electron-logo.storage';
import ElectronOtpvPackageDialog from '@infrastructure/electron/electron-otpv-package-dialog';
import ElectronPdfPrintDialog from '@infrastructure/electron/electron-pdf-print-dialog';
import ElectronPrinterProvider from '@infrastructure/electron/electron-printer.provider';
import { ElectronRuntimeInfoProvider } from '@infrastructure/electron/electron-runtime-info.provider';
import ElectronSafeStorageBackupRemoteCredentialStorage from '@infrastructure/electron/electron-safe-storage-backup-remote-credential-storage';
import ElectronSafeStorageSecretStorage from '@infrastructure/electron/electron-safe-storage-secret-storage';
import { getMainWindow } from '@infrastructure/electron/main-window';
import NodemailerEmailSender from '@infrastructure/email/nodemailer-email.sender';
import FileClienteFacturaPdfStorage from '@infrastructure/filesystem/file-cliente-factura-pdf.storage';
import FileInstallationStaging from '@infrastructure/filesystem/file-installation-staging';
import FilePedidoArchivoStorage from '@infrastructure/filesystem/file-pedido-archivo.storage';
import FileVentaTicketPdfStorage from '@infrastructure/filesystem/file-venta-ticket-pdf.storage';
import FilesystemImageFileStorage from '@infrastructure/filesystem/filesystem-image-file.storage';
import FilesystemImageStagingStorage from '@infrastructure/filesystem/filesystem-image-staging.storage';
import JsonAppDataRepository from '@infrastructure/filesystem/json-app-data.repository';
import JsonBackupAutomaticStateRepository from '@infrastructure/filesystem/json-backup-automatic-state.repository';
import JsonPrintingSettingsRepository from '@infrastructure/filesystem/json-printing-settings.repository';
import SharpImageProcessor from '@infrastructure/filesystem/sharp-image.processor';
import InMemoryLegacyImportSelectionStore from '@infrastructure/legacy-import/in-memory-legacy-import-selection.store';
import MariaDbInsertParser from '@infrastructure/legacy-import/maria-db-insert.parser';
import NodeLegacyImportRunner from '@infrastructure/legacy-import/node-legacy-import.runner';
import YauzlLegacyImportDumpAnalyzer from '@infrastructure/legacy-import/yauzl-legacy-import-dump.analyzer';
import YauzlLegacyImportPackageConfigurationReader from '@infrastructure/legacy-import/yauzl-legacy-import-package-configuration.reader';
import YauzlLegacyImportPackageInspector from '@infrastructure/legacy-import/yauzl-legacy-import-package.inspector';
import BcryptLegacyPasswordVerifier from '@infrastructure/security/bcrypt-legacy-password-verifier';
import NodeScryptPasswordHasher from '@infrastructure/security/node-scrypt-password-hasher';
import TicketBaiWsTicketBaiClient from '@infrastructure/ticket-bai/ticket-bai-ws.client';
import registerAlmacenIpc from '@ipc/almacen/register-almacen-ipc';
import registerCaducidadReportIpc from '@ipc/almacen/register-caducidad-report-ipc';
import registerImprentaPrintIpc from '@ipc/almacen/register-imprenta-print-ipc';
import registerInventarioPrintIpc from '@ipc/almacen/register-inventario-print-ipc';
import registerArticulosIpc from '@ipc/articulos/register-articulos-ipc';
import registerCategoriasIpc from '@ipc/articulos/register-categorias-ipc';
import registerBackupIpc from '@ipc/backup/register-backup-ipc';
import registerCajaInformePrintIpc from '@ipc/caja/register-caja-informe-print-ipc';
import registerClienteFacturaPreviewIpc from '@ipc/clientes/register-cliente-factura-preview-ipc';
import registerClientesIpc from '@ipc/clientes/register-clientes-ipc';
import registerComprasIpc from '@ipc/compras/register-compras-ipc';
import registerMarcasIpc from '@ipc/compras/register-marcas-ipc';
import registerProveedoresIpc from '@ipc/compras/register-proveedores-ipc';
import registerCajaIpc from '@ipc/configuration/register-caja-ipc';
import registerConfigurationIpc from '@ipc/configuration/register-configuration-ipc';
import registerEmpleadosIpc from '@ipc/configuration/register-empleados-ipc';
import registerPrintingIpc from '@ipc/configuration/register-printing-ipc';
import registerTiposPagoIpc from '@ipc/configuration/register-tipos-pago-ipc';
import registerApplicationIpc from '@ipc/register-application-ipc';
import registerFilesIpc from '@ipc/register-files-ipc';
import registerLegacyImportIpc from '@ipc/register-legacy-import-ipc';
import registerLoggingIpc from '@ipc/register-logging-ipc';
import { registerSystemIpc } from '@ipc/register-system-ipc';
import registerReservasIpc from '@ipc/ventas/register-reservas-ipc';
import registerVentasIpc from '@ipc/ventas/register-ventas-ipc';
import { join } from 'node:path';

/**
 * Construye el grafo de dependencias de la aplicación,
 * registra sus canales IPC y devuelve los servicios
 * cuyo ciclo de vida pertenece al proceso principal.
 */
export default function createApplicationComposition(
  applicationPaths: ApplicationPaths,
  applicationVersion: string,
  installationFinalizer: InstallationFinalizer,
  applicationLogger: ApplicationLogger,
): ApplicationComposition {
  /*
   * Configuración definitiva.
   */
  const appDataRepository: AppDataRepository = new JsonAppDataRepository(
    applicationPaths.appDataFile,
  );

  const imageProcessor: ImageProcessor = new SharpImageProcessor();

  const operationalSecretStorage: SecretStorage = new ElectronSafeStorageSecretStorage(
    applicationPaths.secretsFile,
  );

  const operationalLogoStorage: LogoStorage = new ElectronLogoStorage(
    applicationPaths.logoFile,
    imageProcessor,
  );

  const configurationService: ConfigurationService = new ConfigurationService(
    appDataRepository,
    operationalSecretStorage,
    operationalLogoStorage,
    applicationLogger,
  );

  const printingSettingsRepository: PrintingSettingsRepository = new JsonPrintingSettingsRepository(
    applicationPaths.printingSettingsFile,
  );

  /*
   * Copias de seguridad.
   */
  const databaseSnapshot: DatabaseSnapshot = new BetterSqlite3DatabaseSnapshot(
    applicationPaths.databaseFile,
    applicationLogger,
  );

  const backupCrypto: OtpvV3Crypto = new NodeOtpvV3Crypto();

  const backupRemoteCredentialStorage: BackupRemoteCredentialStorage =
    new ElectronSafeStorageBackupRemoteCredentialStorage(
      applicationPaths.backupRemoteCredentialsFile,
    );

  const backupPayloadBuilder: OtpvV3PayloadBuilder = new YazlOtpvV3PayloadBuilder(
    applicationPaths,
    databaseSnapshot,
    appDataRepository,
    operationalSecretStorage,
    backupRemoteCredentialStorage,
    backupCrypto,
    applicationLogger,
  );

  const backupPackageBuilder: OtpvV3PackageBuilder = new YazlOtpvV3PackageBuilder(
    applicationVersion,
    backupPayloadBuilder,
    applicationLogger,
  );

  const backupService: BackupService = new BackupService(
    applicationPaths.backupsDirectory,
    operationalSecretStorage,
    backupPackageBuilder,
  );

  const backupRemoteClient: BackupRemoteClient = new HttpBackupRemoteClient(
    'https://apitpvbackup.osumi.dev/api/v1',
    applicationLogger,
  );

  const backupRemoteService: BackupRemoteService = new BackupRemoteService(
    backupRemoteClient,
    backupRemoteCredentialStorage,
  );

  /*
   * Sesión remota temporal utilizada exclusivamente
   * durante una restauración sobre instalación limpia.
   *
   * Estas credenciales nunca se escriben en disco.
   */
  const backupRemoteRestoreCredentialStorage: BackupRemoteCredentialStorage =
    new InMemoryBackupRemoteCredentialStorage();

  const backupRemoteRestoreService: BackupRemoteService = new BackupRemoteService(
    backupRemoteClient,
    backupRemoteRestoreCredentialStorage,
  );

  const backupRemoteRestoreDirectory: string = join(
    applicationPaths.stagingDirectory,
    'remote-restore',
  );

  const backupRemoteRestoreDownloadService: BackupRemoteDownloadService =
    new BackupRemoteDownloadService(
      backupRemoteRestoreDirectory,
      backupRemoteRestoreService,
      applicationLogger,
    );

  const backupRemoteCreateService: BackupRemoteCreateService = new BackupRemoteCreateService(
    join(applicationPaths.stagingDirectory, 'remote-upload'),
    backupService,
    backupRemoteService,
    applicationLogger,
  );

  const backupRemoteDownloadService: BackupRemoteDownloadService = new BackupRemoteDownloadService(
    applicationPaths.backupsDirectory,
    backupRemoteService,
    applicationLogger,
  );

  /*
   * Copias remotas automáticas.
   */
  const backupAutomaticStateRepository: BackupAutomaticStateRepository =
    new JsonBackupAutomaticStateRepository(
      applicationPaths.backupAutomaticStateFile,
      applicationLogger,
    );

  const backupAutomaticScheduleResolver: BackupAutomaticScheduleResolver =
    new BackupAutomaticScheduleResolver();

  const backupAutomaticStateService: BackupAutomaticStateService = new BackupAutomaticStateService(
    backupAutomaticStateRepository,
    backupAutomaticScheduleResolver,
  );

  const backupAutomaticQueryService: BackupAutomaticQueryService = new BackupAutomaticQueryService(
    appDataRepository,
    backupAutomaticStateService,
  );

  const backupAutomaticExecutionService: BackupAutomaticExecutionService =
    new BackupAutomaticExecutionService(
      appDataRepository,
      backupRemoteCredentialStorage,
      backupAutomaticStateService,
      backupRemoteCreateService,
    );

  const backupAutomaticSchedulerService: BackupAutomaticSchedulerService =
    new BackupAutomaticSchedulerService(backupAutomaticExecutionService, applicationLogger);

  /*
   * Almacenamiento temporal utilizado durante
   * una nueva instalación.
   */
  const stagingAppDataRepository: AppDataRepository = new JsonAppDataRepository(
    applicationPaths.stagingAppDataFile,
  );

  const stagingLogoStorage: LogoStorage = new ElectronLogoStorage(
    applicationPaths.stagingLogoFile,
    imageProcessor,
  );

  const stagingSecretStorage: SecretStorage = new ElectronSafeStorageSecretStorage(
    applicationPaths.stagingSecretsFile,
  );

  const installationStaging: InstallationStaging = new FileInstallationStaging(
    applicationPaths.stagingDirectory,
    applicationPaths.stagingFilesDirectory,
    stagingAppDataRepository,
    stagingLogoStorage,
    stagingSecretStorage,
    applicationLogger,
  );

  /*
   * Infraestructura de SQLite.
   */
  const passwordHasher: PasswordHasher = new NodeScryptPasswordHasher();

  const legacyPasswordVerifier: LegacyPasswordVerifier = new BcryptLegacyPasswordVerifier();

  const dataSourceFactory: TypeOrmDataSourceFactory = new TypeOrmDataSourceFactory();

  const operationalDatabase: TypeOrmApplicationDatabase = new TypeOrmApplicationDatabase(
    applicationPaths.databaseFile,
    dataSourceFactory,
  );

  /*
   * Conexión independiente para las operaciones online.
   *
   * Utiliza el mismo fichero SQLite, pero no comparte
   * el contexto transaccional del TPV presencial.
   *
   * Ante contención de escritura preferimos que la
   * importación falle y se recupere posteriormente.
   */
  const tiendaOnlineDatabase: TypeOrmApplicationDatabase = new TypeOrmApplicationDatabase(
    applicationPaths.databaseFile,
    new TypeOrmDataSourceFactory(50),
  );

  const databaseSchemaService: DatabaseSchemaService = new DatabaseSchemaService(
    completeDatabaseSchema,
    completeDatabaseSchemaTables,
  );

  const newInstallationDataService: NewInstallationDataService = new NewInstallationDataService();

  const otpvV3RequiredContentExtractor: YauzlOtpvV3RequiredContentExtractor =
    new YauzlOtpvV3RequiredContentExtractor(applicationLogger);

  const otpvV3RequiredContentValidator: FileOtpvV3RequiredContentValidator =
    new FileOtpvV3RequiredContentValidator(dataSourceFactory, databaseSchemaService);

  /*
   * Estado de la aplicación.
   */
  const applicationStateService: ApplicationStateService = new ApplicationStateService(
    applicationPaths.databaseFile,
    applicationPaths.appDataFile,
    dataSourceFactory,
    databaseSchemaService,
    applicationLogger,
  );

  /*
   * Servicios operativos.
   */
  const assetUrlBuilder: AssetUrlBuilder = new ElectronAssetUrlBuilder();

  /*
   * Infraestructura operacional de imágenes.
   */

  const imageFileStorage: FilesystemImageFileStorage = new FilesystemImageFileStorage(
    applicationPaths.filesDirectory,
  );

  const imageStagingStorage: FilesystemImageStagingStorage = new FilesystemImageStagingStorage(
    applicationPaths.stagingFilesDirectory,
  );

  const imageStagingService: ImageStagingService = new ImageStagingService(
    imageProcessor,
    imageStagingStorage,
    assetUrlBuilder,
    applicationLogger,
  );

  const imageAssetPromotionService: ImageAssetPromotionService = new ImageAssetPromotionService(
    imageStagingService,
    imageStagingStorage,
    imageFileStorage,
    applicationLogger,
  );

  /*
   * Almacén.
   */
  const inventarioRepository: InventarioRepository = new TypeOrmInventarioRepository(
    operationalDatabase,
  );
  const caducidadesRepository: CaducidadesRepository = new TypeOrmCaducidadesRepository(
    operationalDatabase,
  );
  const imprentaRepository: ImprentaRepository = new TypeOrmImprentaRepository(operationalDatabase);
  const inventarioService: InventarioService = new InventarioService(
    inventarioRepository,
    applicationLogger,
  );
  const caducidadesService: CaducidadesService = new CaducidadesService(
    caducidadesRepository,
    applicationLogger,
  );
  const imprentaService: ImprentaService = new ImprentaService(
    imprentaRepository,
    applicationLogger,
  );

  const inventarioCsvBuilder: InventarioCsvBuilder = new InventarioCsvBuilder();
  const inventarioCsvFileSaver: InventarioCsvFileSaver = new ElectronInventarioCsvFileSaver(
    getMainWindow,
  );

  const inventarioCsvService: InventarioCsvService = new InventarioCsvService(
    inventarioService,
    inventarioCsvBuilder,
    inventarioCsvFileSaver,
    applicationLogger,
  );

  const inventarioPrintWindow: InventarioPrintWindow = new ElectronInventarioPrintWindow(
    getMainWindow,
    applicationLogger,
  );

  const inventarioPrintService: InventarioPrintService = new InventarioPrintService(
    inventarioService,
    inventarioPrintWindow,
  );

  const caducidadReportWindow: CaducidadReportWindow = new ElectronCaducidadReportWindow(
    getMainWindow,
    applicationLogger,
  );
  const caducidadReportService: CaducidadReportService = new CaducidadReportService(
    caducidadesService,
    caducidadReportWindow,
  );

  const imprentaPrintWindow: ImprentaPrintWindow = new ElectronImprentaPrintWindow(
    getMainWindow,
    applicationLogger,
  );
  const imprentaPrintService: ImprentaPrintService = new ImprentaPrintService(
    imprentaService,
    imprentaPrintWindow,
  );

  /*
   * Compras.
   */
  const typeOrmPedidosRepository: TypeOrmPedidosRepository = new TypeOrmPedidosRepository(
    operationalDatabase,
  );

  const pedidosRepository: PedidosRepository = typeOrmPedidosRepository;
  const pedidoArchivosRepository: PedidoArchivosRepository = typeOrmPedidosRepository;
  const pedidosService: PedidosService = new PedidosService(pedidosRepository);
  const pedidoArchivoDialog: PedidoArchivoDialog = new ElectronPedidoArchivoDialog(getMainWindow);
  const pedidoArchivoStorage: PedidoArchivoStorage = new FilePedidoArchivoStorage(
    applicationPaths.filesDirectory,
    applicationLogger,
  );

  const pedidoArchivosService: PedidoArchivosService = new PedidoArchivosService(
    pedidoArchivosRepository,
    pedidoArchivoDialog,
    pedidoArchivoStorage,
    applicationLogger,
  );

  /*
   * Artículos.
   */

  const articulosRepository: ArticulosRepository = new TypeOrmArticulosRepository(
    operationalDatabase,
  );

  const articulosService: ArticulosService = new ArticulosService(
    articulosRepository,
    assetUrlBuilder,
    imageAssetPromotionService,
    imageStagingService,
  );

  const marcaRepository: MarcaRepository = new TypeOrmMarcaRepository(operationalDatabase);
  const marcasService: MarcasService = new MarcasService(
    marcaRepository,
    assetUrlBuilder,
    imageAssetPromotionService,
    imageStagingService,
  );

  const proveedorRepository: ProveedorRepository = new TypeOrmProveedorRepository(
    operationalDatabase,
  );
  const proveedoresService: ProveedoresService = new ProveedoresService(
    proveedorRepository,
    assetUrlBuilder,
    imageAssetPromotionService,
    imageStagingService,
  );

  const empleadoRepository: EmpleadoRepository = new TypeOrmEmpleadoRepository(operationalDatabase);

  const empleadosService: EmpleadosService = new EmpleadosService(
    empleadoRepository,
    passwordHasher,
    legacyPasswordVerifier,
  );

  const tipoPagoRepository: TipoPagoRepository = new TypeOrmTipoPagoRepository(operationalDatabase);

  const tiposPagoService: TiposPagoService = new TiposPagoService(
    tipoPagoRepository,
    assetUrlBuilder,
    imageAssetPromotionService,
    imageStagingService,
  );

  const clienteRepository: ClienteRepository = new TypeOrmClienteRepository(operationalDatabase);
  const clientesService: ClientesService = new ClientesService(clienteRepository);

  const typeOrmClienteFacturasRepository: TypeOrmClienteFacturasRepository =
    new TypeOrmClienteFacturasRepository(operationalDatabase);

  const clienteFacturasRepository: ClienteFacturasRepository = typeOrmClienteFacturasRepository;
  const clienteFacturaDocumentosRepository: ClienteFacturaDocumentosRepository =
    typeOrmClienteFacturasRepository;

  const clienteFacturasService: ClienteFacturasService = new ClienteFacturasService(
    clienteFacturasRepository,
    applicationLogger,
  );
  const clienteFacturaDocumentosService: ClienteFacturaDocumentosService =
    new ClienteFacturaDocumentosService(configurationService, clienteFacturaDocumentosRepository);

  const clienteFacturaPdfStorage: ClienteFacturaPdfStorage = new FileClienteFacturaPdfStorage(
    join(applicationPaths.filesDirectory, 'clientes', 'facturas'),
    applicationLogger,
  );
  const a4DocumentRenderer: A4DocumentRenderer = new ElectronA4DocumentRenderer();
  const clienteFacturaPdfHtmlBuilder: ClienteFacturaPdfHtmlBuilder =
    new ClienteFacturaPdfHtmlBuilder();
  const clienteFacturaPdfService: ClienteFacturaPdfService = new ClienteFacturaPdfService(
    clienteFacturaDocumentosService,
    clienteFacturaPdfHtmlBuilder,
    a4DocumentRenderer,
    clienteFacturaPdfStorage,
    applicationLogger,
  );

  const clienteFacturaPrintDialog: PdfPrintDialog = new ElectronPdfPrintDialog(getMainWindow);
  const clienteFacturaPrintService: ClienteFacturaPrintService = new ClienteFacturaPrintService(
    clienteFacturaPdfService,
    clienteFacturaPrintDialog,
    applicationLogger,
  );

  const clienteFacturaPreviewWindow: ClienteFacturaPreviewWindow =
    new ElectronClienteFacturaPreviewWindow(getMainWindow, applicationLogger);

  const reservasRepository: ReservasRepository = new TypeOrmReservasRepository(operationalDatabase);
  const reservasService: ReservasService = new ReservasService(
    reservasRepository,
    applicationLogger,
  );

  const categoriaRepository: CategoriaRepository = new TypeOrmCategoriaRepository(
    operationalDatabase,
  );
  const categoriasService: CategoriasService = new CategoriasService(categoriaRepository);

  const cajaRepository: CajaRepository = new TypeOrmCajaRepository(operationalDatabase);
  const cajaService: CajaService = new CajaService(cajaRepository, applicationLogger);

  const informePeriodoResolver: InformePeriodoResolver = new InformePeriodoResolver();

  const informeSimpleRepository: InformeSimpleRepository = new TypeOrmInformeSimpleRepository(
    operationalDatabase,
  );

  const informeSimpleService: InformeSimpleService = new InformeSimpleService(
    informeSimpleRepository,
    informePeriodoResolver,
    applicationLogger,
  );

  const informeDetalladoRepository: InformeDetalladoRepository =
    new TypeOrmInformeDetalladoRepository(operationalDatabase);

  const informeDetalladoService: InformeDetalladoService = new InformeDetalladoService(
    informeDetalladoRepository,
    informePeriodoResolver,
    applicationLogger,
  );

  const informeVentasRepository: InformeVentasRepository = new TypeOrmInformeVentasRepository(
    operationalDatabase,
  );

  const informeVentasService: InformeVentasService = new InformeVentasService(
    informeVentasRepository,
    informePeriodoResolver,
    applicationLogger,
  );

  const cajaInformePrintWindow: CajaInformePrintWindow = new ElectronCajaInformePrintWindow(
    getMainWindow,
    applicationLogger,
  );

  const cajaInformePrintService: CajaInformePrintService = new CajaInformePrintService(
    informeSimpleService,
    informeDetalladoService,
    informeVentasService,
    cajaInformePrintWindow,
  );

  const ventasArticulosRepository: VentasArticulosRepository = new TypeOrmVentasArticulosRepository(
    operationalDatabase,
  );

  const ventasArticulosService: VentasArticulosService = new VentasArticulosService(
    ventasArticulosRepository,
    applicationLogger,
  );

  const ventasDevolucionesRepository: VentasDevolucionesRepository =
    new TypeOrmVentasDevolucionesRepository(operationalDatabase);

  const ventasDevolucionesService: VentasDevolucionesService = new VentasDevolucionesService(
    ventasDevolucionesRepository,
    applicationLogger,
  );

  const ventasContextRepository: VentasContextRepository = new TypeOrmVentasContextRepository(
    operationalDatabase,
  );

  const ventasContextService: VentasContextService = new VentasContextService(
    configurationService,
    ventasContextRepository,
    assetUrlBuilder,
  );

  const ventasPersistenciaRepository: VentasPersistenciaRepository =
    new TypeOrmVentasPersistenciaRepository(operationalDatabase);

  const ventasPersistenciaService: VentasPersistenciaService = new VentasPersistenciaService(
    ventasPersistenciaRepository,
    applicationLogger,
  );

  const ventasHistoricoRepository: VentasHistoricoRepository = new TypeOrmVentasHistoricoRepository(
    operationalDatabase,
  );

  const ventasHistoricoService: VentasHistoricoService = new VentasHistoricoService(
    ventasHistoricoRepository,
    applicationLogger,
  );

  const ventasPostventaRepository: VentasPostventaRepository = new TypeOrmVentasPostventaRepository(
    operationalDatabase,
  );

  const ventasPostventaService: VentasPostventaService = new VentasPostventaService(
    ventasPostventaRepository,
    ventasHistoricoService,
    applicationLogger,
  );

  const ventasTicketsRepository: VentasTicketsRepository = new TypeOrmVentasTicketsRepository(
    operationalDatabase,
  );

  const ventaTicketPdfStorage: VentaTicketPdfStorage = new FileVentaTicketPdfStorage(
    join(applicationPaths.filesDirectory, 'ventas', 'tickets'),
    applicationLogger,
  );

  const ventasTicketsService: VentasTicketsService = new VentasTicketsService(
    ventasTicketsRepository,
    ventaTicketPdfStorage,
  );

  const ventasTicketBaiRepository: VentasTicketBaiRepository = new TypeOrmVentasTicketBaiRepository(
    operationalDatabase,
  );

  const ventaTicketBaiMapper: VentaTicketBaiMapper = new VentaTicketBaiMapper();

  const ticketBaiClient: TicketBaiClient = new TicketBaiWsTicketBaiClient();

  const ventasTicketBaiService: VentasTicketBaiService = new VentasTicketBaiService(
    configurationService,
    operationalSecretStorage,
    ventasTicketsService,
    ventaTicketBaiMapper,
    ventasTicketBaiRepository,
    ticketBaiClient,
    applicationLogger,
  );

  /*
   * Sincronización con tiendas online.
   *
   * Los repositorios online utilizan una conexión
   * independiente al mismo fichero SQLite.
   */
  const tiendaOnlineArticulosRepository: TiendaOnlineArticulosRepository =
    new TypeOrmVentasArticulosRepository(tiendaOnlineDatabase);

  const tiendaOnlineCatalogoRepository: TiendaOnlineCatalogoRepository =
    new TypeOrmTiendaOnlineCatalogoRepository(tiendaOnlineDatabase);

  const tiendaOnlineTiposPagoRepository: TipoPagoRepository = new TypeOrmTipoPagoRepository(
    tiendaOnlineDatabase,
  );

  const tiendaOnlineVentasRepository: VentasPersistenciaRepository =
    new TypeOrmVentasPersistenciaRepository(tiendaOnlineDatabase);

  const tiendaOnlineTicketsRepository: VentasTicketsRepository = new TypeOrmVentasTicketsRepository(
    tiendaOnlineDatabase,
  );

  const tiendaOnlineTicketsService: VentasTicketsService = new VentasTicketsService(
    tiendaOnlineTicketsRepository,
    ventaTicketPdfStorage,
  );

  const tiendaOnlineFiscalRepository: VentasTicketBaiRepository =
    new TypeOrmVentasTicketBaiRepository(tiendaOnlineDatabase);

  const tiendaOnlineFiscalService: VentasTicketBaiService = new VentasTicketBaiService(
    configurationService,
    operationalSecretStorage,
    tiendaOnlineTicketsService,
    ventaTicketBaiMapper,
    tiendaOnlineFiscalRepository,
    ticketBaiClient,
    applicationLogger,
  );

  const tiendaOnlineEjecucionService = new TiendaOnlineEjecucionService({
    applicationStateReader: applicationStateService,
    appDataRepository,
    secretStorage: operationalSecretStorage,
    articulosRepository: tiendaOnlineArticulosRepository,
    catalogoRepository: tiendaOnlineCatalogoRepository,
    tiposPagoRepository: tiendaOnlineTiposPagoRepository,
    ventasRepository: tiendaOnlineVentasRepository,
    fiscalRepository: tiendaOnlineFiscalRepository,
    fiscalService: tiendaOnlineFiscalService,
  });

  const tiendaOnlineSchedulerService = new TiendaOnlineSchedulerService(
    tiendaOnlineEjecucionService,
    applicationLogger,
  );

  const emailSender: EmailSender = new NodemailerEmailSender();

  const clienteFacturaEmailService: ClienteFacturaEmailService = new ClienteFacturaEmailService(
    configurationService,
    operationalSecretStorage,
    clienteFacturaDocumentosService,
    clienteFacturaPdfService,
    emailSender,
    applicationLogger,
  );

  const ventasTicketEmailService: VentasTicketEmailService = new VentasTicketEmailService(
    configurationService,
    operationalSecretStorage,
    ventasTicketsService,
    emailSender,
    applicationLogger,
  );

  /*
   * Importación legacy.
   */
  const legacyImportDialog: ElectronLegacyImportDialog = new ElectronLegacyImportDialog(
    getMainWindow,
  );

  const legacyImportPackageInspector: YauzlLegacyImportPackageInspector =
    new YauzlLegacyImportPackageInspector();

  const legacyImportPackageConfigurationReader: YauzlLegacyImportPackageConfigurationReader =
    new YauzlLegacyImportPackageConfigurationReader();

  const legacyImportSelectionStore: InMemoryLegacyImportSelectionStore =
    new InMemoryLegacyImportSelectionStore();

  const mariaDbInsertParser: MariaDbInsertParser = new MariaDbInsertParser();

  const legacyImportDumpAnalyzer: YauzlLegacyImportDumpAnalyzer = new YauzlLegacyImportDumpAnalyzer(
    mariaDbInsertParser,
  );

  const legacyImportReviewDecisionValidator: DefaultLegacyImportReviewDecisionValidator =
    new DefaultLegacyImportReviewDecisionValidator();

  const legacyImportRunner: NodeLegacyImportRunner = new NodeLegacyImportRunner(
    join(__dirname, 'legacy-import-worker.js'),
    applicationPaths.stagingDatabaseFile,
    applicationPaths.stagingFilesDirectory,
    applicationVersion,
  );

  const legacyImportService: LegacyImportService = new LegacyImportService(
    legacyImportDialog,
    legacyImportPackageInspector,
    legacyImportPackageConfigurationReader,
    legacyImportDumpAnalyzer,
    legacyImportReviewDecisionValidator,
    legacyImportRunner,
    legacyImportSelectionStore,
    stagingAppDataRepository,
    stagingLogoStorage,
    stagingSecretStorage,
    installationFinalizer,
    applicationLogger,
  );

  /*
   * Selección común de paquetes `.otpv`.
   *
   * Comparte el store legacy existente para que
   * un v2 quede listo para continuar por el flujo
   * de importación ya implementado.
   */
  const otpvPackageInspector: YauzlOtpvPackageInspector = new YauzlOtpvPackageInspector();

  const otpvV3RestoreSelectionStore: InMemoryOtpvV3RestoreSelectionStore =
    new InMemoryOtpvV3RestoreSelectionStore();

  const otpvV3PreparedRestoreStore: InMemoryOtpvV3PreparedRestoreStore =
    new InMemoryOtpvV3PreparedRestoreStore();

  const otpvPackageSelectionService: OtpvPackageSelectionService = new OtpvPackageSelectionService(
    otpvPackageInspector,
    legacyImportPackageInspector,
    legacyImportSelectionStore,
    otpvV3RestoreSelectionStore,
  );

  const otpvPackageDialog: ElectronOtpvPackageDialog = new ElectronOtpvPackageDialog(getMainWindow);

  const otpvV3RestoreWorkspace: FileOtpvV3RestoreWorkspace = new FileOtpvV3RestoreWorkspace(
    join(applicationPaths.stagingDirectory, 'restore-work'),
  );

  const otpvV3EncryptedPayloadExtractor: YauzlOtpvV3EncryptedPayloadExtractor =
    new YauzlOtpvV3EncryptedPayloadExtractor(applicationLogger);

  const otpvV3PayloadInspector: YauzlOtpvV3PayloadInspector = new YauzlOtpvV3PayloadInspector();

  const otpvV3FilesExtractor: YauzlOtpvV3FilesExtractor = new YauzlOtpvV3FilesExtractor(
    applicationLogger,
  );

  const otpvV3RestoreStagingPreparer: FileOtpvV3RestoreStagingPreparer =
    new FileOtpvV3RestoreStagingPreparer(applicationPaths, stagingSecretStorage, applicationLogger);

  const backupRestoreSelectionService: BackupRestoreSelectionService =
    new BackupRestoreSelectionService(
      otpvPackageDialog,
      otpvPackageSelectionService,
      otpvV3RestoreWorkspace,
      otpvV3RestoreStagingPreparer,
      otpvV3PreparedRestoreStore,
      applicationLogger,
    );

  const backupRemoteRestoreSelectionService: BackupRemoteRestoreSelectionService =
    new BackupRemoteRestoreSelectionService(
      backupRemoteRestoreDirectory,
      backupRemoteRestoreDownloadService,
      backupRestoreSelectionService,
      applicationLogger,
    );

  const backupRemoteRestoreSessionService: BackupRemoteRestoreSessionService =
    new BackupRemoteRestoreSessionService(
      backupRemoteRestoreService,
      backupRemoteRestoreSelectionService,
      applicationLogger,
    );

  const otpvV3RestoreUnlockService: OtpvV3RestoreUnlockService = new OtpvV3RestoreUnlockService(
    otpvV3RestoreSelectionStore,
    otpvPackageInspector,
    otpvV3EncryptedPayloadExtractor,
    backupCrypto,
    otpvV3PayloadInspector,
    otpvV3RequiredContentExtractor,
    otpvV3RequiredContentValidator,
    otpvV3FilesExtractor,
    otpvV3RestoreStagingPreparer,
    otpvV3PreparedRestoreStore,
    otpvV3RestoreWorkspace,
    applicationLogger,
  );

  const otpvV3RestoreFinalizeService: OtpvV3RestoreFinalizeService =
    new OtpvV3RestoreFinalizeService(
      otpvV3RestoreSelectionStore,
      otpvV3PreparedRestoreStore,
      appDataRepository,
      printingSettingsRepository,
      backupRemoteCredentialStorage,
      installationFinalizer,
      applicationLogger,
    );

  /*
   * Creación de una nueva instalación.
   */
  const installationDatabase: InstallationDatabase = new TypeOrmInstallationDatabase(
    applicationPaths.stagingDatabaseFile,
    applicationVersion,
    passwordHasher,
    dataSourceFactory,
    databaseSchemaService,
    newInstallationDataService,
  );

  const installationService: InstallationService = new InstallationService(
    configurationService,
    installationStaging,
    installationDatabase,
    installationFinalizer,
    applicationLogger,
  );

  /*
   * Sistema.
   */
  const runtimeInfoProvider: ElectronRuntimeInfoProvider = new ElectronRuntimeInfoProvider();
  const systemService: SystemService = new SystemService(runtimeInfoProvider);

  /*
   * Impresión y configuración local del terminal.
   */
  const printerProvider: PrinterProvider = new ElectronPrinterProvider(getMainWindow);

  const htmlDocumentRenderer: HtmlDocumentRenderer = new ElectronHtmlDocumentRenderer();

  const printingService: PrintingService = new PrintingService(
    printingSettingsRepository,
    printerProvider,
    htmlDocumentRenderer,
  );

  /*
   * Canales IPC.
   */
  registerLoggingIpc(getMainWindow, applicationLogger);
  registerApplicationIpc(applicationStateService);
  registerBackupIpc(
    getMainWindow,
    backupService,
    backupAutomaticQueryService,
    backupRemoteService,
    backupRemoteRestoreSessionService,
    backupRemoteRestoreSelectionService,
    backupRemoteCreateService,
    backupRemoteDownloadService,
    backupRestoreSelectionService,
    otpvV3RestoreUnlockService,
    otpvV3RestoreFinalizeService,
    backupAutomaticSchedulerService,
    tiendaOnlineSchedulerService,
  );
  registerAlmacenIpc(
    getMainWindow,
    inventarioService,
    caducidadesService,
    imprentaService,
    inventarioCsvService,
    inventarioPrintService,
    caducidadReportService,
    imprentaPrintService,
  );
  registerInventarioPrintIpc(inventarioPrintWindow);
  registerCaducidadReportIpc(caducidadReportWindow);
  registerImprentaPrintIpc(imprentaPrintWindow);
  registerComprasIpc(getMainWindow, pedidosService, pedidoArchivosService);
  registerArticulosIpc(getMainWindow, articulosService);
  registerFilesIpc(getMainWindow, imageStagingService);
  registerMarcasIpc(getMainWindow, marcasService);
  registerProveedoresIpc(getMainWindow, proveedoresService);
  registerEmpleadosIpc(getMainWindow, empleadosService);
  registerTiposPagoIpc(getMainWindow, tiposPagoService);
  registerClientesIpc(
    getMainWindow,
    clientesService,
    clienteFacturasService,
    clienteFacturaPreviewWindow,
    clienteFacturaPdfService,
    clienteFacturaPrintService,
    clienteFacturaEmailService,
  );

  registerClienteFacturaPreviewIpc(
    clienteFacturaPreviewWindow,
    clienteFacturaDocumentosService,
    clienteFacturasService,
    clienteFacturaPdfService,
    applicationLogger,
  );
  registerCategoriasIpc(getMainWindow, categoriasService);
  registerCajaIpc(getMainWindow, cajaService, cajaInformePrintService);
  registerCajaInformePrintIpc(cajaInformePrintWindow);
  registerReservasIpc(getMainWindow, reservasService);

  registerVentasIpc(
    getMainWindow,
    ventasContextService,
    ventasArticulosService,
    ventasDevolucionesService,
    ventasHistoricoService,
    ventasPostventaService,
    ventasPersistenciaService,
    ventasTicketsService,
    ventasTicketEmailService,
    ventasTicketBaiService,
  );

  registerLegacyImportIpc(
    legacyImportService,
    backupAutomaticSchedulerService,
    tiendaOnlineSchedulerService,
  );

  registerSystemIpc(getMainWindow, systemService);
  registerPrintingIpc(getMainWindow, printingService);

  registerConfigurationIpc(
    getMainWindow,
    configurationService,
    installationService,
    backupAutomaticSchedulerService,
    tiendaOnlineSchedulerService,
  );

  return {
    applicationDatabase: operationalDatabase,
    tiendaOnlineDatabase,
    applicationLogger,
    backupAutomaticSchedulerService,
    tiendaOnlineSchedulerService,
  };
}

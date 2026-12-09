import { VersionInfo } from '@start9labs/start-sdk'

export const v2_1_7_2 = VersionInfo.of({
  version: '2.1.7:2',
  releaseNotes: {
    en_US:
      'Pair a device, add a file to a shared folder and check sync status from StartOS. Includes the direct update from Legacy 1.27.6:0. Back up File Browser and Syncthing before upgrading Legacy.',
    es_ES:
      'Consulta los datos de vinculación, envía un archivo o revisa la sincronización desde StartOS. Antes de actualizar Legacy, respalda File Browser y Syncthing.',
    de_DE:
      'Kopplungsdaten anzeigen, Dateien senden und den Sync-Status in StartOS prüfen. Vor dem Legacy-Update File Browser und Syncthing sichern.',
    pl_PL:
      'Paruj urządzenia, wysyłaj pliki i sprawdzaj stan synchronizacji w StartOS. Przed aktualizacją Legacy wykonaj kopie File Browser i Syncthing.',
    fr_FR:
      'Associez un appareil, envoyez un fichier et consultez la synchronisation depuis StartOS. Sauvegardez File Browser et Syncthing avant la mise à jour de Legacy.',
  },
  migrations: {},
})

import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'
import { sdk } from '../sdk'
import { mounts } from '../utils'

export const v2_1_7_1 = VersionInfo.of({
  version: '2.1.7:1',
  releaseNotes: {
    en_US:
      'Upgrade directly from Syncthing Legacy 1.27.6:0. Back up File Browser and Syncthing first. Your device ID, pairings, web login and synced folders carry over.',
    es_ES:
      'Actualización directa desde Syncthing Legacy 1.27.6:0. Haz una copia de File Browser y Syncthing antes. Se conservan la identidad, los dispositivos, el acceso web y las carpetas.',
    de_DE:
      'Direktes Update von Syncthing Legacy 1.27.6:0. Zuerst File Browser und Syncthing sichern. Geräte-ID, Kopplungen, Web-Zugang und Ordner bleiben erhalten.',
    pl_PL:
      'Bezpośrednia aktualizacja z Syncthing Legacy 1.27.6:0. Najpierw zrób kopię File Browser i Syncthing. Identyfikator, powiązania, dane logowania i foldery zostaną zachowane.',
    fr_FR:
      'Mise à jour directe depuis Syncthing Legacy 1.27.6:0. Sauvegardez File Browser et Syncthing au préalable. L’identité, les appareils associés, les identifiants web et les dossiers sont conservés.',
  },
  migrations: {
    // The previous wrapper cannot read the login record for imported users.
    down: IMPOSSIBLE,
    other: {
      '=1.27.6:0': {
        up: async ({ effects }) => {
          const source = mounts
            .mountDependency({
              dependencyId: 'filebrowser',
              volumeId: 'main',
              subpath: 'data',
              mountpoint: '/legacy',
              readonly: true,
            })
            .mountAssets({ subpath: null, mountpoint: '/scripts' })
          await sdk.SubContainer.withTemp(
            effects,
            { imageId: 'migration' },
            source,
            'legacy-import',
            async (sub) => {
              await sub.execFail(['python3', '-I', '/scripts/import-legacy.py'])
            },
          )
        },
      },
    },
  },
})

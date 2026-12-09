import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '2.2.0:0',
  releaseNotes: {
    en_US:
      'Fixes a security issue in folder isolation between trusted devices.',
    es_ES:
      'Corrige un fallo de seguridad en el aislamiento de carpetas entre dispositivos de confianza.',
    de_DE:
      'Behebt eine Sicherheitslücke bei der Ordnertrennung zwischen vertrauenswürdigen Geräten.',
    pl_PL: 'Naprawia lukę w izolacji folderów między zaufanymi urządzeniami.',
    fr_FR:
      'Corrige un problème de sécurité dans la séparation des dossiers entre appareils de confiance.',
  },
  migrations: {
    down: IMPOSSIBLE,
  },
})

import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const v2_1_7_0 = VersionInfo.of({
  version: '2.1.7:0',
  releaseNotes: {
    en_US: 'Initial release for StartOS',
    es_ES: 'Lanzamiento inicial para StartOS',
    de_DE: 'Erstveröffentlichung für StartOS',
    pl_PL: 'Pierwsze wydanie dla StartOS',
    fr_FR: 'Version initiale pour StartOS',
  },
  migrations: {
    up: IMPOSSIBLE,
    down: IMPOSSIBLE,
  },
})

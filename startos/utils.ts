import { FileHelper, z } from '@start9labs/start-sdk'
import { sdk } from './sdk'

export const uiPort = 8384
export const peerPort = 22000
export const discoveryPort = 21027
export const mounts = sdk.Mounts.of()
  .mountVolume({
    volumeId: 'folders',
    subpath: null,
    mountpoint: '/var/syncthing',
    readonly: false,
  })
  .mountVolume({
    volumeId: 'config',
    subpath: null,
    mountpoint: '/config',
    readonly: false,
  })

export const initialLogin = FileHelper.json(
  { base: sdk.volumes.config, subpath: 'initial-login.json' },
  z.union([
    z.object({ password: z.string().min(32) }),
    z.object({ legacy: z.literal(true) }),
  ]),
)

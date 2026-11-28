import { setupManifest } from '@start9labs/start-sdk'
import { long, short } from './i18n'

export const manifest = setupManifest({
  id: 'syncthing',
  title: 'Syncthing',
  license: 'MPL-2.0',
  packageRepo: 'https://github.com/bobodread876/syncthing-startos',
  upstreamRepo: 'https://github.com/syncthing/syncthing',
  marketingUrl: 'https://syncthing.net',
  donationUrl: 'https://syncthing.net/donations/',
  description: { short, long },
  volumes: ['config', 'folders', 'uploads'],
  images: {
    migration: {
      source: {
        dockerTag:
          'python:3.13-alpine@sha256:9ef1a599f863231c3d91e941389bfdc4a2d6070557243d54df1a4e57015b960e',
      },
      arch: ['x86_64', 'aarch64'],
    },
    syncthing: {
      source: {
        dockerTag:
          'syncthing/syncthing:2.1.7@sha256:2b71da7c0d0a91a6ae5285ad079226fecc0a365d08b27720e1f7037b018f7546',
      },
      arch: ['x86_64', 'aarch64'],
    },
  },
})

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
          'syncthing/syncthing:2.2.0@sha256:49a99e4b6c1304ecd7b726a0fc04c6481a51aa47b5b1cecfb7b595f2ef4f9078',
      },
      arch: ['x86_64', 'aarch64'],
    },
  },
})

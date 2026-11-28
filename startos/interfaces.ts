import { sdk } from './sdk'
import { i18n } from './i18n'
import { uiPort, peerPort, discoveryPort } from './utils'

export const setInterfaces = sdk.setupInterfaces(async ({ effects }) => {
  const ui = await sdk.MultiHost.of(effects, 'web').bindPort(uiPort, {
    protocol: 'http',
  })
  const peer = await sdk.MultiHost.of(effects, 'peer').bindPort(peerPort, {
    protocol: null,
    addSsl: null,
    secure: { ssl: false },
    preferredExternalPort: peerPort,
  })
  const discovery = await sdk.MultiHost.of(effects, 'discovery').bindPort(
    discoveryPort,
    {
      protocol: null,
      addSsl: null,
      secure: null,
      preferredExternalPort: discoveryPort,
    },
  )
  const common = {
    masked: false,
    username: null,
    path: '',
    query: {},
    schemeOverride: null,
  }
  return [
    await ui.export([
      sdk.createInterface(effects, {
        ...common,
        id: 'web',
        name: 'Syncthing',
        description: i18n('Manage devices and folders.'),
        type: 'ui',
      }),
    ]),
    await peer.export([
      sdk.createInterface(effects, {
        ...common,
        id: 'peer',
        name: i18n('Device Sync'),
        description: i18n('Encrypted device connections using TCP or QUIC.'),
        type: 'p2p',
      }),
    ]),
    await discovery.export([
      sdk.createInterface(effects, {
        ...common,
        id: 'discovery',
        name: i18n('Local Discovery'),
        description: i18n('Device announcements on the local network.'),
        type: 'p2p',
      }),
    ]),
  ]
})

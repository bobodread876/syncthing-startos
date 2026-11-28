import { i18n } from './i18n'
import { sdk } from './sdk'
import { mounts, uiPort } from './utils'

export const main = sdk.setupMain(async ({ effects }) => {
  const app = sdk.SubContainer.of(
    effects,
    { imageId: 'syncthing' },
    mounts,
    'syncthing',
  )
  // A missing config or key must not silently create an unprotected UI or a new device identity.
  for (const file of ['config.xml', 'cert.pem', 'key.pem']) {
    await app.execFail(['test', '-s', '/config/' + file])
  }
  return sdk.Daemons.of(effects).addDaemon('syncthing', {
    subcontainer: app,
    exec: {
      command: sdk.useEntrypoint(['serve', '--no-browser', '--no-upgrade']),
      env: { STHOMEDIR: '/config', STGUIADDRESS: 'http://0.0.0.0:' + uiPort },
      runAsInit: true,
    },
    ready: {
      display: i18n('Web Interface'),
      fn: () =>
        sdk.healthCheck.runHealthScript(
          [
            'curl',
            '--fail',
            '--silent',
            '--max-time',
            '5',
            'http://127.0.0.1:' + uiPort + '/rest/noauth/health',
          ],
          app,
          {
            message: () => i18n('The web interface is ready'),
            errorMessage: i18n('The web interface is not ready'),
          },
        ),
    },
    requires: [],
  })
})

import { utils } from '@start9labs/start-sdk'
import { sdk } from '../sdk'
import { initialLogin, mounts } from '../utils'

export const initialize = sdk.setupOnInit(async (effects, kind) => {
  if (kind !== 'install') return
  const saved = await initialLogin.read().once()
  if (saved && 'legacy' in saved) return
  const password =
    saved?.password ??
    utils.getDefaultString({ charset: 'a-z,A-Z,0-9', len: 32 })
  if (!saved) await initialLogin.write(effects, { password })

  await sdk.SubContainer.withTemp(
    effects,
    { imageId: 'syncthing' },
    mounts,
    'initialize',
    async (sub) => {
      await sub.execFail(['chown', '1000:1000', '/config', '/var/syncthing'])
      await sub.execFail(
        [
          '/bin/entrypoint.sh',
          '/bin/syncthing',
          'generate',
          '--home=/config',
          '--no-port-probing',
          '--gui-user=admin',
          '--gui-password=-',
        ],
        { input: password + '\n' },
      )
    },
  )
})

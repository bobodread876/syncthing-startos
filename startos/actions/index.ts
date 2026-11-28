import { pairing, send, status } from './sync'
import { sdk } from '../sdk'
import { i18n } from '../i18n'
import { initialLogin } from '../utils'

const login = sdk.Action.withoutInput(
  'initial-login',
  async () => ({
    name: i18n('Initial Login'),
    description: i18n('Show the original web login for this installation.'),
    warning: null,
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  }),
  async () => {
    const saved = await initialLogin.read().once()
    if (!saved) throw new Error('Initial login unavailable.')
    if ('legacy' in saved) {
      return {
        version: '1',
        title: i18n('Initial Login'),
        message: i18n(
          'Sign in with your Syncthing Legacy username and password.',
        ),
        result: null,
      }
    }
    return {
      version: '1',
      title: i18n('Initial Login'),
      message: null,
      result: {
        type: 'group',
        value: [
          {
            type: 'single',
            name: i18n('Username'),
            description: null,
            value: 'admin',
            masked: false,
            copyable: true,
            qr: false,
            launchable: false,
          },
          {
            type: 'single',
            name: i18n('Password'),
            description: null,
            value: saved.password,
            masked: true,
            copyable: true,
            qr: false,
            launchable: false,
          },
        ],
      },
    }
  },
)
export const actions = sdk.Actions.of()
  .addAction(login)
  .addAction(pairing)
  .addAction(send)
  .addAction(status)

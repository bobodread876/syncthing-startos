import { types as T, utils } from '@start9labs/start-sdk'
import { sdk } from '../sdk'
import { i18n } from '../i18n'
import { peerPort } from '../utils'

type Operation = 'pair' | 'folders' | 'send' | 'status'

async function run<R>(
  effects: T.Effects,
  command: Operation,
  args: Record<string, string> = {},
): Promise<R> {
  const base = sdk.Mounts.of()
    .mountAssets({
      subpath: 'sync-actions.py',
      type: 'file',
      mountpoint: '/action.py',
    })
    .mountVolume({
      volumeId: 'config',
      subpath: 'config.xml',
      type: 'file',
      mountpoint: '/settings.xml',
      readonly: true,
    })
  const mounts =
    command === 'send' || command === 'folders'
      ? base
          .mountVolume({
            volumeId: 'uploads',
            subpath: null,
            mountpoint: '/uploads',
            readonly: false,
          })
          .mountVolume({
            volumeId: 'folders',
            subpath: null,
            mountpoint: '/var/syncthing',
            readonly: command !== 'send',
          })
      : base
  return sdk.SubContainer.withTemp(
    effects,
    { imageId: 'migration' },
    mounts,
    'sync-action',
    async (sub) => {
      const r = await sub.execFail(['python3', '-I', '/action.py', command], {
        input: JSON.stringify(args),
      })
      const result = JSON.parse(r.stdout.toString()) as
        | { value: R }
        | { error: string }
      if ('error' in result) throw new Error(result.error)
      return result.value
    },
  )
}

const meta = (name: string, description: string) => ({
  name,
  description,
  allowedStatuses: 'only-running' as const,
  group: null,
  visibility: 'enabled' as const,
  warning: null,
})

function field(name: string, value: string, copyable = false, qr = false) {
  return {
    type: 'single' as const,
    name,
    description: null,
    value,
    masked: false,
    copyable,
    qr,
    launchable: false,
  }
}

export const pairing = sdk.Action.withoutInput(
  'pairing-details',
  async () =>
    meta(
      i18n('Show pairing details'),
      i18n('Scan the device ID or copy the LAN sync address.'),
    ),
  async ({ effects }) => {
    const id = await run<string>(effects, 'pair')
    const host = await sdk.host.getOwn(effects, 'peer').once()
    const info = host?.bindings[peerPort]?.interfaces.peer?.addressInfo.nonLocal
    const addresses =
      info?.matchesAny([
        { kind: 'ipv4', visibility: 'private' },
        { kind: 'mdns', visibility: 'private' },
        { kind: 'ipv6', visibility: 'private' },
      ]).hostnames ?? []
    const rows = [field(i18n('Device ID'), id, true, true)]
    for (const a of addresses)
      if (a.port)
        rows.push(
          field(
            i18n('LAN sync address'),
            `tcp://${a.hostname.includes(':') ? '[' + a.hostname + ']' : a.hostname}:${a.port}`,
            true,
          ),
        )
    return {
      version: '1',
      title: i18n('Show pairing details'),
      message: i18n(
        'Add this ID on the other device, then confirm its ID in Syncthing. Use a LAN address if discovery fails.',
      ),
      result: { type: 'group', value: rows },
    }
  },
)

export const send = sdk.Action.withInput(
  'send-file',
  async () =>
    meta(
      i18n('Send a file'),
      i18n(
        'Add a file to a shared folder. Offline devices receive it when they reconnect.',
      ),
    ),
  async ({ effects }) => {
    const folders = await run<Record<string, string>>(effects, 'folders')
    const ids = Object.keys(folders)
    if (!ids.length)
      throw new Error(
        i18n(
          'First share a writable folder under /var/syncthing with another device.',
        ),
      )
    return sdk.InputSpec.of({
      folder: sdk.Value.select({
        name: i18n('Folder and recipients'),
        default: ids.length === 1 ? ids[0] : null,
        values: folders,
      }),
      file: sdk.Value.file({
        name: i18n('File'),
        uploadId: await sdk.prepareUpload(effects, {
          volume: 'uploads',
          path:
            'upload-' +
            utils.getDefaultString({ charset: 'a-z,A-Z,0-9', len: 32 }),
          uid: 1000,
          gid: 1000,
          mode: 0o600,
        }),
        extensions: [],
        required: true,
      }),
    })
  },
  async () => ({}),
  async ({ effects, input }) => {
    const label = await run<string>(effects, 'send', {
      folder: input.folder,
      name: input.file.name,
      path: input.file.path,
    })
    return {
      version: '1',
      title: i18n('File added'),
      message: i18n(
        'Syncthing will sync eligible files to the devices sharing this folder.',
      ),
      result: {
        type: 'group',
        value: [
          field(i18n('Added to'), label),
          field(i18n('File'), input.file.name),
        ],
      },
    }
  },
)

type Status = {
  folders: [string, string, string][]
  devices: [string, string][]
}

export const status = sdk.Action.withoutInput(
  'sync-status',
  async () =>
    meta(
      i18n('Check sync status'),
      i18n('See folder progress, errors and device connections.'),
    ),
  async ({ effects }) => {
    const s = await run<Status>(effects, 'status')
    const labels: Record<string, string> = {
      current: i18n('Up to date on this server'),
      paused: i18n('Paused'),
      pending: i18n('Changes pending'),
      online: i18n('Online'),
      offline: i18n('Offline'),
      error: i18n('Needs attention'),
      syncing: i18n('Syncing'),
      scanning: i18n('Scanning'),
    }
    const rows = [
      ...s.folders.map(([name, state, detail]) =>
        field(
          i18n('Folder') + ' · ' + name,
          (labels[state] ?? state) + (detail ? ' — ' + detail : ''),
        ),
      ),
      ...s.devices.map(([name, state]) =>
        field(i18n('Device') + ' · ' + name, labels[state] ?? state),
      ),
    ]
    return {
      version: '1',
      title: i18n('Check sync status'),
      message: rows.length ? null : i18n('No folders or paired devices yet.'),
      result: rows.length ? { type: 'group', value: rows } : null,
    }
  },
)

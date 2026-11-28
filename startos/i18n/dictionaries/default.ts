export const DEFAULT_LANG = 'en_US'
const dict = {
  'Web Interface': 0,
  'The web interface is ready': 1,
  'The web interface is not ready': 2,
  'Manage devices and folders.': 3,
  'Device Sync': 4,
  'Encrypted device connections using TCP or QUIC.': 5,
  'Local Discovery': 6,
  'Device announcements on the local network.': 7,
  'Initial Login': 8,
  'Show the original web login for this installation.': 9,
  Username: 10,
  Password: 11,
  'Sign in with your Syncthing Legacy username and password.': 12,
} as const
export type I18nKey = keyof typeof dict
export type LangDict = Record<(typeof dict)[I18nKey], string>
export default dict

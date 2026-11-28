<p align="center">
  <img src="icon.svg" alt="Syncthing logo" width="21%">
</p>

# Syncthing on StartOS

> This reference covers the StartOS-specific behavior. For other features, see the upstream guides in [Documentation](instructions.md#documentation).

[Syncthing](https://github.com/syncthing/syncthing) synchronizes selected folders between devices. A StartOS server can act as an always-available peer when two other devices are online at different times.

## Table of Contents

Use these sections to trace a connection, locate persistent state, or plan recovery.

- [Image and Container Runtime](#image-and-container-runtime)
- [Volume and Data Layout](#volume-and-data-layout)
- [File Models](#file-models)
- [Dependencies](#dependencies)
- [Network Access and Interfaces](#network-access-and-interfaces)
- [Installation and First-Run Flow](#installation-and-first-run-flow)
- [Actions](#actions)
- [Tasks](#tasks)
- [Health Checks](#health-checks)
- [Backups and Restore](#backups-and-restore)
- [Limitations and Differences](#limitations-and-differences)
- [Quick Reference for AI Consumers](#quick-reference-for-ai-consumers)

## Image and Container Runtime

The `syncthing` subcontainer runs the upstream `syncthing/syncthing` image on x86_64 and aarch64. Its entrypoint drops privileges to UID and GID 1000. The package disables the in-app binary updater so the StartOS package controls upgrades.

## Volume and Data Layout

Synced files live in a different volume from the device identity and index. A backup needs both to restore an existing peer.

| Volume | Mount | Contents |
| --- | --- | --- |
| `folders` | `/var/syncthing` | Home directory for shared folders, their marker files, and versions kept inside them |
| `uploads` | Action helper only | Pending uploads, excluded from backups |
| `config` | `/config` | Syncthing configuration and index, device certificate and private key, API credentials, and initial web login |

## File Models

On installation, the package generates a random password in `config/initial-login.json`. It passes that password through standard input to Syncthing’s configuration generator, which writes the GUI credential and creates a device identity. After setup, Syncthing owns `config.xml`, including the current GUI login, paired devices, and folder settings. The package retains the original login for retrieval. It supplies the configuration directory and web listener address through the process environment.

## Dependencies

The one-time Legacy migration reads File Browser (Legacy) volume `main/data` through a read-only mount in a separate Python container. The running service has no File Browser mount or dependency. A second Syncthing device is needed to exchange files. A direct connection can work without internet access.

## Network Access and Interfaces

The web interface administers the server. Device synchronization and discovery use separate ports.

| Interface | Internal port | Purpose |
| --- | --- | --- |
| `web` | 8384 HTTP | Authenticated GUI and REST API behind the StartOS web proxy |
| `peer` | 22000 TCP and UDP | Device-authenticated synchronization over TCP or QUIC |
| `discovery` | 21027 UDP | Local discovery announcements, subject to broadcast and multicast support on the network |

Use the external port assigned to **Device Sync** for a manual peer address. A web proxy address cannot carry the device protocol.

## Installation and First-Run Flow

Before exporting the interfaces, the package initializes private configuration with a unique device identity and an administrator login. On subsequent starts it checks for the configuration and both identity files. A missing file stops startup so an incomplete restore cannot silently introduce a new identity.

## Actions

**Initial Login** displays the original username and masked, copyable password. It reads the saved installation credential and can be repeated while the service is running or stopped. Changing the current password in the GUI leaves the original value in this action. After a Legacy upgrade the action directs the user to their existing Legacy login.

**Show pairing details** displays the public device ID as a QR code and lists the enabled LAN sync endpoints and their assigned ports.

**Send a file** lists eligible folders and their paired devices. A temporary helper stages the upload privately, checks the current folder and recipients, and adds it under the original filename. Existing files are preserved. The Syncthing daemon has no access to pending uploads. Abandoned uploads older than a day are removed the next time the form opens.

**Check sync status** lists each folder’s local state and each paired device’s connection state. An offline device can reconnect later. Folder errors appear with Syncthing’s message.

## Tasks

None. Pairing devices and accepting shared folders happen in Syncthing.

## Health Checks

The readiness check requests the upstream health endpoint on loopback. A failure means the GUI listener is unavailable. Check service logs for missing configuration or identity files and for index or storage errors. A healthy GUI can coexist with a disconnected peer. Check that peer’s address, device ID, and folder sharing in Syncthing.

## Backups and Restore

StartOS stops the service and copies both persistent volumes in full. This preserves folder contents, configuration, device identity, peer relationships, and index state together. A replacement can resume under the same device ID. The old instance must be offline before peers reconnect. When recovering historical files, isolate the restored server first so newer changes on another peer cannot immediately overwrite the recovered state.

## Limitations and Differences

Three choices affect installation and recovery.

1. The Legacy upgrade copies the device configuration and index from `syncthing/.config/syncthing` and copies the configured shares from File Browser into `folders/legacy/`. It stages files before activating the copy. See the [upgrade instructions](instructions.md#if-you-have-syncthing-legacy) for the supported Legacy version and preparation steps.
2. Native backups cover paths inside the declared volumes. Give each share its own directory under `/var/syncthing/`. Sharing `/config` would disclose private credentials to paired devices.
3. Local discovery depends on multicast or broadcast reaching the service. Manual LAN addresses provide a direct connection when discovery is unavailable.

## Quick Reference for AI Consumers

These identifiers match the package’s persistent state and operating controls.

```yaml
package_id: syncthing
image: syncthing/syncthing
architectures: [x86_64, aarch64]
subcontainers: [syncthing]
volumes:
  uploads: /uploads  # temporary action helper only
  config: /config
  folders: /var/syncthing
file_models: [config/initial-login.json]
startos_managed_env_vars: [STHOMEDIR, STGUIADDRESS]
dependencies: []
interfaces:
  web: { type: ui, port: 8384 }
  peer: { type: p2p, port: 22000 }
  discovery: { type: p2p, port: 21027 }
actions: [initial-login, pairing-details, send-file, sync-status]
tasks: []
health_checks: [syncthing]
```

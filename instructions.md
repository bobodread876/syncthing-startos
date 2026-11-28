# Syncthing

**Deleting a file in a send-and-receive folder can delete it on every paired device.** Make a separate StartOS backup before sharing important files. Start with an empty folder and a disposable file so you can see how changes travel.

## Documentation

- [Getting started](https://docs.syncthing.net/intro/getting-started.html) covers device IDs and sharing folders.
- [Folder types](https://docs.syncthing.net/users/foldertypes.html) explains send-and-receive, send-only, and receive-only folders.
- [File versioning](https://docs.syncthing.net/users/versioning.html) explains how to keep older copies of files replaced or deleted by a remote device.
- [Syncthing FAQ](https://docs.syncthing.net/users/faq.html) covers backups, conflicts, and local connections.

## Pair your first device

1. Run **Initial Login** under **Actions & Config**. Open the **Syncthing** web interface and sign in with the displayed username and password. If you change the password in Syncthing, use the new one.
2. Open **Actions → Show ID** in Syncthing. Add this ID on your other device, then add that device’s ID on the server. Confirm the IDs before accepting the pairing.
3. Create a test folder on the server. Give it a folder path such as `/var/syncthing/Documents` and share it with the paired device. On that device, accept the folder and choose a local path. Only put files you want to share in these folders. Keep the server’s shared folders under `/var/syncthing/`, in their own subdirectories.
4. Add a test file on each side. When both devices show **Up to Date**, open each file on the opposite device.

## Sync on a network without internet

Both devices must be able to reach each other. If discovery does not find the server, use its **Device Sync** interface to find the LAN address and port. In the other device’s settings for this server, open **Advanced → Addresses** and enter `tcp://SERVER-IP:PORT` with those values. The web interface address is for administration.

## Keeping a recovery copy

Include Syncthing in a StartOS backup on a separate target. This captures the folders under `/var/syncthing/`, file versions stored there, device identity, pairings, and settings. Paths outside the two package volumes are outside this backup.

For recovery after a deletion, pause the folder on the other devices and keep the restored server disconnected from them. Copy the recovered files somewhere outside the sync folder before reconnecting. A peer can still carry the deletion. When replacing a server, keep the old instance offline so only one device uses the restored identity.

## If you have Syncthing Legacy

This package supports fresh installs and restores of its own backups. There is no tested in-place conversion from Legacy. Keep your Legacy installation and an independent backup of its files until you have verified the new copy.

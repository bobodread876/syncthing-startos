# Syncthing

**Deleting a file in a send-and-receive folder can delete it on every paired device.** Make a separate StartOS backup before sharing important files. Start with an empty folder and a disposable file so you can see how changes travel.

## Documentation

- [Getting started](https://docs.syncthing.net/intro/getting-started.html) covers device IDs and sharing folders.
- [Folder types](https://docs.syncthing.net/users/foldertypes.html) explains send-and-receive, send-only, and receive-only folders.
- [File versioning](https://docs.syncthing.net/users/versioning.html) explains how to keep older copies of files replaced or deleted by a remote device.
- [Syncthing FAQ](https://docs.syncthing.net/users/faq.html) covers backups, conflicts, and local connections.

## Pair your first device

1. Run **Initial Login** under **Actions & Config**. Open the **Syncthing** web interface and sign in with the displayed username and password. If you change the password in Syncthing, use the new one.
2. Open **Actions & Config → Show pairing details** in StartOS. Scan or copy the device ID on your other device, then confirm that device’s ID in Syncthing on the server. Confirm the IDs before accepting the pairing.
3. Create a test folder on the server. Give it a folder path such as `/var/syncthing/Documents` and share it with the paired device. On that device, accept the folder and choose a local path. Only put files you want to share in these folders. Keep the server’s shared folders under `/var/syncthing/`, in their own subdirectories.
4. Add a test file on each side. When both devices show **Up to Date**, open each file on the opposite device.

## Send a file from your browser

Open **Actions & Config → Send a file**. Select the folder, check the listed recipients, then choose your file and submit. The confirmation means the file was added to the server. Syncthing sends it when a paired device connects and the folder’s ignore rules allow it. If that filename already exists, rename the new file and try again.

The picker shows shared, unpaused folders inside the package’s storage that support sending. It leaves out nested shares where a parent folder could send your file to additional devices. Use **Check sync status** to see folder errors and which devices are online. **Up to date on this server** describes the local folder. A sleeping laptop may still need to catch up.

## Sync on a network without internet

Both devices must be able to reach each other. If discovery does not find the server, use its **Device Sync** interface to find the LAN address and port. In the other device’s settings for this server, open **Advanced → Addresses** and enter `tcp://SERVER-IP:PORT` with those values. The web interface address is for administration.

## Keeping a recovery copy

Include Syncthing in a StartOS backup on a separate target. This captures the folders under `/var/syncthing/`, file versions stored there, device identity, pairings, and settings. Paths outside the two package volumes are outside this backup.

For recovery after a deletion, pause the folder on the other devices and keep the restored server disconnected from them. Copy the recovered files somewhere outside the sync folder before reconnecting. A peer can still carry the deletion. When replacing a server, keep the old instance offline so only one device uses the restored identity.

## If you have Syncthing Legacy

On StartOS 0.4.x you can update **Syncthing Legacy 1.27.6:0** directly to **2.1.7:1**. Leave Legacy installed.

1. Record the server’s device ID and folder list. Back up **both File Browser and Syncthing** to a separate target. Legacy keeps the synced files and private device identity in File Browser. Allow enough free space for a second copy of the folders and index.
2. Let the folders finish syncing, then pause or disconnect the other devices. Stop editing files and stop File Browser. Leave it installed so the update can read its files.
3. Select **Update** for Syncthing in the Atoll Marketplace. When Syncthing is ready, open the web interface with your **existing Legacy username and password**.
4. Compare the device ID, paired devices, folders and a few files before reconnecting. Imported paths follow the old layout under `/var/syncthing/legacy/`. If a device uses a fixed LAN address, check the port on **Interfaces → Device Sync** and update the saved address if needed. You can start File Browser again. Its original copies stay where they were. Future sync writes go to Syncthing’s own folders.

Each share must have its folder marker and live in its own directory in File Browser. A share containing the private device configuration, overlapping shares, synchronized file ownership, external versioning, or version history outside the share needs attention before the update. If the update reports a problem, keep the backup and original data, correct the reported layout and retry.

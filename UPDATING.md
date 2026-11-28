# Updating Syncthing

Use the latest stable release from syncthing/syncthing. Check the matching syncthing/syncthing Docker image for amd64 and arm64. Pin the multi-architecture index digest and tag in the manifest. Review the upstream release notes for identity, index, and configuration changes.

Update the version graph and release notes. Keep the Legacy migration pinned to its tested source version and retain its version graph edge when updating the wrapper. Build both architectures and test on disposable StartOS with a separate peer. Verify two-way changes, a propagated deletion, and a native backup followed by a clean restore of file contents, device ID, pairing, and GUI login. Keep the peer offline until the restored data has been checked.

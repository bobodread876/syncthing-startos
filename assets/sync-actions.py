"""Read Syncthing's local API and add completed StartOS uploads to shared folders."""
import hashlib
import json
import os
from pathlib import Path
import re
import secrets
import shutil
import stat
import sys
import time
from urllib.parse import urlencode
from urllib.request import Request, build_opener, ProxyHandler
from xml.etree import ElementTree

ROOT = Path("/var/syncthing")
UPLOADS = Path("/uploads")
DIRECTORY = os.O_RDONLY | os.O_NOFOLLOW | os.O_DIRECTORY


class ActionError(Exception):
    pass


def api(endpoint, **query):
    key = ElementTree.parse("/settings.xml").findtext("gui/apikey")
    req = Request("http://127.0.0.1:8384/rest/" + endpoint + "?" + urlencode(query),
                  headers={"X-API-Key": key})
    with build_opener(ProxyHandler({})).open(req, timeout=8) as response:
        return json.load(response)


def share_path(folder):
    raw = folder["path"]
    if raw == "~" or raw.startswith("~/"):
        raw = ROOT / raw[2:]
    path = Path(raw)
    if path != ROOT and path.is_relative_to(ROOT) and ".." not in path.parts:
        return path.relative_to(ROOT)
    return None


def directory(rel):
    fd = os.open(ROOT, DIRECTORY)
    try:
        for part in rel.parts:
            child = os.open(part, DIRECTORY, dir_fd=fd)
            os.close(fd)
            fd = child
        return fd
    except BaseException:
        os.close(fd)
        raise


def folder_options(config, own):
    devices = {v["deviceID"]: v.get("name") or v["deviceID"][:7] for v in config["devices"]}
    options = {}
    # A file placed in a nested share could also be sent to the parent share's peers.
    def actual_root(f):
        raw = f["path"]
        if raw == "~" or raw.startswith("~/"):
            return (ROOT / raw[2:]).resolve()
        return Path(raw).resolve()

    roots = {f["id"]: actual_root(f) for f in config["folders"]}
    for f in config["folders"]:
        peers = sorted(v["deviceID"] for v in f["devices"] if v["deviceID"] != own)
        if not peers or f["paused"] or f["type"] not in ("sendreceive", "sendonly") or share_path(f) is None:
            continue
        path = ROOT / share_path(f)
        if path != roots[f["id"]] or any(
            path.is_relative_to(parent) for key, parent in roots.items() if key != f["id"]
        ):
            continue
        # A stale form must not silently change recipients or destination.
        token = hashlib.sha256(json.dumps([f["id"], f["path"], peers]).encode()).hexdigest()
        options[token] = (f, (f["label"] or f["id"]) + " → " + ", ".join(devices.get(p, p[:7]) for p in peers))
    return options


def housekeeping():
    for entry in UPLOADS.iterdir():
        if re.fullmatch(r"upload-[a-zA-Z0-9]{32}", entry.name) and entry.lstat().st_mtime < time.time()-86400:
            entry.unlink(missing_ok=True)


def place(folder, source, name):
    marker = folder.get("markerName") or ".stfolder"
    if (not name or name in {".", "..", marker} or Path(name).name != name or "\\" in name
            or any(ord(c) < 32 for c in name) or name.lower().startswith((".stfolder", ".stignore", ".stversions", ".syncthing.", "~syncthing~"))):
        raise ActionError("Choose a regular filename outside Syncthing’s reserved names.")
    dest = directory(share_path(folder))
    temp = ".syncthing." + secrets.token_hex(16) + ".tmp"
    try:
        if Path(marker).name != marker or stat.S_ISLNK(os.stat(marker, dir_fd=dest, follow_symlinks=False).st_mode):
            raise ActionError("This folder is missing its Syncthing marker.")
        fd = os.open(temp, os.O_WRONLY | os.O_EXCL | os.O_CREAT, 0o600, dir_fd=dest)
        try:
            with os.fdopen(fd,"wb") as out:
                shutil.copyfileobj(source, out, 1024 * 1024)
                out.flush()
                os.fsync(out.fileno())
            try:
                os.link(temp, name, src_dir_fd=dest, dst_dir_fd=dest, follow_symlinks=False)
            except FileExistsError:
                raise ActionError("A file with this name already exists. Rename your file and try again.") from None
            os.fsync(dest)
        finally:
            os.unlink(temp, dir_fd=dest)
    finally:
        os.close(dest)


def run(command, args):
    if command == "pair":
        return api("system/status")["myID"]
    if command == "send":
        if not re.fullmatch("upload-[a-zA-Z0-9]{32}", args["path"]):
            raise ActionError("The upload has expired. Select the file again.")
        src = UPLOADS / args["path"]
        try:
            options = folder_options(api("config"), api("system/status")["myID"])
            if args["folder"] not in options:
                raise ActionError("The folder or its recipients changed. Reopen Send a file.")
            folder, _ = options[args["folder"]]
            status = api("db/status", folder=folder["id"])
            if status.get("error") or status.get("invalid") or status.get("state") == "error":
                raise ActionError("Resolve the folder error in Syncthing before sending.")
            # Write with the same permissions as Syncthing itself.
            source = src.open("rb")
            os.setegid(1000)
            os.seteuid(1000)
            try:
                place(folder, source, args["name"])
            finally:
                source.close()
                os.seteuid(0)
                os.setegid(0)
            return folder["label"] or folder["id"]
        finally:
            src.unlink(missing_ok=True)
    config = api("config")
    own = api("system/status")["myID"]
    if command == "folders":
        housekeeping()
        return {k: v[1] for k,v in folder_options(config, own).items()}
    connections = api("system/connections")["connections"]
    folders = []
    for f in config["folders"]:
        label = f["label"] or f["id"]
        if f["paused"]:
            folders.append([label, "paused", ""])
            continue
        s = api("db/status", folder=f["id"])
        error = s.get("error") or s.get("invalid") or ""
        if not error and s.get("errors"):
            errors = api("folder/errors", folder=f["id"]).get("errors") or []
            error = next((v.get("error") for v in errors if v.get("error")), "Check failed items in Syncthing.")
        state = s["state"]
        if error or state == "error":
            state = "error"
        elif state == "idle":
            state = "pending" if s.get("needTotalItems") else "current"
        folders.append([label, state, error])
    return {"folders": folders, "devices": [[d.get("name") or d["deviceID"][:7],
            "paused" if d["paused"] else "online" if connections.get(d["deviceID"],{}).get("connected") else "offline"]
            for d in config["devices"] if d["deviceID"] != own]}


if __name__ == "__main__":
    try:
        print(json.dumps({"value": run(sys.argv[1], json.load(sys.stdin))}))
    except ActionError as err:
        print(json.dumps({"error": str(err)}))
    except OSError as err:
        print(json.dumps({"error": (err.strerror or "Could not reach Syncthing or access the folder.")}))

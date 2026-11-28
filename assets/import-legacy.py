"""Import the stopped 1.27.6:0 service from its read-only File Browser share."""
import base64
import hashlib
import json
import os
from pathlib import Path
import shutil
import ssl
import stat
import xml.etree.ElementTree as ET

SOURCE = Path("/legacy")
HOME = Path("/mnt/filebrowser/syncthing")
PRIVATE = Path("syncthing/.config/syncthing")
CONFIG = Path("/config")
FOLDERS = Path("/var/syncthing")
WORK = CONFIG / ".legacy-import"
STAGE = FOLDERS / ".legacy-import"
TARGET = FOLDERS / "legacy"
DIRECTORY = os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW


def require(condition, message):
    if not condition:
        raise ValueError(message)


def relative_path(raw):
    if raw == "~" or raw.startswith("~/"):
        path = HOME / raw[2:]
    else:
        path = Path(raw)
    require(path.is_relative_to(HOME.parent) and ".." not in path.parts,
            f"Move the Legacy folder into File Browser before updating: {raw}")
    return path.relative_to(HOME.parent)


def open_directory(relative):
    fd = os.open(SOURCE, DIRECTORY)
    try:
        for component in relative.parts:
            child = os.open(component, DIRECTORY, dir_fd=fd)
            os.close(fd)
            fd = child
        return fd
    except BaseException:
        os.close(fd)
        raise


def copy_directory(fd, dest, allow_links):
    # Anchor reads to opened directories. File Browser users can rename entries.
    before = os.fstat(fd)
    dest.mkdir(mode=0o700)
    for name in os.listdir(fd):
        entry = os.stat(name, dir_fd=fd, follow_symlinks=False)
        target = dest / name
        if stat.S_ISDIR(entry.st_mode):
            child = os.open(name, DIRECTORY, dir_fd=fd)
            try:
                copy_directory(child, target, allow_links)
            finally:
                os.close(child)
        elif stat.S_ISREG(entry.st_mode):
            flags = os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK
            with os.fdopen(os.open(name, flags, dir_fd=fd), "rb") as src:
                original = os.fstat(src.fileno())
                require(stat.S_ISREG(original.st_mode), "Source file changed during import")
                with target.open("xb") as out:
                    shutil.copyfileobj(src, out, length=1024 * 1024)
                require(os.fstat(src.fileno()).st_ctime_ns == original.st_ctime_ns,
                        "Source file changed. Stop File Browser and retry.")
                metadata(src.fileno(), target, original)
        elif allow_links and stat.S_ISLNK(entry.st_mode):
            target.symlink_to(os.readlink(name, dir_fd=fd))
            os.chown(target, 1000, 1000, follow_symlinks=False)
        else:
            raise ValueError(f"Unsupported file type in Legacy data: {name}")
    require(os.fstat(fd).st_ctime_ns == before.st_ctime_ns,
            "Source directory changed. Stop File Browser and retry.")
    metadata(fd, dest, before)


def metadata(fd, dest, info):
    os.chown(dest, 1000, 1000)
    os.chmod(dest, stat.S_IMODE(info.st_mode) & 0o777)
    for attr in os.listxattr(fd):
        if attr.startswith("user."):
            os.setxattr(dest, attr, os.getxattr(fd, attr))
    os.utime(dest, ns=(info.st_atime_ns, info.st_mtime_ns))


def copy_share(relative, target, *, links=True):
    fd = open_directory(relative)
    try:
        missing = []
        parent = target.parent
        while not parent.exists():
            missing.append(parent)
            parent = parent.parent
        for directory in reversed(missing):
            directory.mkdir(mode=0o755)
            os.chown(directory, 1000, 1000)
        copy_directory(fd, target, links)
    finally:
        os.close(fd)


def check_folder_options(folder):
    require(folder.findtext("syncOwnership", "false") != "true",
            "This migration cannot preserve synchronized file ownership.")
    paths = [Path(folder.findtext("versioning/fsPath") or ".")]
    paths.extend(Path(p.get("val") or ".") for p in folder.findall("versioning/param[@key='versionsPath']"))
    require(folder.findtext("filesystemType", "basic") == "basic" and
            folder.findtext("versioning/fsType", "basic") == "basic" and
            folder.find("versioning[@type='external']") is None and
            all(not p.is_absolute() and ".." not in p.parts and not str(p).startswith("~") for p in paths),
            "Move custom version storage inside each folder before updating.")


def check_folder_paths(folder, dest):
    # A symlink which led outside the old share cannot supply version history or ignore rules.
    archive = dest / (folder.findtext("versioning/fsPath") or ".stversions")
    require(archive.resolve().is_relative_to(dest), "Version storage escapes a shared folder")
    pending = [dest / ".stignore"]
    seen = set()
    while pending:
        path = pending.pop()
        if path == dest / ".stignore" and not path.is_symlink() and not path.exists():
            continue
        resolved = path.resolve(strict=True)
        require(resolved.is_relative_to(dest) and resolved.is_file() and resolved not in seen,
                "Ignore rules must refer to files inside the same share")
        seen.add(resolved)
        with resolved.open(encoding="utf-8-sig") as rules:
            for line in rules:
                if line.strip().startswith("#include "):
                    include = Path(line.strip()[9:].strip())
                    require(not include.is_absolute(), "Use a relative path for included ignore rules")
                    pending.append(path.parent / include)


def prepare():
    config = WORK / "state"
    copy_share(PRIVATE, config, links=False)
    require(not any((config / name).exists() for name in (WORK.name, "initial-login.json")),
            "Reserved filename in Legacy configuration")
    tree = ET.parse(config / "config.xml")
    require(tree.getroot().tag == "configuration" and tree.findtext("gui/user")
            and tree.findtext("gui/password"), "Configure a Legacy web login before updating.")
    # Refuse to start with a regenerated or mismatched identity.
    ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER).load_cert_chain(config / "cert.pem", config / "key.pem")
    der = ssl.PEM_cert_to_DER_cert((config / "cert.pem").read_text())
    identity = base64.b32encode(hashlib.sha256(der).digest()).decode().rstrip("=")
    ids = [d.get("id", "").replace("-", "") for d in tree.findall("device")]
    require(any("".join(c for i, c in enumerate(d) if i % 14 != 13) == identity for d in ids),
            "Legacy device certificate does not match the configured device ID")

    STAGE.mkdir()
    mapped = []
    for folder in tree.findall("folder"):
        relative = relative_path(folder.attrib["path"])
        require(not relative.is_relative_to(PRIVATE) and not PRIVATE.is_relative_to(relative),
                "A shared folder overlaps the private device configuration. Separate them before updating.")
        require(all(not relative.is_relative_to(p) and not p.is_relative_to(relative) for p in mapped),
                "Separate overlapping Legacy folders before updating.")
        check_folder_options(folder)
        mapped.append(relative)
        dest = STAGE / relative
        copy_share(relative, dest)
        marker = folder.findtext("markerName") or ".stfolder"
        require(Path(marker).name == marker and marker not in (".", "..") and
                not (dest / marker).is_symlink() and (dest / marker).exists(),
                f"Missing or unsafe folder marker for {relative}")
        check_folder_paths(folder, dest)
        folder.set("path", str(TARGET / relative))

    default = tree.find("defaults/folder")
    if default is not None:
        check_folder_options(default)
        # Newly accepted shares should use a writable native home.
        raw = default.get("path") or "~"
        default.set("path", str(FOLDERS if raw == "~" else TARGET / relative_path(raw)))
    tree.write(config / "config.xml", encoding="utf-8", xml_declaration=True)
    (config / "initial-login.json").write_text(json.dumps({"legacy": True}))
    os.chown(config / "initial-login.json", 1000, 1000)
    os.chmod(config / "initial-login.json", 0o600)


def migrate():
    # A ready marker separates retryable staging from resumable same-volume renames.
    if not WORK.exists():
        require(not any(CONFIG.iterdir()) and not any(FOLDERS.iterdir()),
                "Native destination already contains data. Refusing to overwrite it.")
        WORK.mkdir(mode=0o700)
    ready = WORK / "ready"
    if not ready.exists():
        for partial in (WORK / "state", STAGE):
            if partial.exists():
                shutil.rmtree(partial)
        require(set(CONFIG.iterdir()) == {WORK} and not any(FOLDERS.iterdir()),
                "Unexpected files in migration destination")
        try:
            prepare()
        except Exception:
            # Release staging space even if the destination disk filled up.
            for partial in (WORK / "state", STAGE):
                if partial.exists():
                    shutil.rmtree(partial)
            raise
        os.sync()
        ready.touch()
        os.sync()
    if STAGE.exists():
        require(not TARGET.exists(), "Imported folder destination is occupied")
        STAGE.rename(TARGET)
    require(TARGET.is_dir(), "Imported folders are missing")
    for entry in (WORK / "state").iterdir():
        dest = CONFIG / entry.name
        require(not dest.exists(), "Imported config destination is occupied")
        entry.rename(dest)
    for path in (CONFIG, FOLDERS, TARGET):
        os.chown(path, 1000, 1000)
    os.sync()


if __name__ == "__main__":
    migrate()

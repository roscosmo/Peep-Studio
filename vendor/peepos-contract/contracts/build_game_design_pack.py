"""Build a deterministic, pinned PeepOS mechanics pack for read-only design agents."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
import zipfile

import validate_export as contract_export


ROOT = Path(__file__).resolve().parents[1]
BUILD_ROOT = ROOT / "build"
MASTER = ROOT / contract_export.MANIFEST
PROFILE = ROOT / contract_export.GAME_DESIGN_PROFILE
REPOSITORY = "https://github.com/roscosmo/PeepOS.git"
FIXED_ZIP_TIME = (1980, 1, 1, 0, 0, 0)


def git(*args):
    return subprocess.check_output(
        ["git", "-c", "safe.directory=" + ROOT.as_posix(), "-C", str(ROOT), *args],
        text=True,
    ).strip()


def digest(payload):
    return hashlib.sha256(payload).hexdigest()


def json_bytes(value):
    return (json.dumps(value, indent=2, sort_keys=True, ensure_ascii=True) + "\n").encode("utf-8")


def source_bytes(path):
    contract_export.safe_path(path)
    physical = ROOT / path
    resolved = physical.resolve()
    if (not resolved.is_relative_to(ROOT.resolve()) or not physical.is_file()
            or physical.is_symlink()):
        raise ValueError("Missing, linked or escaping game-design source: " + path)
    for parent in physical.parents:
        if parent == ROOT:
            break
        if parent.is_symlink() or (hasattr(parent, "is_junction") and parent.is_junction()):
            raise ValueError("Linked game-design source path rejected: " + path)
    return physical.read_bytes()


def public_discovery():
    authoring = ROOT / "tools" / "authoring"
    sys.path.insert(0, str(authoring))
    try:
        from peepshow_authoring.protocol import ServiceRequest
        from peepshow_authoring.service import AuthoringService
        result = AuthoringService().handle(ServiceRequest("game-design-pack", "service.hello", {}))
    finally:
        sys.path.remove(str(authoring))
    if not isinstance(result, dict) or not isinstance(result.get("service_api_version"), int):
        raise ValueError("Public service discovery was unavailable")
    return result


def write_zip(path, entries):
    with zipfile.ZipFile(path, "x", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for name in sorted(entries):
            info = zipfile.ZipInfo(name, FIXED_ZIP_TIME)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, entries[name], compress_type=zipfile.ZIP_DEFLATED,
                             compresslevel=9)


def build(output, revision=None, *, worktree=False):
    output = output.resolve()
    if output.suffix != ".zip" or not output.is_relative_to(BUILD_ROOT.resolve()):
        raise ValueError("Game-design pack output must be a .zip inside PeepOS/build")
    checksum = output.with_suffix(output.suffix + ".sha256")
    report_path = output.with_suffix(".metadata.json")
    if any(path.exists() for path in (output, checksum, report_path)):
        raise ValueError("Game-design pack output already exists")
    output.parent.mkdir(parents=True, exist_ok=True)

    head = git("rev-parse", "HEAD")
    candidate = bool(worktree)
    if worktree:
        if revision is not None:
            raise ValueError("Worktree candidates do not accept --revision")
        revision = head
    else:
        if not isinstance(revision, str) or not re.fullmatch(r"[0-9a-f]{40}", revision):
            raise ValueError("Committed packs require a full lowercase revision")
        if head != revision:
            raise ValueError("Checked-out source does not match the requested revision")
        if git("status", "--porcelain", "--untracked-files=no"):
            raise ValueError("Committed pack publication requires a clean tracked worktree")

    master = json.loads(MASTER.read_text(encoding="utf-8"))
    exported = contract_export.validate_manifest(master)
    profile = json.loads(PROFILE.read_text(encoding="utf-8"))
    selected = contract_export.resolve_game_design_profile(profile, exported, source_bytes)
    selected.update((contract_export.MANIFEST, contract_export.GAME_DESIGN_PROFILE))

    discovery = public_discovery()
    topics = {
        "profile_id": profile["profile_id"],
        "profile_version": profile["profile_version"],
        "service_api_version": discovery["service_api_version"],
        "topics": profile["topics"],
    }
    entries = {path: source_bytes(path) for path in sorted(selected)}
    entries["START_HERE.md"] = source_bytes(profile["read_first"])
    entries["CAPABILITY_REVIEW_TEMPLATE.md"] = source_bytes(
        "contracts/game_design/CAPABILITY_REVIEW_TEMPLATE.md")
    entries["DESIGN_AGENT_PROMPT.md"] = source_bytes(
        "contracts/game_design/DESIGN_AGENT_PROMPT.md")
    entries["service-hello.json"] = json_bytes(discovery)
    entries["mechanic-index.json"] = json_bytes(topics)

    commit_timestamp = git("show", "-s", "--format=%cI", revision)
    internal = {
        "archive_format_version": 1,
        "contract_snapshot_revision": revision,
        "generated_from_commit_time": commit_timestamp,
        "profile_id": profile["profile_id"],
        "profile_version": profile["profile_version"],
        "protocol_version": discovery["protocol_version"],
        "qualification_candidate": candidate,
        "service_api_version": discovery["service_api_version"],
        "source_commit": revision,
        "source_repository": REPOSITORY,
        "files": [
            {"path": name, "bytes": len(payload), "sha256": digest(payload)}
            for name, payload in sorted(entries.items())
        ],
    }
    entries["metadata.json"] = json_bytes(internal)
    write_zip(output, entries)
    archive_payload = output.read_bytes()
    archive_digest = digest(archive_payload)
    checksum.write_text(archive_digest + "  " + output.name + "\n", encoding="ascii")
    report = {
        "archive_bytes": len(archive_payload),
        "archive_files": sorted(entries),
        "artifact_sha256": archive_digest,
        "contract_snapshot_revision": revision,
        "passed": True,
        "profile_id": profile["profile_id"],
        "profile_version": profile["profile_version"],
        "protocol_version": discovery["protocol_version"],
        "qualification_candidate": candidate,
        "service_api_version": discovery["service_api_version"],
        "source_commit": revision,
        "source_repository": REPOSITORY,
    }
    report_path.write_bytes(json_bytes(report))
    return {"archive": output, "checksum": checksum, "metadata": report_path, **report}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--revision")
    source.add_argument("--worktree", action="store_true")
    args = parser.parse_args()
    result = build(args.output, args.revision, worktree=args.worktree)
    print(f"PASS: API{result['service_api_version']} game-design pack; "
          f"{len(result['archive_files'])} files; SHA-256 {result['artifact_sha256']}")
    if result["qualification_candidate"]:
        print("WORKTREE ONLY: candidate metadata prevents publication.")


if __name__ == "__main__":
    main()

"""Validate the explicit contract export against Git blobs or pending worktree files.
No Git state changes; standard library only. Run from the PeepOS root.
"""
import argparse
import json
import posixpath
import re
import subprocess
from pathlib import Path, PurePosixPath
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = "contracts/export-manifest.json"
GAME_DESIGN_PROFILE = "contracts/game-design-manifest.json"

def git(*args):
    return subprocess.check_output(["git", "-c", "safe.directory=" + ROOT.as_posix(),
                                   "-C", str(ROOT), *args])

def safe_path(path):
    if not isinstance(path, str) or not path or "\\" in path or ":" in path:
        raise ValueError("Invalid repository path: " + repr(path))
    parts = path.split("/")
    if path.startswith("/") or any(p in ("", ".", "..") for p in parts):
        raise ValueError("Noncanonical repository path: " + path)
    if any(ord(c) < 32 for c in path):
        raise ValueError("Control character in path")
    return path

def resolve_reference(source, ref, available, wiki=False):
    ref = unquote(ref.split("|", 1)[0].split("#", 1)[0].strip().strip("<>"))
    if not ref or urlsplit(ref).scheme or ref.startswith("//"):
        return None
    candidate = posixpath.normpath(posixpath.join(posixpath.dirname(source), ref))
    choices = [candidate, ref]
    if wiki and not ref.endswith(".md"):
        choices = [p + ".md" for p in choices]
    for p in choices:
        if p in available:
            return safe_path(p)
    if wiki:
        name = PurePosixPath(ref).name.removesuffix(".md")
        matches = [p for p in available if p.endswith(".md") and PurePosixPath(p).stem == name]
        if len(matches) == 1:
            return matches[0]
    raise ValueError(f"Unresolved local reference in {source}: {ref}")

def references(path, content, available):
    result = set()
    if path.endswith(".md"):
        text = content.decode("utf-8-sig")
        for ref in re.findall(r"\[\[([^\]]+)\]\]", text):
            target = resolve_reference(path, ref, available, wiki=True)
            if target:
                result.add(target)
        # Inline and reference-style Markdown links to contract documents/schemas.
        refs = re.findall(r"!?\[[^\]\n]*\]\((<[^>]+>|[^)]+)\)", text)
        refs += re.findall(r"^\s*\[[^\]]+\]:\s*(.+)$", text, re.M)
        for ref in refs:
            ref = ref.strip()
            if ref.startswith("<"):
                ref = ref[1:ref.index(">")]
            ref = re.split(r'\s+[\"\']', ref, maxsplit=1)[0]
            if re.search(r"\.(?:md|json)(?:#.*)?$", ref, re.I):
                target = resolve_reference(path, ref, available)
                if target:
                    result.add(target)
    elif path.endswith(".json"):
        def visit(value):
            if isinstance(value, dict):
                ref = value.get("$ref")
                if isinstance(ref, str):
                    target = resolve_reference(path, ref, available)
                    if target:
                        result.add(target)
                for child in value.values():
                    visit(child)
            elif isinstance(value, list):
                for child in value:
                    visit(child)
        visit(json.loads(content))
    return result

def validate_manifest(manifest):
    if manifest.get("manifest_version") != 1:
        raise ValueError("Unsupported manifest_version")
    files = manifest.get("files")
    if not isinstance(files, list) or not files:
        raise ValueError("files must be a nonempty explicit array")
    for path in files:
        safe_path(path)
    if len(files) != len(set(files)):
        raise ValueError("Duplicate export path")
    if manifest.get("read_first") not in files:
        raise ValueError("read_first must be exported")
    return set(files)

def validate_game_design_profile(profile, exported):
    if profile.get("profile_version") != 1 or profile.get("profile_id") != "peepos.game_design":
        raise ValueError("Unsupported game-design profile")
    files = profile.get("files")
    prefixes = profile.get("include_prefixes", [])
    if not isinstance(files, list) or not files or not isinstance(prefixes, list):
        raise ValueError("Game-design files and include_prefixes must be explicit arrays")
    selected = set()
    for path in files:
        safe_path(path)
        if path not in exported:
            raise ValueError("Game-design file is not in the master export: " + path)
        if path in selected:
            raise ValueError("Duplicate game-design path: " + path)
        selected.add(path)
    for prefix in prefixes:
        safe_path(prefix.removesuffix("/"))
        if not prefix.endswith("/"):
            raise ValueError("Game-design include prefix must end in '/': " + prefix)
        matches = {path for path in exported if path.startswith(prefix)}
        if not matches:
            raise ValueError("Game-design include prefix matched no exported files: " + prefix)
        selected.update(matches)
    if profile.get("read_first") not in selected:
        raise ValueError("Game-design read_first must be selected")
    if profile.get("reference_closure") != "json_refs_from_master_export":
        raise ValueError("Game-design reference closure policy is unsupported")
    topics = profile.get("topics")
    if not isinstance(topics, dict) or not topics:
        raise ValueError("Game-design topics must be a nonempty object")
    for name, topic in topics.items():
        if not isinstance(name, str) or not name or not isinstance(topic, dict):
            raise ValueError("Invalid game-design topic")
        for field in ("documents", "schemas"):
            paths = topic.get(field, [])
            if not isinstance(paths, list) or any(path not in selected for path in paths):
                raise ValueError(f"Game-design topic {name} has an unselected {field} path")
        pointers = topic.get("discovery_paths")
        if (not isinstance(pointers, list) or not pointers
                or any(not isinstance(pointer, str) or not pointer.startswith("/") for pointer in pointers)):
            raise ValueError(f"Game-design topic {name} has invalid discovery_paths")
    return selected

def resolve_game_design_profile(profile, exported, read):
    selected = validate_game_design_profile(profile, exported)
    pending = list(selected)
    while pending:
        source = pending.pop()
        if not source.endswith(".json"):
            continue
        for target in references(source, read(source), exported):
            if target not in selected:
                selected.add(target)
                pending.append(target)
    return selected

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--revision", default="HEAD", help="Commit to validate; manifest and files read from this commit")
    parser.add_argument("--worktree", action="store_true", help="Validate pending edits instead of committed blobs")
    parser.add_argument("--allow-untracked", action="append", default=[], help="Explicit new file allowed only in worktree mode; does not establish distribution readiness")
    args = parser.parse_args()
    if args.allow_untracked and not args.worktree:
        parser.error("--allow-untracked requires --worktree")
    sha = git("rev-parse", "--verify", args.revision + "^{commit}").decode().strip()
    entries = {}
    for record in git("ls-tree", "-rz", "--full-tree", sha).split(b"\0"):
        if not record:
            continue
        meta, name = record.split(b"\t", 1)
        mode, kind, oid = meta.decode().split()
        entries[name.decode()] = (mode, kind, oid)
    allowed = {safe_path(p) for p in args.allow_untracked}
    available = set(entries) | allowed
    def read(path):
        safe_path(path)
        if path not in entries and path not in allowed:
            raise ValueError("Not tracked at selected commit: " + path)
        if path in entries and entries[path][0] not in ("100644", "100755"):
            raise ValueError("Symlink/submodule/nonregular export rejected: " + path)
        if args.worktree:
            physical = ROOT / path
            for parent in [physical, *physical.parents]:
                if parent == ROOT:
                    break
                if parent.is_symlink() or (hasattr(parent, "is_junction") and parent.is_junction()):
                    raise ValueError("Link/reparse path rejected: " + path)
            if not physical.resolve().is_relative_to(ROOT.resolve()) or not physical.is_file():
                raise ValueError("Missing or escaping worktree file: " + path)
            return physical.read_bytes()
        return git("cat-file", "blob", entries[path][2])
    manifest = json.loads(read(MANIFEST))
    selected = validate_manifest(manifest)
    if GAME_DESIGN_PROFILE in selected:
        profile = json.loads(read(GAME_DESIGN_PROFILE))
        resolve_game_design_profile(profile, selected, read)
    for path in sorted(selected):
        missing = references(path, read(path), available) - selected
        if missing:
            raise ValueError(f"{path}: references omitted from export: {sorted(missing)}")
    print(f"PASS: {len(selected)} files; reference closure; regular repository files; base commit {sha}")
    if args.worktree:
        print("WORKTREE ONLY: pending edits are not a remotely fetchable revision.")
        if allowed:
            print("Explicit pending new files: " + ", ".join(sorted(allowed)))

if __name__ == "__main__":
    main()

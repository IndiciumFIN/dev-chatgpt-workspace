"""Read-only inventory and review ledger. Derived from PR 303, ab30ef9f."""
import argparse
import ast
import collections
import json
import posixpath as path
import re
import subprocess
import tempfile
from pathlib import PurePosixPath


def git(*args):
    return subprocess.check_output(["git", *args])


def history(sha):
    if git("rev-parse", "--is-shallow-repository").strip() != b"false":
        raise SystemExit("Full history required for --history")
    # Exact path, newest first. Record committer date, never infer creation.
    data = git("log", "--first-parent", "--no-renames", "--raw", "-z",
               "--format=%H%x09%cI", sha).split(b"\0")
    entries = {}
    items = iter(data)
    for token in items:
        token = token.lstrip(b"\n")
        if token.startswith(b":"):
            entries.setdefault(next(items).decode("utf-8", "surrogateescape"), stamp)
        elif token:
            commit, date = token.decode().split("\t")
            stamp = dict(commit=commit, committer_date=date)
    return entries


def extract(name, raw):
    text = raw.decode("utf-8")
    suffix = PurePosixPath(name).suffix.lower()
    version, refs = None, set()
    if suffix == ".json":
        obj = json.loads(text)
        if isinstance(obj, dict):
            version = obj.get("version", obj.get("schema_version"))
            for key in ("dependencies", "devDependencies", "peerDependencies"):
                if isinstance(obj.get(key), dict):
                    refs.update((key, dep) for dep in obj[key])
        stack = [obj]
        while stack:
            item = stack.pop()
            if isinstance(item, dict):
                if isinstance(item.get("$ref"), str):
                    refs.add(("$ref", item["$ref"]))
                stack.extend(item.values())
            elif isinstance(item, list):
                stack.extend(item)
    elif suffix in (".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs"):
        pattern = r"""(?:\bfrom\s*|\bimport\s*(?:\(\s*)?|\brequire\s*\(\s*)['"]([^'"]+)['"]"""
        refs.update(("import", spec) for spec in re.findall(pattern, text))
    elif suffix == ".py":
        for node in ast.walk(ast.parse(text)):
            if isinstance(node, ast.Import):
                refs.update(("python", alias.name) for alias in node.names)
            elif isinstance(node, ast.ImportFrom):
                refs.add(("python", "." * node.level + (node.module or "")))
    elif suffix in (".yaml", ".yml"):
        refs.update(("uses", x) for x in re.findall(r"(?m)^\s*(?:-\s*)?uses:\s*([^\s#]+)", text))
    elif suffix == ".md":
        refs.update(("link", x) for x in re.findall(r"\]\(([^\s)]+)", text))
    else:
        return None, [], "UNSUPPORTED"
    if suffix in (".md", ".py", ".yaml", ".yml"):
        found = re.search(r"""(?mi)^(?:version|schema_version|__version__)\s*[:=]\s*['"]?([\w.+-]+)""", text)
        if found:
            version = found[1]
    return version, sorted(refs), "PARTIAL_STATIC"


def resolve(name, kind, spec, paths):
    target = spec.split("#")[0]
    if kind == "import" and target.startswith("@/"):
        target = "src/" + target[2:]
    elif kind == "uses" and target.startswith("./"):
        target = target[2:]
    elif kind in ("link", "$ref") or (kind == "import" and target.startswith(".")):
        if not target:
            return name
        target = path.join(path.dirname(name), target)
    else:
        return None
    target = path.normpath(target)
    choices = [target]
    if kind == "import":
        choices += [target + mid + ext for mid in ("", "/index")
                    for ext in (".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".json")]
    return next((x for x in choices if x in paths), None)


def inventory(ref, with_history):
    sha = git("rev-parse", "--verify", "--end-of-options", ref + "^{commit}").decode().strip()
    stamps = history(sha) if with_history else {}
    rows, consumers = {}, collections.defaultdict(set)
    for line in git("ls-tree", "-rlz", sha).split(b"\0"):
        if not line:
            continue
        meta, raw = line.split(b"\t", 1)
        mode, kind, oid, size = meta.decode().split()
        name = raw.decode("utf-8", "surrogateescape")
        rows[name] = dict(path=name, baseline=sha, oid=oid, mode=mode, kind=kind,
                          bytes=int(size) if size != "-" else None, last_change=stamps.get(name),
                          version=None, refs=[], analysis="NOT_ANALYZED", review="PENDING")
    indexed = collections.defaultdict(list)
    for name, row in rows.items():
        if row["kind"] == "blob" and row["mode"] != "120000" and row["bytes"] <= 2000000:
            indexed[row["oid"]].append(name)
    # Disk-backed stdin prevents a blocked writer while reading the batch.
    with tempfile.TemporaryFile() as ids:
        for oid in indexed:
            ids.write((oid + "\n").encode())
        ids.seek(0)
        with subprocess.Popen(["git", "cat-file", "--batch"], stdin=ids, stdout=subprocess.PIPE) as proc:
            for oid, names in indexed.items():
                actual, kind, size = proc.stdout.readline().split()
                data = proc.stdout.read(int(size))
                if actual.decode() != oid or kind != b"blob" or len(data) != int(size) or proc.stdout.read(1) != b"\n":
                    raise ValueError("Invalid Git batch response")
                if b"\0" in data:
                    continue
                for name in names:
                    row = rows[name]
                    try:
                        row["version"], refs, row["analysis"] = extract(name, data)
                    except (ValueError, SyntaxError, RecursionError):
                        row["analysis"] = "PARSE_ERROR"
                        continue
                    for key, value in refs:
                        target = resolve(name, key, value, rows)
                        row["refs"].append(dict(kind=key, value=value, target=target))
                        if target and target != name:
                            consumers[target].add(name)
            if proc.wait():
                raise SystemExit("git cat-file failed")
    for name, row in rows.items():
        row["consumers"] = sorted(consumers[name])
        yield row


def replay(rows, filename):
    """Attach decisions only to the exact revision and path reviewed."""
    current = {row["path"]: row for row in rows}
    if filename:
        seen = set()
        with open(filename, encoding="utf-8") as stream:
            for line in stream:
                event = json.loads(line)
                required = ("id", "path", "baseline", "oid", "reviewer", "reason", "evidence")
                if not isinstance(event, dict) or any(
                    not isinstance(event.get(k), str) or not event[k].strip() for k in required
                ):
                    raise ValueError("Incomplete review event")
                if event["id"] in seen or event.get("decision") not in ("KEEP", "REVISE", "HOLD"):
                    raise ValueError("Duplicate event or invalid decision")
                seen.add(event["id"])
                row = current.get(event["path"])
                if not row or (row["baseline"], row["oid"]) != (event["baseline"], event["oid"]):
                    raise ValueError("Stale review event: " + event["id"])
                row.setdefault("events", []).append(event)
                row["review"] = event["decision"]
    return current.values()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ref", nargs="?", default="HEAD")
    parser.add_argument("--history", action="store_true")
    parser.add_argument("--reviews", help="Ordered JSONL decisions for the selected revision")
    args = parser.parse_args()
    for record in replay(inventory(args.ref, args.history), args.reviews):
        print(json.dumps(record, sort_keys=True))

#!/usr/bin/env python3
"""Materialize a versioned metadata-only L02B snapshot; no source admission."""
import argparse
import collections
import json
import os
import pathlib
import tempfile

def load(p):
    return json.loads(p.read_text(encoding="utf-8"))

def require(ok, msg):
    if not ok:
        raise ValueError(msg)

def dump(p, obj):
    p.write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":"))+"\n", encoding="utf-8")

def aggregate(blocks):
    rows = {}
    raw = 0
    for block in blocks:
        for path, blob, mode, state, prs in block["rows"]:
            raw += 1
            k = (path, blob, mode)
            states, members = rows.setdefault(k, (set(), set()))
            states.add(state)
            members.update(prs)
    result = [[*k, sorted(v[0]), sorted(v[1])] for k, v in sorted(rows.items())]
    paths = collections.Counter(r[0] for r in result)
    by_blob = collections.defaultdict(set)
    for path, blob, mode, _, _ in result:
        by_blob[(blob, mode)].add(path)
    return result, dict(raw=raw, unique=len(result), duplicateRows=raw-len(result),
        paths=len(paths), pathsWithMultipleVersions=sum(v>1 for v in paths.values()),
        uniqueBlobModes=len(by_blob), blobModesAtMultiplePaths=sum(len(v)>1 for v in by_blob.values()),
        sourceCount=sum(len(b["sources"]) for b in blocks),
        rowsWithUnreviewed=sum("UNREVIEWED" in r[3] for r in result))

def as_row(obj):
    return None if obj is None else [obj[k] for k in ("path","blob","mode","states","prs")]

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo", type=pathlib.Path, default=pathlib.Path.cwd())
    parser.add_argument("--out", type=pathlib.Path, required=True)
    args = parser.parse_args()
    source = args.repo.resolve()/"audit/ce-l02b-20261206"
    out = args.out.resolve()
    require(not out.exists(), "Output must not exist; historical snapshots are immutable")
    manifest = load(source/"global-manifest.json")
    delta = load(source/"global-ref-revalidation-20261213.json")
    blocks = [load(source/f"block-{i:02}.json") for i in range(1,5)]
    old_rows, old_stats = aggregate(blocks)
    require(old_stats == manifest["summary"] == delta["historical_summary_reproduced"], "Historical counts differ")
    drift = delta["source_drift"]
    pr = drift["pr"]
    require(pr == 246, "Unexpected source drift")
    targets = [b for b in blocks if any(s["pr"] == pr for s in b["sources"])]
    require(len(targets) == 1, "Ambiguous source")
    target = targets[0]
    ref = next(s for s in target["sources"] if s["pr"] == pr)
    require(ref["head"] == drift["old_head"], "Old source SHA mismatch")
    ref["head"] = drift["current_head"]
    filtered = []
    removed = 0
    for row in target["rows"]:
        if pr in row[4]:
            removed += 1
            row[4] = [n for n in row[4] if n != pr]
        if row[4]:
            filtered.append(row)
    require(removed == drift["old_source_memberships"], "Membership count mismatch")
    for entry in delta["delta"]:
        current = entry["current"]
        if current is None or pr not in current["prs"]:
            continue
        k = [current["path"],current["blob"],current["mode"]]
        matches = [r for r in filtered if r[:3] == k and r[3] == "UNREVIEWED"]
        require(len(matches) <= 1, "Ambiguous membership")
        if matches:
            matches[0][4] = sorted(set(matches[0][4]+[pr]))
        else:
            filtered.append(k+["UNREVIEWED",[pr]])
    target["rows"] = sorted(filtered)
    require(sum(pr in r[4] for r in filtered) == drift["current_source_memberships"], "Current membership count mismatch")
    rows, stats = aggregate(blocks)
    require(stats == delta["recomputed_summary"], "Recomputed summary mismatch")
    before = {tuple(r[:3]):r for r in old_rows}
    after = {tuple(r[:3]):r for r in rows}
    changed = {k for k in before.keys()|after.keys() if before.get(k)!=after.get(k)}
    expected = set()
    for e in delta["delta"]:
        prev, cur = as_row(e["previous"]), as_row(e["current"])
        k = tuple((cur or prev)[:3])
        require(k not in expected and before.get(k)==prev and after.get(k)==cur, "Delta mismatch")
        expected.add(k)
    require(changed == expected, "Unexpected changes")
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".l02b-", dir=out.parent) as tmp:
        stage = pathlib.Path(tmp)/"snapshot"
        stage.mkdir()
        for i, block in enumerate(blocks,1):
            dump(stage/f"block-{i:02}.json",block)
        shards=[]
        for i,start in enumerate(range(0,len(rows),5000),1):
            name=f"global-{i:02}.json"
            part=rows[start:start+5000]
            dump(stage/name,dict(baseline=manifest["baseline"],columns=manifest["columns"],rows=part))
            import hashlib
            shards.append(dict(name=name,count=len(part),sha256=hashlib.sha256((stage/name).read_bytes()).hexdigest()))
        manifest["sources"]=[[n,drift["current_head"] if n==pr else sha] for n,sha in manifest["sources"]]
        manifest["summary"]=stats
        manifest["shards"]=shards
        manifest["status"]="METADATA_RECONCILED_HOLD_SEMANTIC_REVIEW"
        manifest["previous_manifest"]="audit/ce-l02b-20261206/global-manifest.json"
        dump(stage/"global-manifest.json",manifest)
        require(not out.exists(), "Output appeared during generation")
        os.rename(stage,out)
    print(json.dumps({"status":"METADATA_ONLY","summary":stats,"delta":len(changed),"out":str(out)},ensure_ascii=False))
if __name__ == "__main__":
    main()

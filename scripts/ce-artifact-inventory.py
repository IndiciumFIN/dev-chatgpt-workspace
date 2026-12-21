#!/usr/bin/env python3
"""Read-only Git inventory: run from a full checkout, output CSV to stdout."""
import csv, subprocess, sys, re, json, posixpath
def git(*args):
    return subprocess.check_output(["git", *args])
ref = sys.argv[1] if len(sys.argv)>1 else "HEAD"
sha = git("rev-parse",ref).decode().strip()
if git("rev-parse","--is-shallow-repository").decode().strip()=="true":
    raise SystemExit("Full history required; shallow checkout rejected")
entries = []
for item in git("ls-tree","-rlz",sha).split(b"\0"):
    if not item: continue
    meta,path=item.split(b"\t",1)
    mode,kind,blob,size=meta.decode().split()
    if kind=="blob": entries.append((path.decode("utf-8","surrogateescape"),mode,blob,size))
paths={x[0] for x in entries}
w=csv.writer(sys.stdout)
w.writerow(["path","blob_sha","bytes","mode","baseline","last_commit","last_commit_date","artifact_version","declared_dependency_refs","dependency_analysis"])
for path,mode,blob,size in entries:
    history=git("log","-1","--format=%H%x09%cI",sha,"--",path).decode().strip().split("\t")
    version="UNDECLARED"; refs=[]; state="NOT_ANALYZED"
    if int(size)<=2000000 and mode!="120000":
        raw=git("cat-file","blob",blob)
        if b"\0" not in raw:
            s=raw.decode("utf-8",errors="replace")
            if path.endswith(".json"):
                try:
                    obj=json.loads(s)
                    if isinstance(obj,dict):
                        version=str(obj.get("version",obj.get("schema_version","UNDECLARED")))
                        for key in ("dependencies","devDependencies","peerDependencies"):
                            if isinstance(obj.get(key),dict):
                                refs.extend(key+":"+k+"@"+str(v) for k,v in obj[key].items())
                        if isinstance(obj.get("$ref"),str): refs.append(obj["$ref"])
                except ValueError: pass
            if path.endswith((".ts",".tsx",".js",".jsx",".mjs",".cjs")):
                refs.extend(re.findall(r"""(?:from\s*|import\s*\(\s*|require\s*\(\s*)['"]([^'"]+)['"]""",s))
            if path.endswith((".yml",".yaml")):
                refs.extend(re.findall(r"(?m)^\s*(?:-\s*)?uses:\s*([^\s#]+)",s))
            state="PARTIAL_STATIC_EXTRACTION"
    w.writerow([path,blob,size,mode,sha,*(history if len(history)==2 else ["UNVERIFIED","UNVERIFIED"]),version,json.dumps(sorted(set(refs)),ensure_ascii=False),state])

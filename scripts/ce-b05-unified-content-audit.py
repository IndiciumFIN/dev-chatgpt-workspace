#!/usr/bin/env python3
"""B05 read-only batch: Git bytes, baseline comparison, isolated data checks.
Never imports or executes historical code. Run from a full Git checkout.
Exit 1 on integrity failures; --require-admission also fails unresolved HOLDs.
"""
import argparse, hashlib, json, pathlib, re, subprocess, sys, tempfile
from collections import Counter
def git(*args):
    return subprocess.run(["git", *args], check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE).stdout
def blob(sha):
    if not re.fullmatch(r"[0-9a-f]{40}",sha): raise ValueError("invalid blob")
    b=git("cat-file","blob",sha)
    if hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()!=sha: raise ValueError("blob hash mismatch")
    return b
def tree(ref):
    out={}
    for entry in git("ls-tree","-rz",ref).split(b"\0"):
        if not entry: continue
        meta,path=entry.split(b"\t",1)
        mode,kind,sha=meta.decode().split()
        out[path.decode("utf-8","surrogateescape")]=(mode,kind,sha)
    return out
def load(ref,path):
    return json.loads(git("show",ref+":"+path))
def strict_json(b):
    def pairs(xs):
        d={}
        for k,v in xs:
            if k in d: raise ValueError("duplicate JSON key")
            d[k]=v
        return d
    def invalid(x): raise ValueError("nonfinite JSON")
    return json.loads(b,object_pairs_hook=pairs,parse_constant=invalid)
def json_delta(before,after):
    counts=Counter()
    def walk(a,b):
        if type(a) is not type(b):
            counts["type_changed"]+=1
        elif isinstance(a,dict):
            counts["keys_added"]+=len(b.keys()-a.keys())
            counts["keys_removed"]+=len(a.keys()-b.keys())
            for k in sorted(a.keys()&b.keys()): walk(a[k],b[k])
        elif isinstance(a,list):
            counts["array_items_added"]+=max(0,len(b)-len(a))
            counts["array_items_removed"]+=max(0,len(a)-len(b))
            for x,y in zip(a,b): walk(x,y)
        elif a!=b: counts["values_changed"]+=1
    walk(before,after)
    return dict(counts)
def check_data(path,b):
    if path.endswith(".json"):
        strict_json(b)
        return "PASS_JSON_SYNTAX_ONLY"
    if path.endswith(".py"):
        import ast
        ast.parse(b)
        return "PASS_PYTHON_SYNTAX_ONLY"
    if path.endswith((".md",".txt",".rst")):
        b.decode("utf-8")
        return "PASS_UTF8_ONLY"
    if path.endswith((".js",".mjs",".cjs")):
        # Parse only: never execute or import candidate modules.
        with tempfile.TemporaryDirectory(prefix="ce-b05-") as tmp:
            f=pathlib.Path(tmp)/("candidate.cjs" if path.endswith(".cjs") else "candidate.mjs")
            f.write_bytes(b)
            result=subprocess.run(["node","--check",str(f)],cwd=tmp,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,timeout=15)
            return "PASS_JS_SYNTAX_ONLY" if result.returncode==0 else "FAIL_STATIC_FORMAT"
    if path.endswith(".sh"):
        with tempfile.TemporaryDirectory(prefix="ce-b05-") as tmp:
            f=pathlib.Path(tmp)/"candidate.sh"; f.write_bytes(b)
            result=subprocess.run(["bash","--noprofile","--norc","-n",str(f)],cwd=tmp,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,timeout=15)
            return "PASS_SHELL_SYNTAX_ONLY" if result.returncode==0 else "FAIL_STATIC_FORMAT"
    if path.endswith(".jsonl"):
        for line in b.decode("utf-8").splitlines():
            if line.strip(): strict_json(line)
        return "PASS_JSONL_SYNTAX_ONLY"
    if path.endswith(".csv"):
        import csv, io
        list(csv.reader(io.StringIO(b.decode("utf-8-sig")),strict=True))
        return "PASS_CSV_SYNTAX_ONLY"
    if path.endswith((".gitignore",".vercelignore",".env.example")):
        b.decode("utf-8")
        if b"\0" in b: raise ValueError("NUL in text")
        return "PASS_TEXT_ENCODING_ONLY"
    if path.endswith(".rego"):
        import os
        opa=pathlib.Path(os.environ.get("RUNNER_TEMP",""))/"opa"
        if not opa.is_absolute() or not opa.is_file():
            return "HOLD_OPA_UNAVAILABLE"
        with tempfile.TemporaryDirectory(prefix="ce-b05-") as tmp:
            f=pathlib.Path(tmp)/"candidate.rego"; f.write_bytes(b)
            result=subprocess.run([str(opa),"parse","--format=json",str(f)],cwd=tmp,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,timeout=15)
            return "PASS_REGO_SYNTAX_ONLY" if result.returncode==0 else "FAIL_STATIC_FORMAT"
    if path.endswith((".ts",".tsx",".yml",".yaml",".css")):
        import os
        root=pathlib.Path(__file__).resolve().parent.parent
        ext=pathlib.Path(path).suffix
        # Trusted parsers from the lockfile; candidate bytes are stdin data only.
        parser=r"""
const fs=require('node:fs');
const text=new TextDecoder('utf-8',{fatal:true}).decode(fs.readFileSync(0));
const ext=process.argv[1];
if(ext==='.ts'||ext==='.tsx'){
 const ts=require('typescript');
 const f=ts.createSourceFile('candidate'+ext,text,ts.ScriptTarget.Latest,true,ext==='.tsx'?ts.ScriptKind.TSX:ts.ScriptKind.TS);
 if(f.parseDiagnostics.length) process.exit(1);
}else if(ext==='.css'){
 require('lightningcss').transform({filename:'candidate.css',code:Buffer.from(text),errorRecovery:false});
}else{
 const yaml=require('js-yaml');
 yaml.loadAll(text,undefined,{schema:yaml.JSON_SCHEMA});
}
"""
        result=subprocess.run(["node","-e",parser,ext],input=b,cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,timeout=20,env={k:v for k,v in os.environ.items() if k not in ("NODE_OPTIONS","NODE_PATH")})
        return "PASS_GRAMMAR_ONLY" if result.returncode==0 else "FAIL_STATIC_FORMAT"
    if path.endswith(".sql"):
        # No execution of historical code, SQL or configuration.
        b.decode("utf-8")
        if b"\0" in b: raise ValueError("NUL in text")
        return "HOLD_GRAMMAR_VALIDATOR_REQUIRED"
    return "HOLD_NO_SAFE_FORMAT_TEST"
def verify_mode(actual, declared):
    if len(declared)!=1 or not declared.issubset({"100644","100755"}):
        raise ValueError("invalid or ambiguous manifest mode")
    if actual not in declared:
        raise ValueError("destination mode mismatch")
def self_test():
    for mode in ("100644","100755"):
        verify_mode(mode,{mode})
    for actual,declared in [("100755",{"100644"}),("100644",{"100755"}),("120000",{"120000"}),("160000",{"160000"}),("100644",set()),("100644",{"100644","100755"})]:
        try: verify_mode(actual,declared)
        except ValueError: pass
        else: raise AssertionError("negative mode test failed")
    assert strict_json(b'{"a":1}')=={"a":1}
    assert json_delta({"a":1},{"a":2,"b":3})=={"keys_added":1,"keys_removed":0,"values_changed":1}
    assert check_data("x.mjs",b"throw new Error('never executed')")=="PASS_JS_SYNTAX_ONLY"
    assert check_data("x.mjs",b"const = ;")=="FAIL_STATIC_FORMAT"
    assert check_data("x.sh",b"exit 99")=="PASS_SHELL_SYNTAX_ONLY"
    assert check_data("x.sh",b"if then")=="FAIL_STATIC_FORMAT"
    assert check_data("x.jsonl",b'{"a":1}\n{"b":2}')=="PASS_JSONL_SYNTAX_ONLY"
    assert check_data("x.csv",b"a,b\n1,2")=="PASS_CSV_SYNTAX_ONLY"
    for b in [b'{"a":1,"a":2}',b'{"x":NaN}',b'{']:
        try: strict_json(b)
        except ValueError: pass
        else: raise AssertionError("negative JSON test failed")
    assert check_data("x.py",b"raise RuntimeError('never execute')")=="PASS_PYTHON_SYNTAX_ONLY"
    try: check_data("x.py",b"def :")
    except SyntaxError: pass
    else: raise AssertionError("negative Python syntax test failed")
def main():
    a=argparse.ArgumentParser()
    a.add_argument("--head",default="HEAD")
    a.add_argument("--output",required=True)
    a.add_argument("--require-admission",action="store_true")
    args=a.parse_args(); self_test()
    head=git("rev-parse",args.head+"^{commit}").decode().strip()
    q=load(head,"registers/governance/l03-l04-l06-b05-review-queue-20261206.v1.json")
    mat=load(head,"registers/governance/l03-l04-l06-materialization-20261206.v1.json")
    manifest=load(head,"_quarantine/ce/manifests/index.v1.json")
    base=q["base"]; ht=tree(head); bt=tree(base)
    sources={}
    for x in mat["coverage"]: sources.setdefault(x["destination"],[]).append(x)
    manifest_index={}
    for x in manifest["entries"]:
        if x.get("runtime_admission") is False and x.get("release_eligible") is False:
            manifest_index.setdefault((x["destination"],x["source_git_blob_sha"]),set()).add(x["source_mode"])
    if len(q["rows"])!=1536 or len(sources)!=1536 or len(mat["coverage"])!=1538 or len({x["destination"] for x in q["rows"]})!=1536: raise ValueError("coverage drift")
    cache={}; rows=[]
    for x in q["rows"]:
        d=x["destination"]; sha=x["blob"]; row={"destination":d,"blob":sha,"priority":x["priority"],"paths":[],"integrity":"FAIL","disposition":"HOLD"}
        try:
            if not d.startswith("_quarantine/ce/") or (d,sha) not in manifest_index: raise ValueError("manifest or destination")
            entry=ht.get(d)
            if not entry or entry[1:]!=("blob",sha): raise ValueError("destination blob mismatch")
            row["destination_mode"]=entry[0]
            declared=manifest_index[(d,sha)]
            verify_mode(entry[0],declared)
            row["declared_mode"]=next(iter(declared))
            if sha not in cache: cache[sha]=blob(sha)
            b=cache[sha]
            origins=sources[d]
            if set(x["paths"])!={v["path"] for v in origins}: raise ValueError("source path coverage")
            for v in origins:
                if v["blob"]!=sha or not v["sources"] or v["mode"]!=row["declared_mode"]: raise ValueError("source metadata or mode mismatch")
                for s in v["sources"]:
                    ref=s["commit"]
                    if not re.fullmatch(r"[0-9a-f]{40}",ref): raise ValueError("source commit")
                    actual=git("rev-parse",ref+":"+v["path"]).decode().strip()
                    if actual!=sha: raise ValueError("source tree mismatch")
                old=bt.get(v["path"])
                comparison="ABSENT_IN_BASE" if not old else "EXACT_BLOB" if old[2]==sha else "DIVERGENT"
                delta=None
                if old and old[1]=="blob" and old[2]!=sha:
                    if old[2] not in cache: cache[old[2]]=blob(old[2])
                    if v["path"].endswith(".json"):
                        try:
                            before,after=strict_json(cache[old[2]]),strict_json(b)
                            delta=json_delta(before,after)
                            if not any(delta.values()): comparison="JSON_VALUE_EQUIVALENT"
                        except (ValueError,UnicodeError): pass
                try: test=check_data(v["path"],b)
                except (ValueError,UnicodeError,SyntaxError,subprocess.TimeoutExpired): test="FAIL_STATIC_FORMAT"
                row["paths"].append({"path":v["path"],"baseline":old[2] if old else None,"comparison":comparison,"isolated_check":test,"json_delta":delta})
            row["integrity"]="PASS"
            if all(z["comparison"]=="EXACT_BLOB" for z in row["paths"]): row["disposition"]="EXACT_BASE_COPY_PENDING_GOVERNANCE"
        except (ValueError,KeyError,subprocess.CalledProcessError) as e:
            row["error_type"]=type(e).__name__
            if isinstance(e,ValueError): row["error_reason"]=str(e)
            print(json.dumps({"integrity":"FAIL","destination":d,"mode":row.get("destination_mode"),"reason":row.get("error_reason",row["error_type"])}),file=sys.stderr)
        rows.append(row)
    report={"schema":"ce.b05.real-content.v1","head":head,"base":base,"total":len(rows),"integrity":dict(Counter(r["integrity"] for r in rows)),"dispositions":dict(Counter(r["disposition"] for r in rows)),"runtimeAdmission":False,"releaseEligible":False,"functionalExecution":"NOT_EXECUTED_UNTRUSTED_CANDIDATES","rows":rows}
    out=pathlib.Path(args.output)
    if out.exists(): raise FileExistsError(out)
    out.write_text(json.dumps(report,ensure_ascii=True,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in report.items() if k!="rows"}))
    return int(any(r["integrity"]!="PASS" or any(z["isolated_check"]=="FAIL_STATIC_FORMAT" for z in r["paths"]) for r in rows) or args.require_admission)
if __name__=="__main__": sys.exit(main())

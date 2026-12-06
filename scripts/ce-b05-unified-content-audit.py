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
def i18n_review(path,b,schema,locales,baseline):
    # Evaluate the pinned canonical contract without resolving external references.
    import datetime
    parts=path.split("/")
    locale=parts[3]
    obj=strict_json(b)
    issues=[]
    if not isinstance(obj,dict): return {"status":"HOLD","issues":["NOT_OBJECT"]}
    if len(parts)==4:
        expected={"index.json":{"records","totalLocales","runtimeActivation"},"nao-aplicavel.json":{"id","fila","aprovado"},"pendencias.json":{"id","itens","status"},"sugestoes.json":{"id","banco","aprovado"}}
        required=expected.get(parts[-1])
        if required is None: issues.append("UNKNOWN_ADMIN_DOCUMENT")
        else: issues.extend("MISSING:"+k for k in sorted(required-obj.keys()))
        return {"status":"HOLD","contractFields":"ADMIN_DOCUMENT_REVIEW","issues":issues}
    if locale=="conteudo" and parts[-1]=="index.json":
        required={"id","fila","status","familias","itens","clinicos","locales","aprovado","runtimeActivation","seoExpansion"}
        issues.extend("MISSING:"+k for k in sorted(required-obj.keys()))
        families=obj.get("familias")
        if not isinstance(families,list) or any(not isinstance(x,dict) for x in families):
            issues.append("INVALID_FAMILIES")
        else:
            names=[x.get("familia") for x in families]
            if names!=["biblioteca","editorial","norma","instrumento"]: issues.append("FAMILY_COVERAGE_OR_ORDER")
            for field in ("itens","clinicos"):
                values=[x.get(field) for x in families]
                if any(type(v) is not int or v<0 for v in values) or type(obj.get(field)) is not int or sum(values)!=obj[field]:
                    issues.append("TOTAL_MISMATCH:"+field)
            if any(x.get("aprovado") is not False or x.get("fila")!="revisao" for x in families): issues.append("FAMILY_ADMISSION_FLAG")
        if not isinstance(obj.get("locales"),list) or sorted(obj["locales"])!=sorted(locales): issues.append("LOCALE_COVERAGE")
        if any(obj.get(k) is not False for k in ("aprovado","runtimeActivation","seoExpansion")): issues.append("UNAUTHORIZED_ADMISSION")
        if obj.get("fila")!="revisao" or obj.get("status")!="REVIEW_REQUIRED": issues.append("INVALID_REVIEW_STATE")
        return {"status":"HOLD","contractFields":"CONTENT_INDEX_REVIEW","issues":issues}
    if locale=="conteudo":
        required={"familia","fila","status","registros"}
        issues.extend("MISSING:"+k for k in sorted(required-obj.keys()))
        return {"status":"HOLD","contractFields":"CONTENT_DOCUMENT_REVIEW","issues":issues}
    if locale not in locales: issues.append("LOCALE_NOT_REGISTERED")
    if parts[-1]=="register-entry.json":
        if obj.get("id")!=locale: issues.append("LOCALE_ID_PATH_MISMATCH")
        for k in ("label","direction","source","seoEligibility"):
            if k not in obj: issues.append("MISSING:"+k)
        if obj.get("direction") not in ("ltr","rtl"): issues.append("INVALID_DIRECTION")
        return {"status":"HOLD","contractFields":"LOCALE_REGISTER_REVIEW","issues":issues}
    if obj.get("locale")!=locale: issues.append("LOCALE_PATH_MISMATCH")
    if len(parts)>4 and parts[4]=="contracts":
        props=schema["properties"]
        for key in schema["required"]:
            if key not in obj: issues.append("MISSING:"+key)
        for key,val in obj.items():
            rule=props.get(key)
            if rule is None:
                issues.append("UNKNOWN:"+key); continue
            if rule.get("type")=="string":
                if not isinstance(val,str):
                    issues.append("TYPE:"+key); continue
                if len(val)<rule.get("minLength",0): issues.append("EMPTY:"+key)
                if "const" in rule and val!=rule["const"]: issues.append("CONST:"+key)
                if "enum" in rule and val not in rule["enum"]: issues.append("ENUM:"+key)
                if "pattern" in rule and not re.search(rule["pattern"],val): issues.append("PATTERN:"+key)
                if rule.get("format")=="date":
                    try:
                        if datetime.date.fromisoformat(val).isoformat()!=val: raise ValueError()
                    except ValueError: issues.append("DATE:"+key)
            elif rule.get("type")=="array":
                if not isinstance(val,list) or any(not isinstance(x,str) or not x for x in val): issues.append("TYPE:"+key)
        key=obj.get("key")
        if not isinstance(key,str) or obj.get("canonical_id")!=f"cko:i18n:{locale}:{key}": issues.append("CANONICAL_ID_MISMATCH")
        if isinstance(key,str) and parts[-1]!=key.replace(".","__")+".json": issues.append("KEY_PATH_MISMATCH")
        refs=obj.get("provenance_refs")
        missing=[x for x in refs if isinstance(x,str) and x not in baseline] if isinstance(refs,list) else []
        return {"status":"HOLD","contractFields":"PASS" if not issues else "REVIEW","issues":issues,"missingBaselineProvenance":missing,"canonicalId":obj.get("canonical_id"),"translationStatus":obj.get("translation_status"),"clinicalReview":obj.get("clinical_review")}
    return {"status":"HOLD","contractFields":"NOT_ATOMIC_CONTRACT","issues":issues,"translationStatus":obj.get("status")}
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
        # PostgreSQL parser only. Never connect or execute SQL.
        b.decode("utf-8")
        if b"\0" in b: raise ValueError("NUL in SQL")
        try:
            from pglast import parse_sql
        except ImportError:
            return "HOLD_POSTGRES_PARSER_UNAVAILABLE"
        from pglast.parser import ParseError
        try:
            parse_sql(b.decode("utf-8"))
        except ParseError:
            return "HOLD_SQL_GRAMMAR_REVIEW"
        return "PASS_POSTGRES_GRAMMAR_ONLY"
    if path.endswith(".png"):
        import struct,zlib
        if not b.startswith(b"\x89PNG\r\n\x1a\n"): raise ValueError("PNG signature")
        pos=8; chunks=0; ended=False
        while pos+12<=len(b):
            size=struct.unpack_from(">I",b,pos)[0]
            end=pos+12+size
            if end>len(b): raise ValueError("PNG truncated chunk")
            kind=b[pos+4:pos+8]; payload=b[pos+8:end-4]
            if zlib.crc32(kind+payload)&0xffffffff!=struct.unpack_from(">I",b,end-4)[0]: raise ValueError("PNG CRC")
            if chunks==0 and (kind!=b"IHDR" or size!=13): raise ValueError("PNG header")
            chunks+=1; pos=end
            if kind==b"IEND":
                if size or pos!=len(b): raise ValueError("PNG end")
                ended=True; break
        if not ended: raise ValueError("PNG missing end")
        return "PASS_PNG_CHUNK_INTEGRITY_ONLY"
    if path.endswith(".zip"):
        import io,zipfile
        try:
            with zipfile.ZipFile(io.BytesIO(b)) as z:
                files=z.infolist()
                if len(files)>10000 or sum(f.file_size for f in files)>100*1024*1024:
                    return "HOLD_ZIP_RESOURCE_LIMIT"
                if any(f.flag_bits&1 for f in files): return "HOLD_ENCRYPTED_ZIP"
                # No extraction, no execution, bounded decompression.
                for f in files:
                    name=f.filename.replace(chr(92),"/")
                    if name.startswith("/") or ".." in name.split("/") or re.match(r"^[A-Za-z]:",name):
                        return "HOLD_ZIP_UNSAFE_PATH"
                    if f.file_size>20*1024*1024: return "HOLD_ZIP_RESOURCE_LIMIT"
                if z.testzip() is not None: raise ValueError("ZIP CRC")
        except zipfile.BadZipFile as exc: raise ValueError("ZIP format") from exc
        return "PASS_ZIP_CRC_ONLY"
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
def conflict_evidence(path,b,old_bytes,delta,flags):
    import difflib
    result={"decision":"KEEP_CANONICAL_PENDING_REVIEW" if old_bytes is not None else "KEEP_INERT_PENDING_REVIEW","runtimeAdmission":False}
    if old_bytes is None:
        result["reason"]="NO_BASELINE_OBJECT"
    else:
        result["reason"]="NO_PROVEN_SUPERSESSION_OR_ADMISSION"
        try:
            before=old_bytes.decode("utf-8").splitlines()
            after=b.decode("utf-8").splitlines()
            if max(len(before),len(after))<=10000:
                ops=difflib.SequenceMatcher(None,before,after,autojunk=True).get_opcodes()
                result["lineDelta"]={"added":sum(d-c for tag,a,e,c,d in ops if tag in ("insert","replace")),"removed":sum(e-a for tag,a,e,c,d in ops if tag in ("delete","replace"))}
            else: result["lineDeltaStatus"]="HOLD_RESOURCE_LIMIT"
        except UnicodeError: result["lineDeltaStatus"]="BINARY"
    if "SECURITY_BOUNDARY_REVIEW" in flags:
        result["securityReview"]="REQUIRED_NO_SECURITY_APPROVAL"
        patterns={"workflow_permissions":r"(?m)^\s*permissions:","pull_request_target":r"pull_request_target","write_permissions":r"(?m)^\s*[\w-]+:\s*write\b","security_definer":r"\bSECURITY\s+DEFINER\b","rls_disable":r"\bDISABLE\s+ROW\s+LEVEL\s+SECURITY\b","auth_bypass_marker":r"AUTH_DISABLED|AUTH_BYPASS|SKIP_AUTH","remote_database_marker":r"DATABASE_URL|SUPABASE_SERVICE_ROLE_KEY|PGHOST"}
        result["securityMarkers"]={}
        for name,pattern in patterns.items():
            prev=len(re.findall(pattern,old_bytes.decode("utf-8",errors="replace"),re.I)) if old_bytes is not None else 0
            curr=len(re.findall(pattern,b.decode("utf-8",errors="replace"),re.I))
            if prev or curr: result["securityMarkers"][name]={"baseline":prev,"candidate":curr}
    if "POTENTIALLY_BREAKING_CHANGE" in flags:
        result["compatibilityReview"]="REQUIRED_NO_COMPATIBILITY_APPROVAL"
        result["structuralDelta"]=delta
    # Final decision for wholesale replacement, not a claim of semantic equivalence.
    result["replacementDecision"]="REJECT_WHOLESALE_REPLACEMENT" if old_bytes is not None else "DENY_UNREVIEWED_RUNTIME_ADMISSION"
    result["canonicalRetention"]=old_bytes is not None
    result["futureSelectiveRecoveryAllowed"]=True
    result["functionalHomologation"]="NOT_PERFORMED"
    return result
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
    triage=load(head,"registers/governance/ce-historical-r01-r09-triage-20261206.v1.json")
    routing={(r["destination"],z["path"]):z["review"] for r in triage["routes"] for z in r["paths"]}
    if len(routing)!=1538: raise ValueError("triage coverage drift")
    i18n_schema=load(base,"contracts/cko-schemas/i18n.schema.json")
    i18n_locales={x["id"] for x in load(base,"registers/i18n/locale-register.v1.json")["locales"]}
    sources={}
    for x in mat["coverage"]: sources.setdefault(x["destination"],[]).append(x)
    manifest_index={}
    for x in manifest["entries"]:
        if x.get("runtime_admission") is False and x.get("release_eligible") is False:
            manifest_index.setdefault((x["destination"],x["source_git_blob_sha"]),set()).add(x["source_mode"])
    if len(q["rows"])!=1536 or len(sources)!=1536 or len(mat["coverage"])!=1538 or len({x["destination"] for x in q["rows"]})!=1536: raise ValueError("coverage drift")
    # Known historical credential: match bytes without ever emitting the value.
    incident_blob="b8822e87c83be13fb834714f53fb5a09d07588cd"
    incident_source=blob(incident_blob)
    secret_match=re.search(rb'PREVIEW_CLIENT_SECRET\s*=\s*["\']([0-9a-fA-F]{64})["\']',incident_source)
    if not secret_match: raise ValueError("known credential incident source changed")
    incident_value=secret_match.group(1)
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
            if incident_value in b:
                row["credentialIncident"]={"id":"CE-SEC-HIST-001","status":"HOLD_ROTATION_AND_SANITIZATION","runtimeAdmission":False,"archiveAdmission":False,"valueDisclosed":False}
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
                # Corrected derivatives are ephemeral, never written over historical blobs.
                if test=="HOLD_SQL_GRAMMAR_REVIEW" and sha in ("eb008e1b1f2e6106cff22b9f609cf3fefd115a55","7fe416914ef699639ccad1b02d8e6220b4ee8a0b"):
                    from pglast import parse_sql
                    original=b.decode("utf-8")
                    corrected=original
                    edits=[]
                    if sha=="eb008e1b1f2e6106cff22b9f609cf3fefd115a55":
                        if corrected.count("\nDO $\n")!=1: raise ValueError("unexpected opening SQL delimiter")
                        corrected=corrected.replace("\nDO $\n","\nDO "+chr(36)*2+"\n")
                        edits.append("opening dollar delimiter")
                    if corrected.count("\nEND $;\n")!=1: raise ValueError("unexpected closing SQL delimiter")
                    corrected=corrected.replace("\nEND $;\n","\nEND "+chr(36)*2+";\n")
                    edits.append("closing dollar delimiter")
                    if corrected==original or "\nDO $\n" in corrected or "\nEND $;\n" in corrected: raise ValueError("SQL derivative unchanged or malformed")
                    parse_sql(corrected)
                    successor="405d0346755aa41ef6856ff63f570bc1c97fcce0"
                    if corrected.encode("utf-8")!=blob(successor): raise ValueError("SQL successor mismatch")
                    row["paths"][-1]["sql_disposition"]={"decision":"SUPERSEDED_FOR_GRAMMAR_ONLY","successorBlob":successor,"exactBytes":True,"preserveOriginal":True,"runtimeAdmission":False}
                    row["paths"][-1]["corrected_derivative"]={"sourceBlob":sha,"sha256":hashlib.sha256(corrected.encode("utf-8")).hexdigest(),"edits":edits,"grammar":"PASS","sql":corrected,"executed":False,"runtimeAdmission":False}
                route=routing[(d,v["path"])]
                if not route.startswith("I18N"):
                    flags=[]
                    if test.startswith(("HOLD","FAIL")): flags.append("FORMAT_REVIEW")
                    if comparison=="DIVERGENT": flags.append("CANONICAL_CONFLICT")
                    if route=="ARCHIVE_ELIGIBILITY_REVIEW":
                        flags.extend(["RIGHTS_PRIVACY_REVIEW","RETENTION_AND_REFERENCES_REVIEW"])
                        if v["path"].endswith((".sql",".zip",".py",".mjs")): flags.append("INERT_EXECUTABLE_OR_ARCHIVE")
                    elif route=="FUNCTIONAL_NECESSITY_AND_SECURITY_REVIEW":
                        flags.extend(["RUNTIME_DEPENDENCY_REVIEW","ISOLATED_FUNCTIONAL_TEST_REQUIRED"])
                        if v["path"].startswith((".github/","migrations/")) or re.search(r"auth|security|role|gate|db|migrat",v["path"],re.I): flags.append("SECURITY_BOUNDARY_REVIEW")
                    elif route=="CONTRACT_OR_CONFIGURATION_REVIEW":
                        flags.append("CANONICAL_CONTRACT_OWNER_REVIEW")
                        if delta and any(delta.get(k,0) for k in ("keys_removed","type_changed","array_items_removed")): flags.append("POTENTIALLY_BREAKING_CHANGE")
                    else:
                        flags.append("PRESERVE_ORIGINAL_REQUIRE_CORRECTED_DERIVATIVE")
                    row["paths"][-1]["remaining_review"]={"route":route,"flags":flags,"decision":"HOLD","runtimeAdmission":False}
                    if any(k in flags for k in ("CANONICAL_CONFLICT","SECURITY_BOUNDARY_REVIEW","POTENTIALLY_BREAKING_CHANGE")):
                        baseline_bytes=cache.get(old[2]) if old and old[1]=="blob" else None
                        if old and old[1]=="blob" and baseline_bytes is None:
                            baseline_bytes=blob(old[2]); cache[old[2]]=baseline_bytes
                        row["paths"][-1]["conflict_evidence"]=conflict_evidence(v["path"],b,baseline_bytes,delta,flags)


                if v["path"].startswith("registers/i18n/incoming/") and v["path"].endswith(".json"):
                    try: row["paths"][-1]["i18n_review"]=i18n_review(v["path"],b,i18n_schema,i18n_locales,bt)
                    except (ValueError,KeyError,IndexError,TypeError): row["paths"][-1]["i18n_review"]={"status":"HOLD","issues":["INVALID_REVIEW_INPUT"]}
            row["integrity"]="PASS"
            if all(z["comparison"]=="EXACT_BLOB" for z in row["paths"]): row["disposition"]="EXACT_BASE_COPY_PENDING_GOVERNANCE"
        except (ValueError,KeyError,subprocess.CalledProcessError) as e:
            row["error_type"]=type(e).__name__
            if isinstance(e,ValueError): row["error_reason"]=str(e)
            print(json.dumps({"integrity":"FAIL","destination":d,"mode":row.get("destination_mode"),"reason":row.get("error_reason",row["error_type"])}),file=sys.stderr)
        rows.append(row)
    checks=Counter(z["isolated_check"] for r in rows for z in r["paths"])
    comparisons=Counter(z["comparison"] for r in rows for z in r["paths"])
    i18n_results=[z["i18n_review"] for r in rows for z in r["paths"] if "i18n_review" in z]
    i18n_summary={"total":len(i18n_results),"contractFields":dict(Counter(x.get("contractFields","ERROR") for x in i18n_results)),"issues":dict(Counter(i for x in i18n_results for i in x["issues"])),"missingProvenanceRecords":sum(bool(x.get("missingBaselineProvenance")) for x in i18n_results)}
    remaining=[z["remaining_review"] for r in rows for z in r["paths"] if "remaining_review" in z]
    if len(remaining)!=389: raise ValueError("remaining reference coverage drift")
    remaining_summary={"total":len(remaining),"routes":dict(Counter(x["route"] for x in remaining)),"flags":dict(Counter(f for x in remaining for f in x["flags"])),"admitted":0}
    conflict_rows=[z["conflict_evidence"] for r in rows for z in r["paths"] if "conflict_evidence" in z]
    conflict_summary={"totalUniqueReferences":len(conflict_rows),"decisions":dict(Counter(x["decision"] for x in conflict_rows)),"securityReviewRequired":sum("securityReview" in x for x in conflict_rows),"compatibilityReviewRequired":sum("compatibilityReview" in x for x in conflict_rows),"runtimeAdmitted":0}
    replacement_decisions=Counter(x["replacementDecision"] for x in conflict_rows)
    if len(conflict_rows)!=247 or replacement_decisions["REJECT_WHOLESALE_REPLACEMENT"]!=243 or replacement_decisions["DENY_UNREVIEWED_RUNTIME_ADMISSION"]!=4: raise ValueError("replacement decision coverage drift")
    sql_supersessions=[z["sql_disposition"] for r in rows for z in r["paths"] if "sql_disposition" in z]
    if len(sql_supersessions)!=2: raise ValueError("SQL successor coverage drift")
    incident_rows=[r for r in rows if "credentialIncident" in r]
    if not incident_rows: raise ValueError("known credential incident missing from recovered set")
    report={"credentialIncident":{"id":"CE-SEC-HIST-001","affectedUniqueCandidates":len(incident_rows),"rotationVerified":False,"archiveAdmission":False,"status":"HOLD"},"replacementDecisions":dict(replacement_decisions),"sqlSupersessions":sql_supersessions,"conflictEvidence":conflict_summary,"remainingReview":remaining_summary,"i18n":i18n_summary,"checks":dict(checks),"comparisons":dict(comparisons),"schema":"ce.b05.real-content.v1","head":head,"base":base,"total":len(rows),"integrity":dict(Counter(r["integrity"] for r in rows)),"dispositions":dict(Counter(r["disposition"] for r in rows)),"runtimeAdmission":False,"releaseEligible":False,"functionalExecution":"NOT_EXECUTED_UNTRUSTED_CANDIDATES","rows":rows}
    out=pathlib.Path(args.output)
    if out.exists(): raise FileExistsError(out)
    serialized=json.dumps(report,ensure_ascii=True,indent=2)+"\n"
    if incident_value in serialized.encode("utf-8"): raise ValueError("credential disclosure prevented")
    out.write_text(serialized,encoding="utf-8")
    print(json.dumps({k:v for k,v in report.items() if k!="rows"}))
    return int(any(r["integrity"]!="PASS" or any(z["isolated_check"]=="FAIL_STATIC_FORMAT" for z in r["paths"]) for r in rows) or args.require_admission)
if __name__=="__main__": sys.exit(main())

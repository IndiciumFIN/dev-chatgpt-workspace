#!/usr/bin/env python3
"""R03-R07: reconstruct and verify pinned metadata, queue recovery; never admit source content."""
import argparse
import collections
import hashlib
import json
import pathlib
import re
import subprocess
import sys
import tempfile

SHA = re.compile(r"^[0-9a-f]{40}$")
HOLD = "HOLD_REVIEW_NOT_ADMITTED"

def require(ok, message):
    if not ok:
        raise ValueError(message)

def load(path):
    return json.loads(path.read_text(encoding="utf-8"))

def dump(path, obj):
    path.write_text(json.dumps(obj, ensure_ascii=True, separators=(",", ":"))+"\n", encoding="utf-8")

def git(repo, *args, check=True):
    result = subprocess.run(["git","-C",str(repo),*args], capture_output=True)
    if check and result.returncode:
        raise ValueError("git "+args[0]+" failed ("+str(result.returncode)+")")
    return result

def tree(repo, sha, fetch_missing):
    require(bool(SHA.fullmatch(sha)), "Invalid pinned commit")
    if git(repo,"cat-file","-e",sha+"^{commit}",check=False).returncode:
        require(fetch_missing, "Pinned commit unavailable: "+sha)
        git(repo,"fetch","--no-tags","origin",sha)
    require(git(repo,"rev-parse",sha+"^{commit}").stdout.decode().strip()==sha,"Pin mismatch")
    entries={}
    for line in git(repo,"ls-tree","-r","-z",sha).stdout.split(b"\0"):
        if not line:
            continue
        meta,path=line.split(b"\t",1)
        mode,kind,blob=meta.decode("ascii").split()
        if kind=="blob":
            entries[path.decode("utf-8","surrogateescape")]=(blob,mode)
    return entries

def verify_blob_bytes(repo, blobs):
    """Read original Git objects in bounded chunks; emit only digests and sizes."""
    result={}
    with subprocess.Popen(["git","-C",str(repo),"cat-file","--batch"],
                          stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL) as proc:
        try:
            for blob in sorted(set(blobs)):
                require(bool(SHA.fullmatch(blob)),"Invalid blob pin")
                proc.stdin.write((blob+"\n").encode("ascii"))
                proc.stdin.flush()
                header=proc.stdout.readline().decode("ascii").strip().split()
                require(len(header)==3 and header[0]==blob and header[1]=="blob","Missing or invalid blob object")
                size=int(header[2])
                require(size>=0,"Invalid blob size")
                git_hash=hashlib.sha1(("blob "+str(size)+"\0").encode("ascii"))
                digest=hashlib.sha256()
                left=size
                while left:
                    chunk=proc.stdout.read(min(left,1024*1024))
                    require(bool(chunk),"Truncated blob object")
                    git_hash.update(chunk)
                    digest.update(chunk)
                    left-=len(chunk)
                require(proc.stdout.read(1)==b"\n","Invalid blob framing")
                require(git_hash.hexdigest()==blob,"Git blob byte digest mismatch")
                result[blob]=dict(size=size,sha256=digest.hexdigest())
            proc.stdin.close()
            require(proc.wait()==0,"Git batch read failed")
        finally:
            if proc.poll() is None:
                proc.kill()
                proc.wait()
    return result

def archived(path):
    return path.startswith(("_archive/","_quarantine/"))

def classify(path, blob, mode, baseline, by_blob):
    key=(blob,mode)
    if baseline.get(path)==key:
        return "EXACT_BASELINE"
    alternate=by_blob.get(key,())
    if any(not archived(p) for p in alternate):
        return "CONTENT_OTHER_ACTIVE_PATH"
    if alternate:
        return "CONTENT_ARCHIVE_OR_QUARANTINE"
    return "PATH_DIVERGENT_UNPRESERVED" if path in baseline else "PATH_ABSENT_UNPRESERVED"

def route(path, mode):
    p=path.lower()
    parts=p.split("/")
    name=parts[-1]
    if mode not in ("100644","100755") or name.startswith(".env") or any(x in p for x in ("secret","credential","private-key","security","auth","privacy")):
        return "SECURITY_REVIEW"
    if p.startswith(".github/") or "/.github/" in p or name in ("package.json","package-lock.json","pnpm-lock.yaml","yarn.lock"):
        return "CI_SUPPLY_CHAIN_REVIEW"
    if name.endswith(".sql") or "migration" in p or "supabase" in parts:
        return "SQL_ISOLATED_REVIEW"
    if any(x in p for x in ("clinical","clinica","clínica","calculator","calculadora","braden","glasgow","apgar","insulin","heparin","nanda","dosage","medication","medicamento","meem","aldrete","silverman","news2","gotejamento","sofa","morse","ckp/","protocol")):
        return "CLINICAL_CANDIDATE_REVIEW"
    if any(x in parts for x in ("node_modules","dist","build",".next","coverage","vendor")):
        return "GENERATED_OR_VENDOR_REVIEW"
    if archived(path) or p.startswith(("audit/","audit-evidence/","intake/")):
        return "HISTORICAL_EVIDENCE_REVIEW"
    return "FUNCTIONAL_OR_RIGHTS_REVIEW"

def classify_live_ref(pin, observed, ref_present, commit_present, pin_ancestor_of_observed, observed_ancestor_of_main):
    """Keep membership on the pinned SHA. A moved ref is acceptable only when that pin and the new tip are both already in main."""
    if not ref_present:
        require(commit_present, "pinned source commit absent")
        return "RETAINED_ABSENT_REF"
    if observed == pin:
        return "PIN_MATCH"
    if pin_ancestor_of_observed and observed_ancestor_of_main:
        return "CONTAINED_IN_MAIN"
    return "UNMERGED_DRIFT"

def self_test():
    a=("a"*40,"100644")
    b=("b"*40,"100644")
    baseline={"src/a":a,"_archive/b":b,"src/old":b}
    index={a:["src/a"],b:["_archive/b","src/old"]}
    require(classify("src/a",*a,baseline,index)=="EXACT_BASELINE","exact")
    require(classify("src/b",*b,baseline,index)=="CONTENT_OTHER_ACTIVE_PATH","alias")
    require(classify("src/b",*b,{"_archive/b":b},{b:["_archive/b"]})=="CONTENT_ARCHIVE_OR_QUARANTINE","archive")
    require(classify("src/a","c"*40,"100644",baseline,index)=="PATH_DIVERGENT_UNPRESERVED","divergent")
    require(classify("src/new","c"*40,"100644",baseline,index)=="PATH_ABSENT_UNPRESERVED","absent")
    require(classify("src/a",a[0],"100755",baseline,index)=="PATH_DIVERGENT_UNPRESERVED","mode")
    require(route("src/clinical/glasgow.ts","100644")=="CLINICAL_CANDIDATE_REVIEW","clinical")
    require(route("supabase/migrations/001.sql","100644")=="SQL_ISOLATED_REVIEW","sql")
    require(route(".env","100644")=="SECURITY_REVIEW","secret")
    require(route("link","120000")=="SECURITY_REVIEW","symlink")
    require(route(".github/workflows/test.yml","100644")=="CI_SUPPLY_CHAIN_REVIEW","ci")
    require(route("_archive/docs/a.md","100644")=="HISTORICAL_EVIDENCE_REVIEW","archive route")
    require(classify_live_ref("p","p",True,True,False,False)=="PIN_MATCH","pin")
    require(classify_live_ref("p",None,False,True,False,False)=="RETAINED_ABSENT_REF","retained")
    require(classify_live_ref("p","n",True,True,True,True)=="CONTAINED_IN_MAIN","contained")
    require(classify_live_ref("p","n",True,True,True,False)=="UNMERGED_DRIFT","unmerged")
    try:
        classify_live_ref("p",None,False,False,False,False)
    except ValueError as exc:
        require(str(exc)=="pinned source commit absent","lost pin")
    else:
        require(False,"lost pin must fail")

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--repo",type=pathlib.Path,default=pathlib.Path.cwd())
    ap.add_argument("--out",type=pathlib.Path,required=True)
    ap.add_argument("--fetch-missing",action="store_true")
    ap.add_argument("--main-ref",default=None,help="Optional live main ref; mismatch fails closed")
    args=ap.parse_args()
    self_test()
    repo=args.repo.resolve()
    out=args.out.resolve()
    require(out!=repo and repo not in out.parents,"Output must be outside checkout")
    require(not out.exists(),"Output already exists")
    original=repo/"audit/ce-l02b-20261206"
    evidence=load(original/"refresh-readback-20261213.json")
    out.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".ce-recovery-",dir=out.parent) as tmp:
        stage=pathlib.Path(tmp)/"batch"
        stage.mkdir()
        snapshot=stage/"snapshot"
        subprocess.run([sys.executable,str(repo/"scripts/ce-l02b-refresh-snapshot.py"),"--repo",str(repo),"--out",str(snapshot)],check=True)
        manifest=load(snapshot/"global-manifest.json")
        baseline_sha=manifest["baseline"]
        require(baseline_sha==evidence["baseline"],"Baseline evidence mismatch")
        live_main=None
        if args.main_ref:
            live_main=git(repo,"rev-parse",args.main_ref+"^{commit}").stdout.decode().strip()
            if live_main!=baseline_sha:
                require(git(repo,"merge-base","--is-ancestor",baseline_sha,live_main,check=False).returncode==0,"Live main drift; rebuild inventory first")
        baseline=tree(repo,baseline_sha,args.fetch_missing)
        index=collections.defaultdict(list)
        for path,key in baseline.items():
            index[key].append(path)
        rows=[]
        for shard in manifest["shards"]:
            file=snapshot/shard["name"]
            require(hashlib.sha256(file.read_bytes()).hexdigest()==shard["sha256"],"Shard checksum mismatch")
            part=load(file)
            require(part["baseline"]==baseline_sha and len(part["rows"])==shard["count"],"Shard count/baseline mismatch")
            rows.extend(part["rows"])
        require(len(rows)==manifest["summary"]["unique"]==len({tuple(r[:3]) for r in rows}),"Duplicate or incomplete tuple inventory")
        sources=dict(manifest["sources"])
        require(len(sources)==manifest["summary"]["sourceCount"],"Duplicate source PR")
        # Preserve the previously materialized snapshot; apply an explicitly pinned overlay only to live recovery queues.
        overlay=load(original/"live-overlay-20261213-0342.json")
        require(overlay["baseline"]==baseline_sha and overlay["source_count"]==len(sources),"Overlay scope mismatch")
        require({x["pr"]:x["previous_head"] for x in overlay["sources"]}==sources,"Overlay previous source map mismatch")
        live={x["pr"]:x["current_head"] for x in overlay["sources"]}
        require(len(live)==len(sources) and set(live)==set(sources),"Overlay source coverage")
        unmerged=[]
        contained=[]
        retained=[]
        if args.main_ref:
            for x in overlay["sources"]:
                remote="refs/remotes/origin/"+x["branch"]
                found=git(repo,"rev-parse",remote+"^{commit}",check=False)
                pin=x["current_head"]
                if found.returncode==0:
                    observed=found.stdout.decode().strip()
                    pin_before=observed==pin or git(repo,"merge-base","--is-ancestor",pin,observed,check=False).returncode==0
                    in_main=git(repo,"merge-base","--is-ancestor",observed,live_main,check=False).returncode==0
                    kind=classify_live_ref(pin,observed,True,True,pin_before,in_main)
                else:
                    present=git(repo,"cat-file","-e",pin+"^{commit}",check=False).returncode==0
                    kind=classify_live_ref(pin,None,False,present,False,False)
                if kind=="UNMERGED_DRIFT":
                    unmerged.append(x["pr"])
                elif kind=="CONTAINED_IN_MAIN":
                    contained.append(x["pr"])
                elif kind=="RETAINED_ABSENT_REF":
                    retained.append(x["pr"])
            print(json.dumps(dict(contained_in_main=contained,retained_absent_ref=retained,unmerged_drift=unmerged),separators=(",",":")))
            require(not unmerged,"Live source drift PR "+",".join(str(n) for n in unmerged))
        pr=overlay["changed_pr"]
        require([n for n in sources if sources[n]!=live[n]]==[pr],"Unexpected overlay drift")
        require(sources[pr]==overlay["old_head"] and live[pr]==overlay["current_head"],"Overlay pin mismatch")
        prev_tree=tree(repo,sources[pr],args.fetch_missing)
        live_tree=tree(repo,live[pr],args.fetch_missing)
        changed={k for k in prev_tree.keys()|live_tree.keys() if prev_tree.get(k)!=live_tree.get(k)}
        require(changed=={x["path"] for x in overlay["replacements"]},"Unexpected tree changes in overlay")
        known={tuple(r[:3]) for r in rows}
        for x in overlay["replacements"]:
            path=x["path"]
            old_key=(path,x["old_blob"],x["mode"])
            new_key=(path,x["new_blob"],x["mode"])
            require(prev_tree.get(path)==old_key[1:] and live_tree.get(path)==new_key[1:],"Overlay tree tuple mismatch")
            found=[r for r in rows if tuple(r[:3])==old_key]
            require(len(found)==1 and found[0][4]==[pr] and found[0][3]==["UNREVIEWED"],"Overlay membership mismatch")
            require(new_key not in known and not any(r[1:3]==list(new_key[1:]) for r in rows),"Overlay would change dedup counts")
            require(not any(r[1:3]==list(old_key[1:]) and tuple(r[:3])!=old_key for r in rows),"Overlay old blob shared")
            found[0][1]=x["new_blob"]
            known.remove(old_key)
            known.add(new_key)
        require(manifest["summary"]==overlay["expected_summary"],"Overlay summary mismatch")
        sources=live
        rows.sort(key=lambda r:tuple(r[:3]))
        live_dir=stage/"live-overlay"
        live_dir.mkdir()
        shards=[]
        for i,start in enumerate(range(0,len(rows),5000),1):
            name=f"global-{i:02}.json"
            part=rows[start:start+5000]
            dump(live_dir/name,dict(baseline=baseline_sha,columns=manifest["columns"],rows=part))
            shards.append(dict(name=name,count=len(part),sha256=hashlib.sha256((live_dir/name).read_bytes()).hexdigest()))
        dump(live_dir/"global-manifest.json",dict(baseline=baseline_sha,protocol=overlay["protocol"],sources=overlay["sources"],summary=manifest["summary"],shards=shards,status=overlay["status"]))
        by_pr=collections.defaultdict(list)
        stats=collections.Counter()
        queues=collections.defaultdict(list)
        for path,blob,mode,states,prs in rows:
            require(bool(SHA.fullmatch(blob)) and bool(prs) and all(pr in sources for pr in prs),"Invalid source membership")
            status=classify(path,blob,mode,baseline,index)
            stats[status]+=1
            for pr in prs:
                by_pr[pr].append((path,blob,mode))
            if status in ("PATH_ABSENT_UNPRESERVED","PATH_DIVERGENT_UNPRESERVED"):
                category=route(path,mode)
                queues[category].append(dict(path=path,blob=blob,mode=mode,source_states=states,source_prs=prs,structural_status=status,decision=HOLD,admitted=False))
        require(dict(stats)==evidence["structural_triage"],"Structural triage differs from previous independent readback")
        ancestry=[]
        verified=0
        mismatches=[]
        for pr,sha in sorted(sources.items()):
            entries=tree(repo,sha,args.fetch_missing)
            for path,blob,mode in by_pr[pr]:
                if entries.get(path)!=(blob,mode):
                    mismatches.append(dict(pr=pr,path=path,expected=[blob,mode],observed=entries.get(path)))
                else:
                    verified+=1
            common=git(repo,"merge-base",baseline_sha,sha,check=False)
            require(common.returncode in (0,1),"Merge base command failed")
            forward=git(repo,"merge-base","--is-ancestor",baseline_sha,sha,check=False)
            reverse=git(repo,"merge-base","--is-ancestor",sha,baseline_sha,check=False)
            require(forward.returncode in (0,1) and reverse.returncode in (0,1),"Ancestry command failed")
            ancestry.append(dict(pr=pr,source_sha=sha,merge_base=common.stdout.decode().strip() or None,baseline_is_ancestor=forward.returncode==0,source_is_ancestor=reverse.returncode==0))
        require(verified+len(mismatches)==sum(map(len,by_pr.values())),"Membership accounting failure")
        for category,items in sorted(queues.items()):
            dump(stage/(category.lower()+".json"),dict(category=category,count=len(items),decision=HOLD,rows=items))
        require(sum(map(len,queues.values()))==stats["PATH_ABSENT_UNPRESERVED"]+stats["PATH_DIVERGENT_UNPRESERVED"],"Queue coverage failure")
        report=dict(protocol="CE.L02B.RECOVERY.BATCH.v1",baseline=baseline_sha,summary=manifest["summary"],structural_triage=dict(stats),
            source_memberships_verified=verified,source_membership_mismatch_count=len(mismatches),source_ancestry=ancestry,live_overlay_applied=True,live_source_count=len(sources),
            no_common_ancestor_count=sum(r["merge_base"] is None for r in ancestry),
            recovery_queues={k:len(v) for k,v in sorted(queues.items())},
            status="HOLD_SOURCE_MISMATCH" if mismatches else "METADATA_VERIFIED_HOLD_SEMANTIC_RIGHTS_CLINICAL_REVIEW",
            live_ref_classification=dict(contained_in_main=contained,retained_absent_ref=retained,unmerged_drift=unmerged),
            controls=dict(source_content_written=False,clinical_approval=False,semantic_approval=False,merge=False,deploy=False,production=False))
        # Reconcile baseline queues against the actual integration checkout, without admitting content.
        candidate_sha=git(repo,"rev-parse","HEAD^{commit}").stdout.decode().strip()
        candidate=tree(repo,candidate_sha,False)
        candidate_index=collections.defaultdict(list)
        for path,key in candidate.items():
            candidate_index[key].append(path)
        readback=collections.Counter()
        by_category={}
        remaining=collections.defaultdict(list)
        for category,items in sorted(queues.items()):
            counts=collections.Counter()
            for item in items:
                state=classify(item["path"],item["blob"],item["mode"],candidate,candidate_index)
                counts[state]+=1
                readback[state]+=1
                if state in ("PATH_ABSENT_UNPRESERVED","PATH_DIVERGENT_UNPRESERVED"):
                    remaining[category].append(dict(item,candidate_status=state))
            require(sum(counts.values())==len(items),"Candidate category accounting mismatch")
            by_category[category]=dict(counts)
        require(sum(readback.values())==sum(map(len,queues.values())),"Candidate readback coverage mismatch")
        # Verify the explicit Career pack destinations, including mode, independently of alias classification.
        pack=load(original/"career-recovery-pack-20261213.json")
        pack_rows=pack["recovered"]+pack["schemas"]
        require(len(pack_rows)==34 and len({r["destination"] for r in pack_rows})==34,"Career pack scope mismatch")
        for item in pack_rows:
            require(candidate.get(item["destination"])==(item["blob"],item["mode"]),"Career destination blob/mode mismatch")
        report["candidate_tree_readback"]=dict(checkout_sha=candidate_sha,counts=dict(readback),by_category=by_category,
            career_blob_mode_verified=len(pack_rows),scope="STRUCTURAL_ONLY_HOLD_NO_ADMISSION")
        require(sum(map(len,remaining.values()))==readback["PATH_ABSENT_UNPRESERVED"]+readback["PATH_DIVERGENT_UNPRESERVED"],"Remaining queue coverage mismatch")
        for category,items in sorted(remaining.items()):
            dump(stage/("remaining-"+category.lower()+".json"),dict(category=category,checkout_sha=candidate_sha,count=len(items),decision=HOLD,rows=items))
        # Historical recovery preflight: no checkout of source files, content export or approval.
        require(not mismatches,"Source membership mismatch before historical preflight")
        historical=remaining.get("HISTORICAL_EVIDENCE_REVIEW",[])
        checked=verify_blob_bytes(repo,[r["blob"] for r in historical])
        historical_rows=[dict(r,byte_size=checked[r["blob"]]["size"],content_sha256=checked[r["blob"]]["sha256"],
                              object_verified=True,publication_approved=False) for r in historical]
        require(len(historical_rows)==len(historical),"Historical preflight coverage mismatch")
        report["historical_recovery_preflight"]=dict(records=len(historical_rows),unique_blobs=len(checked),
            unique_bytes=sum(r["size"] for r in checked.values()),source_content_exported=False,
            state="VERIFIED_OBJECTS_HOLD_RIGHTS_SECURITY_REVIEW")
        dump(stage/"historical-recovery-preflight.json",dict(checkout_sha=candidate_sha,
            summary=report["historical_recovery_preflight"],rows=historical_rows))
        # Verify every remaining category using one deduplicated object stream.
        # Historical objects were checked above; reuse their digests.
        all_items=[r for items in remaining.values() for r in items]
        all_blobs={r["blob"] for r in all_items}
        verified_objects=dict(checked)
        verified_objects.update(verify_blob_bytes(repo,all_blobs-set(verified_objects)))
        require(set(verified_objects)==all_blobs,"Residual object coverage mismatch")
        category_receipts={}
        for category,items in sorted(remaining.items()):
            blobs={r["blob"] for r in items}
            receipt_rows=[dict(r,byte_size=verified_objects[r["blob"]]["size"],
                content_sha256=verified_objects[r["blob"]]["sha256"],
                object_verified=True,publication_approved=False) for r in items]
            category_receipts[category]=dict(records=len(items),unique_blobs=len(blobs),
                unique_bytes=sum(verified_objects[b]["size"] for b in blobs))
            dump(stage/("preflight-"+category.lower()+".json"),dict(checkout_sha=candidate_sha,
                summary=category_receipts[category],decision=HOLD,rows=receipt_rows))
        require(sum(x["records"] for x in category_receipts.values())==len(all_items),"Preflight category mismatch")
        report["global_recovery_preflight"]=dict(records=len(all_items),unique_blobs=len(all_blobs),
            unique_bytes=sum(x["size"] for x in verified_objects.values()),categories=category_receipts,
            source_content_exported=False,state="VERIFIED_OBJECTS_HOLD_SPECIALIST_REVIEW")
        dump(stage/"global-recovery-preflight.json",report["global_recovery_preflight"])
        # Build an explicit admission ledger without granting approval by inference.
        # A verified object is not necessarily safe or licensed for republication.
        review_routes={
            "HISTORICAL_EVIDENCE_REVIEW":["SECURITY","RIGHTS","HISTORICAL_PROVENANCE"],
            "FUNCTIONAL_OR_RIGHTS_REVIEW":["SECURITY","RIGHTS","FUNCTIONAL"],
            "CLINICAL_CANDIDATE_REVIEW":["SECURITY","RIGHTS","CLINICAL"],
            "SECURITY_REVIEW":["INDEPENDENT_SECURITY","RIGHTS"],
            "SQL_ISOLATED_REVIEW":["SECURITY","RIGHTS","ISOLATED_SQL","RLS"],
            "CI_SUPPLY_CHAIN_REVIEW":["SECURITY","RIGHTS","SUPPLY_CHAIN"],
            "GENERATED_OR_VENDOR_REVIEW":["SECURITY","RIGHTS","REPRODUCIBILITY"],
        }
        ledger=[]
        seen=set()
        for category,items in sorted(remaining.items()):
            require(category in review_routes,"Missing specialist review route")
            for item in items:
                identity=(item["path"],item["blob"],item["mode"])
                require(identity not in seen,"Duplicate recovery admission identity")
                seen.add(identity)
                key=hashlib.sha256(json.dumps(identity,ensure_ascii=True,separators=(",",":")).encode("ascii")).hexdigest()
                ledger.append(dict(id=key,category=category,path=item["path"],blob=item["blob"],
                    mode=item["mode"],source_prs=item["source_prs"],source_states=item["source_states"],
                    source_pins=[dict(pr=pr,sha=sources[pr]) for pr in item["source_prs"]],
                    required_reviews=review_routes[category],approvals=[],object_verified=True,
                    content_sha256=verified_objects[item["blob"]]["sha256"],
                    decision="HOLD_REVIEW_REQUIRED",publication_approved=False,materialized=False))
        require(len(ledger)==len(all_items)==len({r["id"] for r in ledger}),"Admission ledger accounting mismatch")
        require(all(not r["approvals"] and not r["publication_approved"] for r in ledger),"Unexpected approval")
        report["recovery_admission_plan"]=dict(records=len(ledger),eligible=0,
            awaiting_review=len(ledger),source_content_exported=False,state="HOLD_EXPLICIT_APPROVAL_REQUIRED")
        # Reuse the canonical eight-wave validator; preliminary findings never grant approval.
        reuse=json.loads(subprocess.check_output(["node",str(repo/"scripts/ce-w2-5-p0-evidence-reuse.mjs")],cwd=repo))
        require(reuse["state"]=="PRELIMINARY_STATIC_ONLY_NO_ADMISSION" and reuse["independent_approvals"]==0
                and reuse["final_semantic_dispositions"]==0 and reuse["merge_authorized"] is False,"Unexpected review authority")
        waves=("first","second","third","fourth","fifth","sixth","seventh","eighth")
        evidence_index=collections.defaultdict(list)
        registrations=0
        for wave in waves:
            doc_path="registers/governance/ce-w2-5-p0-"+wave+"wave-review-20261121.v1.json"
            doc=load(repo/doc_path)
            source_sha=doc["source_commit_sha"]
            require(bool(SHA.fullmatch(source_sha)),"Invalid review source pin")
            source_tree=tree(repo,source_sha,args.fetch_missing)
            for entry in doc["records"]:
                source_path=entry["path"]
                blob=entry["source_blob_sha"]
                actual=source_tree.get(source_path)
                require(actual is not None and actual[0]==blob,"Review source tuple mismatch")
                require((entry.get("status") or entry.get("approval_status"))=="HOLD_INDEPENDENT_REVIEW","Unexpected preliminary disposition")
                reviewed_baseline=entry.get("historical_main_blob_sha") or entry.get("canonical_blob_sha")
                evidence_index[(source_path,blob,actual[1])].append(dict(document=doc_path,source_sha=source_sha,
                    reviewed_baseline_blob=reviewed_baseline,provisional_decision=entry["provisional_decision"]))
                registrations+=1
        require(registrations==reuse["direct_review_registrations"],"Preliminary registration coverage mismatch")
        matches=[]
        baseline_conflicts=0
        for item in ledger:
            key=(item["path"],item["blob"],item["mode"])
            current_baseline=baseline.get(item["path"])
            current_blob=current_baseline[0] if current_baseline else None
            pins={p["sha"] for p in item["source_pins"]}
            for evidence in evidence_index.get(key,[]):
                if evidence["source_sha"] not in pins:
                    continue
                if evidence["reviewed_baseline_blob"]!=current_blob:
                    baseline_conflicts+=1
                    continue
                matches.append(dict(candidate_id=item["id"],category=item["category"],**evidence,
                    state="PRELIMINARY_ONLY_HOLD",approval_granted=False))
        report["preliminary_review_reuse"]=dict(waves=len(waves),registrations=registrations,
            matched_candidates=len({m["candidate_id"] for m in matches}),matched_evidence=len(matches),
            baseline_conflicts=baseline_conflicts,approvals_granted=0)
        dump(stage/"preliminary-review-reuse.json",dict(summary=report["preliminary_review_reuse"],rows=matches))
        dump(stage/"recovery-admission-ledger.json",dict(protocol="CE.L02B.ADMISSION.LEDGER.v1",
            checkout_sha=candidate_sha,baseline=baseline_sha,summary=report["recovery_admission_plan"],rows=ledger))

        dump(stage/"candidate-tree-readback.json",report["candidate_tree_readback"])
        dump(stage/"report.json",report)
        dump(stage/"source-membership-mismatches.json",mismatches)
        require(not out.exists(),"Output appeared")
        stage.rename(out)
    print(json.dumps({k:v for k,v in report.items() if k!="source_ancestry"},ensure_ascii=True))
    return 1 if mismatches else 0

if __name__=="__main__":
    raise SystemExit(main())

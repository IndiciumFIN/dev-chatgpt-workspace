"""Read-only batch retirement preflight. Never deletes or authorizes refs."""
import json, os, subprocess, urllib.request, urllib.parse
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
def git(*args):
    return subprocess.check_output(["git", *args], text=True).strip()
def api_pages(path):
    rows = []
    for page in range(1, 101):
        req = urllib.request.Request("https://api.github.com/repos/" + os.environ["GITHUB_REPOSITORY"] + "/" + path + ("&" if "?" in path else "?") + "per_page=100&page=" + str(page), headers={"Authorization":"Bearer "+os.environ["GH_TOKEN"],"Accept":"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"})
        with urllib.request.urlopen(req, timeout=30) as response:
            items=json.load(response)
        if not isinstance(items,list): raise ValueError("Unexpected API response")
        rows.extend(items)
        if len(items)<100: return rows
    raise ValueError("Pagination limit reached")
def snapshot():
    branches=api_pages("branches")
    prs=api_pages("pulls?state=open")
    return ({b["name"]:(b["commit"]["sha"],b["protected"]) for b in branches}, sorted((p["number"],p["head"]["ref"],p["base"]["ref"]) for p in prs))
def main():
    census=json.loads(Path("registers/governance/ce-branch-closure-census-20261205.v1.json").read_text())
    refs, prs=snapshot()
    canonical=refs["main"][0]
    candidates=[r for r in census["rows"] if r["disposition"]=="CANDIDATE_ANCESTRY_ONLY"]
    assert len(candidates)==35 and len({r["branch"] for r in candidates})==35
    assert canonical==git("rev-parse","refs/remotes/origin/main"), "Remote main drift"
    files=[p for p in git("ls-tree","-r","--name-only",canonical).splitlines() if p.startswith(".github/workflows/") or p in ("package.json","vercel.json",".vercelignore")]
    config={p:git("show",canonical+":"+p) for p in files}
    def check(row):
        name=row["branch"]; expected=row["observed_ref_sha"]
        assert name!="main" and not name.startswith("wutrib/")
        observed=refs.get(name)
        reasons=[]
        if observed!=(expected,False): reasons.append("REF_DRIFT_MISSING_OR_PROTECTED")
        if observed and subprocess.run(["git","merge-base","--is-ancestor",observed[0],canonical],capture_output=True).returncode!=0: reasons.append("ANCESTRY_NOT_PROVEN")
        deps=[n for n,h,b in prs if name in (h,b)]
        matches=[p for p,v in config.items() if name in v]
        if deps: reasons.append("OPEN_PR_DEPENDENCY")
        if matches: reasons.append("EXPLICIT_CONFIG_REFERENCE")
        return {"branch":name,"expected_sha":expected,"observed_sha":observed[0] if observed else None,"open_pr_dependencies":deps,"config_references":matches,"internal_blockers":reasons,"internal_preflight_pass":not reasons,"external_dependencies_review":"PENDING","retirement_authorized":False,"retired":False}
    with ThreadPoolExecutor(max_workers=4) as pool: rows=list(pool.map(check,candidates))
    stable=snapshot()==(refs,prs)
    if not stable:
        for row in rows:
            row["internal_preflight_pass"]=False
            row["internal_blockers"].append("LIVE_CENSUS_DRIFT")
    report={"protocol":"CE.BRANCH.RETIREMENT.PREFLIGHT.v1","canonical_sha":canonical,"stable_snapshot":stable,"configuration_files_checked":len(files),"candidates":len(rows),"internal_pass":sum(r["internal_preflight_pass"] for r in rows),"retirement_authorized":0,"retired":0,"rows":rows}
    Path(os.environ["RUNNER_TEMP"],"ce-retirement-preflight.json").write_text(json.dumps(report,indent=2)+"\n")
    print("Internal preflight:",report["internal_pass"],"/",len(rows),"; no deletion authorized")
    assert stable, "Census changed during preflight"
if __name__=="__main__": main()

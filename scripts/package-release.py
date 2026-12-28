"""Build fresh, reproducible public archives from a clean checkout and verified dist."""
import argparse
from gzip import GzipFile
from io import BytesIO
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tarfile

ROOT = Path(__file__).resolve().parents[1]


def command(*args):
    return subprocess.check_output(args, cwd=ROOT, text=True, encoding="utf-8").strip()


def archive(dest, inputs, epoch, *, inventory=False):
    if len({n for n,_ in inputs}) != len(inputs):
        raise ValueError("Duplicate archive path")
    with dest.open("xb") as output, GzipFile(fileobj=output, filename="", mode="wb", mtime=0) as gz:
        with tarfile.open(fileobj=gz, mode="w|") as tar:
            items = []
            for name,path in sorted(inputs):
                info = tarfile.TarInfo(name)
                info.size = path.stat().st_size
                info.mtime = epoch
                with path.open("rb") as f:
                    tar.addfile(info, f)
                if inventory:
                    items.append(f"{hashlib.sha256(path.read_bytes()).hexdigest()}  {name}\n")
            if inventory:
                content = "".join(items).encode()
                info = tarfile.TarInfo("SHA256SUMS.txt")
                info.size, info.mtime = len(content), epoch
                tar.addfile(info, BytesIO(content))


def data_inputs(public):
    data = [("data/"+p.name,p) for p in (public/"data").glob("*.json")]
    data += [("schemas/"+p.name,p) for p in (ROOT/"data/schemas").glob("*.json")]
    data += [('api/v1/'+p.name,p) for p in (public/'api/v1').iterdir()]
    data += [('morphology/'+name,ROOT/'data/morphology'/name)
             for name in ('character-matrix.json','odontraits.json','pollinators.json','scientia-keys.json',
                          'knowledge.json','museum.json','plates.json','visual-index.json','ecology-context.json',
                          'family-evidence.json')]
    data += [('plates/'+p.name,p) for p in (public/'plates').glob('*.webp')]
    data += [(name,public/name) for name in ('visual.bin','semantic.bin')]
    tax = ROOT/'data/taxonomy'
    resources = json.loads((tax/'col-source.json').read_bytes())['sha256']
    data += [('taxonomy/'+name,tax/name) for name in ['col-source.json', *resources]]
    data += [('review/'+name,ROOT/'data/review'/name)
             for name in ('observations.json','viewpoints.json','stage-holds.json')]
    data += [(p,ROOT/p) for p in ('pipeline/__init__.py','pipeline/graph.py','pipeline/exchange.py',
                                    'scripts/verify-open.py','examples/study.py','docs/OPEN-DATA.zh-CN.md',
                                    'CHANGELOG.md')]
    return data


def credits():
    return [(name,ROOT/name) for name in ("LICENSE","LICENSE-CONTENT","LICENSE-DATA","ATTRIBUTIONS.json","app/public/onnx-notices.txt",
                                          "THIRD-PARTY-NOTICES.md","DATA-SOURCES.md","docs/DATA-LICENSE-POLICY.md")]


def research_archives(out, prefix, public, epoch):
    archive(out/(prefix+'open-data.tar.gz'),data_inputs(public)+credits(),epoch,inventory=True)
    research = [(p.relative_to(ROOT).as_posix(),p) for pattern in (
        'data/review/scientia-*.json','data/review/scientia-transfer.bin','data/review/scientia-queries/*','data/review/identification-v*.json',
        'docs/audit/scientia/*.*','docs/audit/naturalis/evaluation*.json','docs/audit/naturalis/visual-4.json','scripts/*benchmark.mjs',
        'scripts/scientia-*.mjs','scripts/scientia-*.py','scripts/visual-index.mjs','app/src/core/*.ts','pipeline/**/*.py',
        'docs/audit/scientia/prospective/**/*','requirements.txt') for p in ROOT.glob(pattern) if p.is_file()]
    # Reproduce the original overlap scans on the full tracked development
    # trees. The public descriptor replay needs no raw photographs or network.
    paths = command("git","-c","core.quotepath=false","ls-files","--","data/intake/quarantine.json",
                    "data/morphology","data/quizzes","app/src","app/tests","tests",
                    "app/public/data","app/public/visual.bin","app/public/semantic.bin","app/public/plates").splitlines()
    research = list(dict(research + [(p,ROOT/p) for p in paths]).items())
    archive(out/(prefix+'benchmark.tar.gz'),research+credits(),epoch,inventory=True)
    archive(out/(prefix+'ontology.tar.gz'),[(p.name,p) for p in (
        ROOT/'data/morphology/knowledge.json', ROOT/'data/morphology/character-matrix.json',
        ROOT/'data/morphology/scientia-keys.json', ROOT/'data/morphology/family-evidence.json')]+credits(),epoch,inventory=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("out",type=Path)
    parser.add_argument("--sha",required=True)
    parser.add_argument("--dist",type=Path,default=ROOT/"app/dist",help="Built application directory")
    args = parser.parse_args()
    DIST = args.dist.resolve()
    if command("git","rev-parse","HEAD") != args.sha or command("git","status","--porcelain"):
        raise SystemExit("Expected a clean checkout of the specified full SHA")
    manifest = json.loads((DIST/"data/manifest.json").read_bytes())
    version = manifest["version"]
    if version != json.loads((ROOT/"app/package.json").read_bytes())["version"]:
        raise SystemExit("App and corpus version mismatch")
    for p in (ROOT/"app/public/data").glob("*.json"):
        if p.read_bytes() != (DIST/"data"/p.name).read_bytes():
            raise SystemExit(f"Stale data {p}")
    if f"entomarium-v{version}-" not in (DIST/"sw.js").read_text(encoding="utf8"):
        raise SystemExit("Stale worker")
    for p in (ROOT/'app/public/api/v1').iterdir():
        if p.read_bytes() != (DIST/'api/v1'/p.name).read_bytes():
            raise SystemExit(f"Stale exchange {p}")
    subprocess.run([sys.executable,'-I','-S','-B','scripts/verify-open.py'],cwd=ROOT,check=True)
    out = args.out.resolve()
    out.mkdir(parents=True,exist_ok=False)
    prefix = f"entomarium-v{version}-"
    epoch = int(command("git","show","-s","--format=%ct","HEAD"))
    subprocess.run([sys.executable,"scripts/verify-release.py"],cwd=ROOT,check=True)
    report = out/(prefix+"acceptance.json")
    subprocess.run([sys.executable,"scripts/acceptance.py","--data",str(DIST/"data"),"--assets",str(DIST),
                    "--label",args.sha,"--out",str(report)],cwd=ROOT,check=True)
    # Keep the actual check time in the CI log. The public receipt describes
    # the source revision and archive paths, independent of the runner.
    receipt = json.loads(report.read_bytes())
    print("Acceptance executed at", receipt.pop("generated_at"))
    receipt.update(source_commit_epoch=epoch, data_dir="dist/data", assets_dir="dist")
    report.write_bytes((json.dumps(receipt,sort_keys=True,ensure_ascii=False,indent=2)+"\n").encode())
    archive(out/(prefix+"licenses.tar.gz"),credits(),epoch)
    research_archives(out, prefix, DIST, epoch)
    dist = [("dist/"+p.relative_to(DIST).as_posix(),p) for p in DIST.rglob("*") if p.is_file()]
    archive(out/(prefix+"dist.tar.gz"),dist+credits(),epoch)
    files = sorted(out.iterdir())
    (out/"SHA256SUMS.txt").write_text("".join(
        f"{hashlib.sha256(p.read_bytes()).hexdigest()}  {p.name}\n" for p in files),encoding="ascii",newline="\n")


if __name__ == "__main__":
    main()

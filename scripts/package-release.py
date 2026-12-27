"""Build fresh, reproducible public archives from a clean checkout and verified dist."""
import argparse
from gzip import GzipFile
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tarfile

ROOT = Path(__file__).resolve().parents[1]


def command(*args):
    return subprocess.check_output(args, cwd=ROOT, text=True, encoding="utf-8").strip()


def archive(dest, inputs, epoch):
    with dest.open("xb") as output, GzipFile(fileobj=output, filename="", mode="wb", mtime=0) as gz:
        with tarfile.open(fileobj=gz, mode="w|") as tar:
            for name,path in sorted(inputs):
                info = tarfile.TarInfo(name)
                info.size = path.stat().st_size
                info.mtime = epoch
                with path.open("rb") as f:
                    tar.addfile(info, f)


def data_inputs(public):
    data = [("data/"+p.name,p) for p in (public/"data").glob("*.json")]
    data += [("schemas/"+p.name,p) for p in (ROOT/"data/schemas").glob("*.json")]
    data += [('api/v1/'+p.name,p) for p in (public/'api/v1').iterdir()]
    data += [(p,ROOT/p) for p in ('pipeline/__init__.py','pipeline/graph.py','pipeline/exchange.py',
                                    'scripts/verify-open.py','examples/study.py','docs/OPEN-DATA.zh-CN.md',
                                    'CHANGELOG.md')]
    return data


def credits():
    return [(name,ROOT/name) for name in ("LICENSE","LICENSE-CONTENT","LICENSE-DATA","ATTRIBUTIONS.json",
                                          "THIRD-PARTY-NOTICES.md","DATA-SOURCES.md","docs/DATA-LICENSE-POLICY.md")]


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
    subprocess.run([sys.executable,"scripts/acceptance.py","--data",str(DIST/"data"),"--assets",str(DIST),
                    "--label",args.sha,"--out",str(out/(prefix+"acceptance.json"))],cwd=ROOT,check=True)
    archive(out/(prefix+"licenses.tar.gz"),credits(),epoch)
    archive(out/(prefix+"open-data.tar.gz"),data_inputs(DIST)+credits(),epoch)
    dist = [("dist/"+p.relative_to(DIST).as_posix(),p) for p in DIST.rglob("*") if p.is_file()]
    archive(out/(prefix+"dist.tar.gz"),dist+credits(),epoch)
    files = sorted(out.iterdir())
    (out/"SHA256SUMS.txt").write_text("".join(
        f"{hashlib.sha256(p.read_bytes()).hexdigest()}  {p.name}\n" for p in files),encoding="ascii",newline="\n")


if __name__ == "__main__":
    main()

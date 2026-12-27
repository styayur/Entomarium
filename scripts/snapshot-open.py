"""Reproducible development data only. Never produce a tag or a release artifact."""
import argparse
from hashlib import sha256
from pathlib import Path
import runpy
import subprocess
import sys
import tarfile
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
package = runpy.run_path(str(ROOT/'scripts/package-release.py'))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('out', type=Path)
    args = parser.parse_args()
    git = package['command']
    commit = git('git','rev-parse','HEAD')
    if git('git','status','--porcelain'):
        raise SystemExit('A clean data commit is required')
    run = lambda script: subprocess.run([sys.executable,'-I','-S','-B',script],cwd=ROOT,check=True)
    run('scripts/verify-open.py')
    run('scripts/naturalis-audit.py')
    epoch = int(git('git','show','-s','--format=%ct','HEAD'))
    inputs = package['data_inputs'](ROOT/'app/public') + package['credits']()
    names = {name for name,_ in inputs}
    if len(names)!=len(inputs) or any(not p.is_file() or p.is_symlink() for _,p in inputs):
        raise SystemExit('Non-regular or duplicate input')
    out = args.out.resolve()
    out.mkdir(parents=True, exist_ok=False)
    dest = out/f'entomarium-dev-{commit[:12]}-open-data.tar.gz'
    package['archive'](dest,inputs,epoch,inventory=True)
    checksum = sha256(dest.read_bytes()).hexdigest()
    with TemporaryDirectory() as tmp:
        root = Path(tmp)
        repeat = root/'repeat.tar.gz'
        package['archive'](repeat,inputs,epoch,inventory=True)
        if sha256(repeat.read_bytes()).hexdigest()!=checksum:
            raise SystemExit('Non-reproducible archive')
        with tarfile.open(dest,'r:gz') as tar:
            if tar.getnames()!=sorted(names)+['SHA256SUMS.txt'] or any(not m.isfile() for m in tar):
                raise SystemExit('Invalid archive inventory')
            tar.extractall(root/'extracted',filter='data')
        for name,p in inputs:
            if p.read_bytes()!=(root/'extracted'/name).read_bytes():
                raise SystemExit('Changed file '+name)
        subprocess.run([sys.executable,'-I','-S','-B','scripts/verify-open.py'],
                       cwd=root/'extracted',check=True)
    if git('git','rev-parse','HEAD')!=commit or git('git','status','--porcelain'):
        raise SystemExit('Checkout changed during verification')
    (out/'SHA256SUMS.txt').write_bytes(f'{checksum}  {dest.name}\n'.encode())
    print(commit,checksum,len(inputs)+1,dest)


if __name__ == '__main__':
    main()

"""Package three offline research datasets at HEAD, without staging a release."""
from hashlib import sha256
from pathlib import Path
import argparse
import runpy
import subprocess
import sys


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('out', type=Path)
    out = parser.parse_args().out.resolve()
    package = runpy.run_path(str(Path(__file__).with_name('package-release.py')))
    root, git = package['ROOT'], package['command']
    commit = git('git', 'rev-parse', 'HEAD')
    epoch = int(git('git', 'show', '-s', '--format=%ct', commit))
    if git('git', 'status', '--porcelain'):
        raise SystemExit('Use a clean research checkout')
    subprocess.run([sys.executable, '-I', '-S', '-B', 'scripts/verify-open.py'], cwd=root, check=True)
    subprocess.run([sys.executable, '-B', '-m', 'pipeline.scientia_isolation'], cwd=root, check=True)
    out.mkdir(parents=True, exist_ok=False)
    package['research_archives'](out, 'research-'+commit[:12]+'-', root/'app/public', epoch)
    if git('git', 'rev-parse', 'HEAD') != commit or git('git', 'diff', '--name-only', commit):
        raise SystemExit('Checkout changed during packaging')
    files = sorted(out.glob('*.tar.gz'))
    sums = ''.join(f'{sha256(p.read_bytes()).hexdigest()}  {p.name}\n' for p in files)
    (out/'SHA256SUMS.txt').write_bytes(sums.encode('ascii'))
    print(sums, end='')


if __name__ == '__main__':
    main()

"""FE2: real WinForms reading workflow with deterministic local fixtures only."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import zipfile

from corpus import BOX, discover

ROOT = Path(__file__).resolve().parents[2]
SHA = re.compile(r'^[0-9a-f]{64}$')
N = '72431d26489450db993513a92320d0f73180b66c9e155ea7efc8e140bb834ba3'
A = 'aeff0ccc3e091dbbbb074ada8ff3618db7047facd8a6e189071eb19a280b898a'
NO_TEXT = '9fba194c7e3e715d909fe107310ba283f264713a124d120a01ecd3230637e57b'


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--zip', type=Path, required=True)
    ap.add_argument('--normal', required=True)
    ap.add_argument('--target', required=True)
    args = ap.parse_args()
    if args.normal != N or args.target != A: ap.error('selection does not match the frozen FE2 matrix')
    package = args.zip.resolve(strict=True)
    items = discover(BOX)
    if N not in items or A not in items: ap.error('registered N/A sample missing')
    no_text = ROOT / 'tests/fixtures/pdfs/raster-no-text.pdf'
    if hashlib.sha256(no_text.read_bytes()).hexdigest() != NO_TEXT: raise ValueError('NO_TEXT_FIXTURE_MISMATCH')
    if os.name != 'nt': raise ValueError('Windows x64 package required')
    with package.open('rb') as stream: package_sha = hashlib.file_digest(stream, 'sha256').hexdigest()
    driver_source = ROOT / 'reading-lite/test/NativeFe2Smoke.cs'
    seed_source = ROOT / 'reading-lite/test/fe2-seed.mjs'
    display_source = ROOT / 'reading-lite/test/fe2-display-only.py'
    driver_sha = hashlib.sha256(driver_source.read_bytes()).hexdigest()
    wrapper_sha = hashlib.sha256(Path(__file__).read_bytes()).hexdigest()
    seed_sha = hashlib.sha256(seed_source.read_bytes()).hexdigest()
    display_sha = hashlib.sha256(display_source.read_bytes()).hexdigest()
    with tempfile.TemporaryDirectory(prefix='pov-fe2-native-') as temp:
        with zipfile.ZipFile(package) as archive: archive.extractall(temp)
        root = Path(temp) / 'ReadingLite'
        mixed = Path(temp) / 'fe2-mixed-no-text-page.pdf'
        display_only = Path(temp) / 'fe2-display-only.pdf'
        subprocess.run([sys.executable, str(display_source), str(display_only)], check=True, timeout=30)
        env = {k: os.environ[k] for k in ('SystemRoot', 'WINDIR', 'TEMP', 'TMP') if k in os.environ}
        subprocess.run([str(root / 'runtime/node.exe'), str(seed_source), str(root),
                        str(no_text), str(mixed)], cwd=root, env=env, check=True, timeout=60)
        driver = Path(temp) / 'NativeFe2Smoke.exe'
        csc = Path(os.environ['SystemRoot']) / 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
        subprocess.run([str(csc), '/nologo', '/codepage:65001', '/platform:x64',
                        '/main:NativeFe2Smoke', '/r:System.Windows.Forms.dll',
                        '/r:System.Drawing.dll', '/r:System.Web.Extensions.dll',
                        '/out:' + str(driver), str(ROOT / 'reading-lite/ui/ReadingLite.cs'),
                        str(driver_source)], check=True)
        print(json.dumps({'stage': 'compiled-driver', 'zipSha256': package_sha,
                          'driverSourceSha256': driver_sha, 'wrapperSourceSha256': wrapper_sha,
                          'seedSourceSha256': seed_sha, 'displayGeneratorSha256': display_sha,
                          'expectedTitle': 'PDF-of-View'}), flush=True)
        subprocess.run([str(driver), str(root / 'ReadingLite.exe'), str(items[N]),
                        str(items[A]), str(no_text), str(mixed), str(display_only)], check=True, timeout=420)
    print(json.dumps({'result': 'PASS', 'scope': 'real WinForms FE2; fixed offline demo only; no external exchange',
                      'zipSha256': package_sha, 'driverSourceSha256': driver_sha,
                      'wrapperSourceSha256': wrapper_sha, 'seedSourceSha256': seed_sha,
                      'displayGeneratorSha256': display_sha,
                      'samples': [N, A], 'noTextFixtureSha256': NO_TEXT,
                      'mixedFixtureSha256': 'a14c287fdec85c6f716c2e8580031ce907db0f8b7a628a91aaa56c406d36ca84',
                      'displayOnlyFixtureSha256': 'f6550e9e3393ee3f509d9db6d6bc7697732101e2170d6585a26a3c33ea0e9277'}))


if __name__ == '__main__':
    try: main()
    except subprocess.CalledProcessError as error:
        print(json.dumps({'result': 'FAIL', 'stage': 'seed-compile-or-native-smoke',
                          'exitCode': error.returncode}), file=sys.stderr)
        sys.exit(error.returncode or 1)
    except (ValueError, OSError, zipfile.BadZipFile, subprocess.TimeoutExpired) as error:
        print(json.dumps({'result': 'FAIL', 'error': type(error).__name__}), file=sys.stderr)
        sys.exit(1)

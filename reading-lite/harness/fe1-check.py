"""FE1: exercise only a trusted local package, selected local PDFs and real WinForms dialogs."""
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

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
SHA = re.compile(r'^[0-9a-f]{64}$')


def normalized_name(name):
    try: return name.encode('cp437').decode('gbk')
    except (UnicodeEncodeError, UnicodeDecodeError): return name


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--zip', type=Path, required=True, help='trusted local ReadingLite ZIP')
    ap.add_argument('--normal', required=True, help='registered ordinary sample SHA-256')
    ap.add_argument('--target', required=True, help='registered 55-page target SHA-256')
    ap.add_argument('--over-limit', required=True, help='registered over-limit sample SHA-256')
    args = ap.parse_args()
    selected = [args.normal, args.target, args.over_limit]
    if any(not SHA.fullmatch(x) for x in selected) or len(set(selected)) != 3:
        ap.error('three distinct full lowercase SHA-256 values required')
    if args.normal != '72431d26489450db993513a92320d0f73180b66c9e155ea7efc8e140bb834ba3' \
            or args.target != 'aeff0ccc3e091dbbbb074ada8ff3618db7047facd8a6e189071eb19a280b898a' \
            or args.over_limit != '69baf9bc753f5f57de496d45a74faee9f3afaee13df50e7b8228db1a9aa769fb':
        ap.error('selection does not match the frozen FE1 matrix')
    package = args.zip.resolve(strict=True)
    items = discover(BOX)
    missing = [x for x in selected if x not in items]
    if missing: ap.error('selected SHA is not registered in sample-papers')
    if os.name != 'nt': raise ValueError('Windows x64 package required')
    with package.open('rb') as stream:
        package_sha = hashlib.file_digest(stream, 'sha256').hexdigest()
    with tempfile.TemporaryDirectory(prefix='pov-fe1-native-') as temp:
        with zipfile.ZipFile(package) as archive:
            quickstart = None
            for info in archive.infolist():
                if normalized_name(info.filename) in ('ReadingLite/开始使用.txt', 'ReadingLite/QUICKSTART.txt'):
                    quickstart = archive.read(info).decode('utf-8-sig')
                    break
            if quickstart is None: raise ValueError('PACKAGE_QUICKSTART_MISSING')
            if quickstart.startswith('PDF-of-View'): expected_title = 'PDF-of-View'
            elif quickstart.startswith('Reading Lite'): expected_title = 'Reading Lite'
            else: raise ValueError('PACKAGE_BRANDING_UNKNOWN')
            archive.extractall(temp)
        root = Path(temp) / 'ReadingLite'
        driver = Path(temp) / 'NativeFe1Smoke.exe'
        driver_source = ROOT / 'reading-lite/test/NativeFe1Smoke.cs'
        driver_source_sha = hashlib.sha256(driver_source.read_bytes()).hexdigest()
        wrapper_source_sha = hashlib.sha256(Path(__file__).read_bytes()).hexdigest()
        csc = Path(os.environ['SystemRoot']) / 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
        subprocess.run([str(csc), '/nologo', '/codepage:65001', '/platform:x64',
                        '/main:NativeFe1Smoke', '/r:System.Windows.Forms.dll',
                        '/r:System.Drawing.dll', '/r:System.Web.Extensions.dll',
                        '/out:' + str(driver), str(ROOT / 'reading-lite/ui/ReadingLite.cs'),
                        str(driver_source)], check=True)
        print(json.dumps({'stage': 'compiled-driver', 'zipSha256': package_sha,
                          'driverSourceSha256': driver_source_sha,
                          'wrapperSourceSha256': wrapper_source_sha,
                          'expectedTitle': expected_title}), flush=True)
        # Same binary handles both package titles; all paths/title are separate argv data, never shell text.
        subprocess.run([str(driver), str(root / 'ReadingLite.exe'),
                        str(items[args.normal]), str(items[args.target]), str(items[args.over_limit]),
                        expected_title], check=True, timeout=420)
    print(json.dumps({'result': 'PASS', 'scope': 'real WinForms FE1 + same-version Host/window text comparison; local deterministic only',
                      'zipSha256': package_sha, 'driverSourceSha256': driver_source_sha,
                      'wrapperSourceSha256': wrapper_source_sha,
                      'expectedTitle': expected_title, 'samples': selected}))


if __name__ == '__main__':
    try: main()
    except subprocess.CalledProcessError as error:
        print(json.dumps({'result': 'FAIL', 'stage': 'compile-or-native-smoke',
                          'exitCode': error.returncode}), file=sys.stderr)
        sys.exit(error.returncode or 1)
    except (ValueError, OSError, zipfile.BadZipFile, subprocess.TimeoutExpired) as error:
        print(json.dumps({'result': 'FAIL', 'error': type(error).__name__}), file=sys.stderr)
        sys.exit(1)

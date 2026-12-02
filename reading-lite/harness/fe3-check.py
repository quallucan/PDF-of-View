"""FE3 real WinForms settings, manual metadata, archive export and restored-window check."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import zipfile

from corpus import BOX, discover

ROOT = Path(__file__).resolve().parents[2]
N = '72431d26489450db993513a92320d0f73180b66c9e155ea7efc8e140bb834ba3'
A = 'aeff0ccc3e091dbbbb074ada8ff3618db7047facd8a6e189071eb19a280b898a'


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--zip', type=Path, required=True)
    ap.add_argument('--normal', required=True)
    ap.add_argument('--target', required=True)
    ap.add_argument('--note-mode', choices=['closed', 'locked', 'released'], default='locked')
    ap.add_argument('--normalize-zip-names', action='store_true')
    args = ap.parse_args()
    if args.normal != N or args.target != A: ap.error('selection does not match the frozen FE3 matrix')
    package = args.zip.resolve(strict=True)
    items = discover(BOX)
    if N not in items or A not in items: ap.error('registered N/A sample missing')
    if os.name != 'nt': raise ValueError('Windows x64 package required')
    package_sha = hashlib.sha256(package.read_bytes()).hexdigest()
    driver_source = ROOT / 'reading-lite/test/NativeFe3Smoke.cs'
    driver_sha = hashlib.sha256(driver_source.read_bytes()).hexdigest()
    wrapper_sha = hashlib.sha256(Path(__file__).read_bytes()).hexdigest()
    with tempfile.TemporaryDirectory(prefix='pov-fe3-native-') as temp:
        with zipfile.ZipFile(package, metadata_encoding='gbk' if args.normalize_zip_names else 'cp437') as archive: archive.extractall(temp)
        root = Path(temp) / 'ReadingLite'
        export_parent = Path(temp) / 'export-parent'; export_parent.mkdir()
        restore_parent = Path(temp) / 'restore-parent'; restore_parent.mkdir()
        archive_path = export_parent / 'fe3-archive'
        driver = Path(temp) / 'NativeFe3Smoke.exe'
        csc = Path(os.environ['SystemRoot']) / 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
        subprocess.run([str(csc), '/nologo', '/codepage:65001', '/platform:x64',
                        '/main:NativeFe3Smoke', '/r:System.Windows.Forms.dll',
                        '/r:System.Drawing.dll', '/r:System.Web.Extensions.dll',
                        '/out:' + str(driver), str(ROOT / 'reading-lite/ui/ReadingLite.cs'),
                        str(driver_source)], check=True)
        print(json.dumps({'stage': 'compiled-driver', 'zipSha256': package_sha,
                          'driverSourceSha256': driver_sha, 'wrapperSourceSha256': wrapper_sha,
                          'expectedTitle': 'PDF-of-View', 'noteMode': args.note_mode,
                          'normalizeZipNames': args.normalize_zip_names}), flush=True)
        subprocess.run([str(driver), str(root / 'ReadingLite.exe'), str(items[N]), str(items[A]),
                        str(archive_path), str(restore_parent),
                        str(ROOT / 'tests/fixtures/pdfs/raster-no-text.pdf'), args.note_mode], check=True, timeout=600)
    print(json.dumps({'result': 'PASS', 'scope': 'real WinForms FE3 + restored EXE; local deterministic only',
                      'zipSha256': package_sha, 'driverSourceSha256': driver_sha,
                      'wrapperSourceSha256': wrapper_sha, 'samples': [N, A],
                      'noteMode': args.note_mode, 'normalizeZipNames': args.normalize_zip_names}))


if __name__ == '__main__':
    try: main()
    except subprocess.CalledProcessError as error:
        print(json.dumps({'result': 'FAIL', 'stage': 'compile-or-native-smoke', 'exitCode': error.returncode}), file=sys.stderr)
        sys.exit(error.returncode or 1)
    except (ValueError, OSError, zipfile.BadZipFile, subprocess.TimeoutExpired) as error:
        print(json.dumps({'result': 'FAIL', 'error': type(error).__name__}), file=sys.stderr)
        sys.exit(1)

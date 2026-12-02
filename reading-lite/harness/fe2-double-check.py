"""FE2 isolated native retry double-click check; one fresh synthetic no-text library."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[2]
NO_TEXT = '9fba194c7e3e715d909fe107310ba283f264713a124d120a01ecd3230637e57b'


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--zip', type=Path, required=True)
    ap.add_argument('--no-delay', action='store_true')
    args = ap.parse_args()
    package = args.zip.resolve(strict=True)
    no_text = ROOT / 'tests/fixtures/pdfs/raster-no-text.pdf'
    if hashlib.sha256(no_text.read_bytes()).hexdigest() != NO_TEXT: raise ValueError('NO_TEXT_FIXTURE_MISMATCH')
    if os.name != 'nt': raise ValueError('Windows x64 package required')
    package_sha = hashlib.sha256(package.read_bytes()).hexdigest()
    driver_source = ROOT / 'reading-lite/test/NativeFe2DoubleSmoke.cs'
    driver_sha = hashlib.sha256(driver_source.read_bytes()).hexdigest()
    wrapper_sha = hashlib.sha256(Path(__file__).read_bytes()).hexdigest()
    with tempfile.TemporaryDirectory(prefix='pov-fe2-double-') as temp:
        with zipfile.ZipFile(package) as archive: archive.extractall(temp)
        root = Path(temp) / 'ReadingLite'
        driver = Path(temp) / 'NativeFe2DoubleSmoke.exe'
        csc = Path(os.environ['SystemRoot']) / 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
        subprocess.run([str(csc), '/nologo', '/codepage:65001', '/platform:x64',
                        '/main:NativeFe2DoubleSmoke', '/r:System.Windows.Forms.dll',
                        '/r:System.Drawing.dll', '/r:System.Web.Extensions.dll',
                        '/out:' + str(driver), str(ROOT / 'reading-lite/ui/ReadingLite.cs'), str(driver_source)], check=True)
        print(json.dumps({'stage': 'compiled-double-driver', 'zipSha256': package_sha,
                          'driverSourceSha256': driver_sha, 'wrapperSourceSha256': wrapper_sha,
                          'mode': 'normal' if args.no_delay else 'delayed'}), flush=True)
        subprocess.run([str(driver), str(root / 'ReadingLite.exe'), str(no_text),
                        'normal' if args.no_delay else 'delayed'], check=True, timeout=180)
    print(json.dumps({'result': 'PASS', 'zipSha256': package_sha, 'driverSourceSha256': driver_sha,
                      'wrapperSourceSha256': wrapper_sha, 'noTextFixtureSha256': NO_TEXT,
                      'mode': 'normal' if args.no_delay else 'delayed'}))


if __name__ == '__main__':
    try: main()
    except subprocess.CalledProcessError as error:
        print(json.dumps({'result': 'FAIL', 'stage': 'compile-or-native-double', 'exitCode': error.returncode}), file=sys.stderr)
        sys.exit(error.returncode or 1)
    except (ValueError, OSError, zipfile.BadZipFile, subprocess.TimeoutExpired) as error:
        print(json.dumps({'result': 'FAIL', 'error': type(error).__name__}), file=sys.stderr)
        sys.exit(1)

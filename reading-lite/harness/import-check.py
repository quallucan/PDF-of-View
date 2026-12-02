"""Windows dev acceptance: exercise a trusted locally built ReadingLite ZIP, never the user's library."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import zipfile


def call(host, **request):
    host.stdin.write(json.dumps(request) + '\n')
    host.stdin.flush()
    answer = json.loads(host.stdout.readline())
    if 'error' in answer:
        raise ValueError(f"{request['op']}: {answer['error']}")
    return answer['value']


def probe(root, source, sample):
    host = subprocess.Popen([str(root / 'runtime/node.exe'), 'app/host.mjs'], cwd=root,
        stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, encoding='utf-8',
        env={k: os.environ[k] for k in ('SystemRoot', 'WINDIR', 'TEMP', 'TMP') if k in os.environ})
    try:
        if not sample:
            call(host, op='import', path=str(root / 'sample/conference-review.pdf'))
        version = call(host, op='import', path=str(source))
        items = call(host, op='list')
        view = call(host, op='open', version=version)
        with source.open('rb') as stream:
            expected = hashlib.file_digest(stream, 'sha256').hexdigest()
        if not (any(row['version'] == version for row in items)
                and view['version'] == version and view['sha'] == expected and view['blocks'] and view['turnCount'] == 0):
            raise ValueError('opened source, blocks or empty history did not match')
        return {'version': version, 'sha256': expected, 'pages': view['pageCount'], 'blocksAvailable': len(view['blocks'])}
    finally:
        host.stdin.close()
        try:
            host.wait(timeout=5)
        except subprocess.TimeoutExpired:
            host.kill()
            host.wait()


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--zip', type=Path, default=Path(__file__).resolve().parents[1] / 'dist/demo-win-x64/ReadingLite-win-x64.zip')
    ap.add_argument('--pdf', type=Path, help='optional local digital PDF; default: bundled sample')
    args = ap.parse_args()
    if os.name != 'nt':
        raise ValueError('Windows x64 package required')
    with tempfile.TemporaryDirectory(prefix='pov-lite-import-') as temp:
        with zipfile.ZipFile(args.zip) as package:
            package.extractall(temp)
        root = Path(temp) / 'ReadingLite'
        source = args.pdf.resolve(strict=True) if args.pdf else root / 'sample/conference-review.pdf'
        result = probe(root, source, args.pdf is None)
        print(json.dumps({'result':'PASS', 'scope':'packaged Host import/list/open; no UI or model', **result}))


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        print(json.dumps({'result':'FAIL', 'error':str(error)}), file=sys.stderr)
        sys.exit(1)

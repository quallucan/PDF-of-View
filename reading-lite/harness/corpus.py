"""Discover operator-supplied local PDFs; optionally run the packaged offline import check."""
import argparse
import hashlib
import os
from pathlib import Path
import stat
import subprocess
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
BOX = ROOT / 'sample-papers'


def linked(p):
    return p.is_symlink() or bool(getattr(p.lstat(), 'st_file_attributes', 0) & 1024)


def discover(box):
    if linked(box): raise ValueError('sample directory cannot be a link or junction')
    items = {}
    for p in sorted(box.iterdir()):
        if p.suffix.lower() != '.pdf' or linked(p) or not stat.S_ISREG(p.lstat().st_mode): continue
        with p.open('rb') as f: key = hashlib.file_digest(f, 'sha256').hexdigest()
        items.setdefault(key, p)
    return items


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('action', choices=['list','import']);ap.add_argument('selection', nargs='?');ap.add_argument('--zip', type=Path, help='trusted local build only');args = ap.parse_args()
    items = discover(BOX)
    if args.action == 'list':
        if args.selection or args.zip: ap.error('list takes no further arguments')
        for key in items: print(key, items[key].stat().st_size, 'bytes')
        print(f'{len(items)} unique local PDFs');return 0
    keys = list(items) if args.selection == 'all' else [k for k in items if k == args.selection]
    if not keys: ap.error('empty or unknown selection: use a listed full SHA-256, or all')
    failures = 0
    for k in keys:
        print('INPUT',k,flush=True); cmd=[sys.executable,str(HERE/'import-check.py'),'--pdf',str(items[k])]
        if args.zip: cmd.extend(['--zip',str(args.zip.resolve(strict=True))])
        # Only the trusted local Host is exercised; one disposable library per paper.
        rc=subprocess.run(cmd).returncode;failures+=int(rc!=0)
    print(f'import checks: {len(keys)-failures} passed, {failures} failed');return int(bool(failures))

if __name__=='__main__':
    try: sys.exit(main())
    except (ValueError,OSError) as e:sys.exit(str(e))

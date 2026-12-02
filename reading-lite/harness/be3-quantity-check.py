"""Replay BE3's quantity rejection on a trusted local ZIP, without model or PDF-text output."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import runpy
import subprocess
import tempfile

from corpus import BOX, discover

HERE = Path(__file__).resolve().parent
COMMON = runpy.run_path(str(HERE / 'be2-check.py'))
NO_NETWORK = runpy.run_path(str(HERE / 'be3-check.py'))['NO_NETWORK']
need, digest, unpack, launch, child_env, source = (
    COMMON[k] for k in ('need', 'digest', 'unpack', 'launch', 'child_env', 'source')
)
PAIR = 'Under Condition R the delay was 12.5 ms, and under Condition S it was 50 ms.'
PAGES = [PAIR, 'Under Condition T the delay was .5 ms.', 'Under Condition U speed was 12 m/s.',
         PAIR.replace(', and ', ', whereas ')]


def control_pdf():
    # Deterministic one-block-per-page reconstruction, not the reviewer's original bytes.
    kids = ' '.join(f'{4 + 2 * i} 0 R' for i in range(len(PAGES)))
    objs = [b'<< /Type /Catalog /Pages 2 0 R >>',
            f'<< /Type /Pages /Count {len(PAGES)} /Kids [{kids}] >>'.encode('ascii'),
            b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>']
    for i, text in enumerate(PAGES):
        obj = 5 + 2 * i
        stream = f'BT /F1 12 Tf 40 740 Td ({text}) Tj ET\n'.encode('ascii')
        objs.extend([f'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources '
                     f'<< /Font << /F1 3 0 R >> >> /Contents {obj} 0 R >>'.encode('ascii'),
                     f'<< /Length {len(stream)} >>\nstream\n'.encode('ascii') + stream + b'endstream'])
    out, offsets = bytearray(b'%PDF-1.4\n'), []
    for i, obj in enumerate(objs, 1):
        offsets.append(len(out))
        out += f'{i} 0 obj\n'.encode('ascii') + obj + b'\nendobj\n'
    table = len(out)
    out += f'xref\n0 {len(objs)+1}\n0000000000 65535 f \n'.encode('ascii')
    for offset in offsets:
        out += f'{offset:010d} 00000 n \n'.encode('ascii')
    out += f'trailer\n<< /Size {len(objs)+1} /Root 1 0 R >>\nstartxref\n{table}\n%%EOF\n'.encode('ascii')
    return bytes(out)


def verify(archive, shas, control_sha):
    fp = discover(BOX)
    need(len(set(shas)) == 2 and all(x in fp and digest(fp[x]) == x for x in shas), 'FROZEN_SHAS_EXPECTED')
    raw = control_pdf()
    need(hashlib.sha256(raw).hexdigest() == control_sha, 'SYNTHETIC_CONTROL_SHA')
    with tempfile.TemporaryDirectory(prefix='pov-be3-quantity-') as temp:
        root = Path(temp)
        pkg = unpack(archive, root)
        (root / 'offline.cjs').write_text(COMMON['OFFLINE'], encoding='ascii')
        (root / 'no-network.cjs').write_text(NO_NETWORK, encoding='ascii')
        control = root / 'quantity-control.pdf'
        control.write_bytes(raw)
        with launch(pkg, root) as host:
            need(host('list') == {'value': []}, 'DIRTY_TEST_LIBRARY')
            docs = [source(host, path, sha, pages) for path, sha, pages in
                    zip([fp[x] for x in shas] + [control], [*shas, control_sha], [55, 9, 4])]
            need(len({d['version'] for d in docs}) == 3, 'VERSION_MERGED')
        ids = [x for d in docs for x in (d['version'], d['sha'])]
        r = subprocess.run([str(pkg / 'runtime/node.exe'), '--require', str(root / 'no-network.cjs'),
                            str(HERE / 'be3-quantity-fixture.mjs'), str(root / 'reading-lite-test-library'), *ids],
                           cwd=pkg, env=child_env(root), capture_output=True, text=True, encoding='utf8', timeout=60)
        witness = json.loads(r.stdout)
        need(r.returncode == 0, witness.get('code', 'QUANTITY_RUN_FAILED'))
        db = root / 'reading-lite-test-library/reading-lite.sqlite'
        before = digest(db)
        with launch(pkg, root, offline=True) as host:
            need(len(host('list')['value']) == 3, 'REOPEN_LIBRARY_SIZE')
            for doc, key in zip(docs, ('A', 'B', 'control')):
                view = host('open', version=doc['version'], includeBlocks=False)['value']
                cards = [c for c in witness['cards'] if c['source'] == key]
                asks = [q for q in witness['asks'] if q['source'] == key]
                need((view['sha'], view['parse'], view['pageCount']) == (doc['sha'], doc['parse'], doc['pageCount'])
                     and [(t['id'], t['state'], t['reason']) for t in view['turns']] ==
                         [(t['id'], t['state'], t['reason']) for t in [*cards, *asks]], 'REOPEN_TURN_MISMATCH')
                need([ref['turn'] for ref in view['refs']] == [c['id'] for c in cards if c['located']],
                     'REOPEN_REF_MISMATCH')
                for c in cards:
                    hit = host('locate', version=doc['version'], turn=c['id'], e='e1')
                    if c['located']:
                        b = hit['value']
                        need((b['version'], b['sha'], b['parse'], b['page'], b['id']) ==
                             (doc['version'], doc['sha'], doc['parse'], c['page'], c['blockId']), 'REOPEN_LOCATE')
                    else:
                        need(hit == {'error': 'NO_SUCH_CITATION'}, 'REOPEN_REJECTED_LOCATE')
        need(digest(db) == before, 'REOPEN_DB_CHANGED')
        need(all(digest(fp[x]) == x for x in shas), 'INPUT_SHA_CHANGED')
    need(not root.exists(), 'TEMP_NOT_REMOVED')
    fails = [t['label'] for t in [*witness['cards'], *witness['asks']] if not t['passCase']]
    return dict(result='FAIL' if fails else 'PASS', mismatches=fails, controlSha=control_sha, controlBytes=len(raw),
                sources=[{k: d[k] for k in ('sha', 'pageCount', 'version', 'parse')} for d in docs],
                readOnlyDbUnchanged=True, tempRemoved=True, **witness)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--zip', type=Path, required=True)
    p.add_argument('--a', required=True)
    p.add_argument('--b', required=True)
    p.add_argument('--control', required=True)
    a = p.parse_args()
    try:
        result = verify(a.zip.resolve(strict=True), [a.a, a.b], a.control)
        print(json.dumps(result))
        return int(result['result'] != 'PASS')
    except Exception as e:
        code = str(e)
        print(json.dumps(dict(result='ERROR', code=code if re.fullmatch(r'[A-Z][A-Z_0-9]{1,74}', code)
                              else 'BE3_QUANTITY_CHECK_ERROR')))
        return 2


if __name__ == '__main__':
    raise SystemExit(main())

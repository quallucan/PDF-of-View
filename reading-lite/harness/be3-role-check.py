"""Run BE3's role cases against a trusted local ZIP and a disposable older library."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import runpy
import shutil
import subprocess
import tempfile

HERE = Path(__file__).resolve().parent
COMMON = runpy.run_path(str(HERE / 'be2-check.py'))
NO_NETWORK = runpy.run_path(str(HERE / 'be3-check.py'))['NO_NETWORK']
need, digest, unpack, launch, child_env, source = (
    COMMON[k] for k in ('need', 'digest', 'unpack', 'launch', 'child_env', 'source')
)
LIB = 'reading-lite-test-library'
PAGES = [
    'At 20 K the delay was 12.5 ms, and at 40 K no delay was measured.',
    'At 20 K the delay was 12.5 ms, and at 40 K the delay was 50 ms.',
    'The measured delay was 12.5 ms, SD 0.2 ms.',
    'The sample delay was 8 ms, and the control was 8 ms.',
    'The sample delay was 8 ms, and the control was 9 ms.',
    'The sample delay was 8 ms.',
]


def control_pdf():
    # Same text and page order; the original review PDF was not retained.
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


def prepare(path, archive):
    path.mkdir()
    (path / 'offline.cjs').write_text(COMMON['OFFLINE'], encoding='ascii')
    (path / 'no-network.cjs').write_text(NO_NETWORK, encoding='ascii')
    return unpack(archive, path), path


def import_control(pair, path, sha):
    pkg, root = pair
    with launch(pkg, root) as host:
        need(host('list') == {'value': []}, 'DIRTY_TEST_LIBRARY')
        d = source(host, path, sha, 6)
        return {k: d[k] for k in ('sha', 'pageCount', 'version', 'parse')}


def phase(pair, doc, operation, cards=None):
    pkg, root = pair
    p = subprocess.run([str(pkg / 'runtime/node.exe'), '--require', str(root / 'no-network.cjs'),
                        str(HERE / 'be3-role-fixture.mjs'), operation, str(root / LIB), doc['version'], doc['sha'],
                        json.dumps(cards or [])], cwd=pkg, env=child_env(root), capture_output=True,
                       text=True, encoding='utf-8', timeout=55, shell=False)
    out = json.loads(p.stdout)
    need(p.returncode == 0, out.get('code', 'ROLE_FIXTURE_FAILED'))
    return out


def check_reopen(pair, doc, cards, asks):
    pkg, root = pair
    db = root / LIB / 'reading-lite.sqlite'
    before = digest(db)
    with launch(pkg, root, offline=True) as host:
        need(len(host('list')['value']) == 1, 'REOPEN_SOURCE_COUNT')
        v = host('open', version=doc['version'], includeBlocks=False)['value']
        need(all(v[k] == doc[k] for k in doc) and [(t['id'], t['state'], t['reason']) for t in v['turns']] ==
             [(t['id'], t['state'], t['reason']) for t in [*cards, *asks]], 'REOPEN_TURNS')
        active = []
        for row in cards:
            r = host('locate', version=doc['version'], turn=row['id'], e='e1')
            if 'value' not in r:
                need(r == {'error': 'NO_SUCH_CITATION'} or
                     row['state'] == 'ok' and r == {'error': 'CITATION_MISMATCH'}, 'UNEXPECTED_QUOTE_FAILURE')
                continue
            got = r['value']
            need(all(got[k] == doc[k] for k in ('version', 'sha', 'parse')) and
                 (got['page'], got['id']) == (row['page'], row['blockId']), 'WRONG_ACTIVE_QUOTE')
            active.append(row['id'])
        need([x['turn'] for x in v['refs']] == active, 'ACTIVE_REFS_DISAGREE')
    need(digest(db) == before, 'REOPEN_CHANGED_DB')
    return active


def verify(archive, older, sha):
    raw = control_pdf()
    need(hashlib.sha256(raw).hexdigest() == sha, 'SYNTHETIC_ROLE_SHA')
    with tempfile.TemporaryDirectory(prefix='pov-be3-roles-') as temp:
        root = Path(temp)
        pdf = root / 'role-control.pdf'
        pdf.write_bytes(raw)
        fresh, writer, upgraded = (prepare(root / name, z) for name, z in
                                   [('fresh', archive), ('writer', older), ('upgraded', archive)])
        doc = import_control(fresh, pdf, sha)
        output = phase(fresh, doc, 'cards')
        cards = output['cards']
        follow = phase(fresh, doc, 'follow', cards)
        need(output['calls'] == 12 and follow['calls'] == 4, 'WRONG_FRESH_CALL_COUNT')
        fresh_refs = check_reopen(fresh, doc, cards, follow['asks'])
        need(fresh_refs == [x['id'] for x in cards if x['located']], 'NEW_LOCATE_CHANGED_ON_REOPEN')
        mismatches = [t['label'] for t in [*cards, *follow['asks']] if not t['passCase']]

        old = import_control(writer, pdf, sha)
        seed = phase(writer, old, 'cards')
        historical_cards = seed['cards']
        need(seed['calls'] == 12 and {t['label'] for t in historical_cards if not t['passCase']} ==
             {'unmeasured-temp', 'cross-measurement', 'sd-as-main', 'same-position-twice'}, 'WRONG_OLDER_CONTROL')
        older_ask = phase(writer, old, 'derive', historical_cards)['asks']
        need(len(older_ask) == 1 and older_ask[0]['usedLabels'] == ['measured-temp', 'unmeasured-temp'], 'OLDER_DID_NOT_USE_BAD_CARD')
        old_refs = check_reopen(writer, old, historical_cards, older_ask)
        need(old_refs == [c['id'] for c in historical_cards], 'OLDER_CARD_SET_CHANGED')
        original = writer[1] / LIB
        old_hash = digest(original / 'reading-lite.sqlite')
        shutil.copytree(original, upgraded[1] / LIB)
        need(digest(upgraded[1] / LIB / 'reading-lite.sqlite') == old_hash, 'COPY_MISMATCH')
        updated_refs = check_reopen(upgraded, old, historical_cards, older_ask)
        updated = phase(upgraded, old, 'follow', historical_cards)
        need(updated['calls'] == 4 and updated['priorRowsUnchanged'], 'UPGRADE_REWROTE_HISTORY')
        need(check_reopen(upgraded, old, historical_cards, [*older_ask, *updated['asks']]) == updated_refs and
             digest(original / 'reading-lite.sqlite') == old_hash, 'UPGRADE_REOPEN_CHANGED_HISTORY')
        mismatches += ['legacy-ref-' + x['label'] for x in historical_cards
                       if (x['id'] in updated_refs) != x['shouldAccept']]
        mismatches += ['legacy-' + x['label'] for x in updated['asks'] if not x['passCase']]
        need(digest(pdf) == sha, 'CONTROL_SHA_CHANGED')
    need(not root.exists(), 'TEMP_NOT_REMOVED')
    return dict(result='FAIL' if mismatches else 'PASS', mismatches=mismatches, controlSha=sha,
                controlBytes=len(raw), fresh=dict(doc=doc, cards=cards, asks=follow['asks'], calls=16),
                upgraded=dict(doc=old, refs=[t['label'] for t in historical_cards if t['id'] in updated_refs],
                              cards=historical_cards, derived=older_ask[0], asks=updated['asks'], olderCalls=13,
                              currentCalls=4, originalDbUnchanged=True, priorRowsUnchanged=True),
                readOnlyReopenUnchanged=True, tempRemoved=True)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--zip', required=True, type=Path)
    p.add_argument('--older', required=True, type=Path, help='the original BE3 R2 ZIP used only to write the old scratch library')
    p.add_argument('--control', required=True)
    a = p.parse_args()
    try:
        result = verify(a.zip.resolve(strict=True), a.older.resolve(strict=True), a.control)
        print(json.dumps(result))
        return int(result['result'] != 'PASS')
    except Exception as e:
        code = str(e)
        print(json.dumps(dict(result='ERROR', code=code if re.fullmatch(r'[A-Z][A-Z_0-9]{1,74}', code)
                              else 'BE3_ROLE_CHECK_ERROR')))
        return 2


if __name__ == '__main__':
    raise SystemExit(main())

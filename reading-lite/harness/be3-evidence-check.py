"""Replay BE3 evidence reviews and upgrade a real, disposable RED-written library."""
# Copyright (c) 2026 quallucan · MIT
import argparse
import hashlib
import json
from pathlib import Path
import re
import runpy
import shutil
import subprocess
import tempfile

from corpus import BOX, discover

HERE = Path(__file__).resolve().parent
ROLE = runpy.run_path(str(HERE / 'be3-role-check.py'))
need, digest, launch, child_env, source, prepare, control_pdf, LIB = (
    ROLE[k] for k in ('need', 'digest', 'launch', 'child_env', 'source', 'prepare', 'control_pdf', 'LIB')
)
E_PAGES = [
    'The measured delay was 12 milliseconds.',
    'The measured delay was 12 ms.',
    'The event count was 12.',
    'The rise time was 8 ms; the fall time was 9 ms.',
]

F_PAGES = [
    'Either at 20 K or at 40 K the delay was 12.5 ms.',
    'Either at 40 K or at 20 K the delay was 12.5 ms.',
    'At 20 K the delay was 8 ms, and at 40 K the delay was 12.5 ms.',
    'At 40 K the delay was 12.5 ms?',
    'At 40 K the delay was 12.5 ms.',
]

G_PAGES = [
    'Results: The sample weighed 8 mg at 20 K.',
    'Prediction: The sample weighed 8 mg at 20 K.',
    'Prediction: The sample mass was 8 mg at 20 K.',
    'Results: The sample mass was 8 mg at 20 K.',
    'Prediction: At 20 K the sample weighed 8 mg.',
    'Results: At 20 K the sample weighed 8 mg.',
]

H_PAGES = [
    'The sample weighed 8 mg at 20 K.',
    'The sample weighed 8 mg under 20 K; at 20 K no mass was recorded.',
    'The sample weighed 8 mg under Condition R.',
    'Under 20 K the sample mass was 8 mg; at 20 K no mass was recorded.',
]


def controls(frozen):
    globals_ = control_pdf.__globals__
    saved = globals_['PAGES']
    for key, sha in frozen.items():
        try:
            globals_['PAGES'] = {'D': saved, 'E': E_PAGES, 'F': F_PAGES, 'G': G_PAGES, 'H': H_PAGES}[key]
            blob = control_pdf()
        finally:
            globals_['PAGES'] = saved
        need(hashlib.sha256(blob).hexdigest() == sha, 'CONTROL_SHA_MISMATCH')
        yield key, blob


def import_docs(pair, paths, shas):
    pkg, root = pair
    with launch(pkg, root) as host:
        need(host('list') == {'value': []}, 'DIRTY_TEST_LIBRARY')
        pages = dict(A=55, B=9, D=6, E=4, F=5, G=6, H=4)
        docs = {key: source(host, paths[key], sha, pages[key]) for key, sha in shas.items()}
        for key in ('paper', 'version', 'parse'):
            need(len({d[key] for d in docs.values()}) == len(shas), 'SOURCE_IDENTITY_MERGED')
        return {key: {k: d[k] for k in ('version', 'paper', 'parse', 'sha', 'pageCount')}
                for key, d in docs.items()}


def exercise(pair, docs, phase, known=None):
    pkg, root = pair
    p = subprocess.run([str(pkg / 'runtime/node.exe'), '--require', str(root / 'no-network.cjs'),
                        str(HERE / 'be3-evidence-fixture.mjs'), phase, str(root / LIB),
                        json.dumps(docs), json.dumps(known or [])], cwd=pkg, env=child_env(root),
                       capture_output=True, text=True, encoding='utf-8', timeout=85, shell=False)
    out = json.loads(p.stdout)
    need(p.returncode == 0, out.get('code', 'EVIDENCE_FIXTURE_FAILED'))
    return out


def reopen(pair, docs, cards, asks):
    pkg, root = pair
    db = root / LIB / 'reading-lite.sqlite'
    before = digest(db)
    active = []
    with launch(pkg, root, offline=True) as host:
        need(len(host('list')['value']) == len(docs), 'REOPEN_SOURCE_COUNT')
        for key, doc in docs.items():
            v = host('open', version=doc['version'], includeBlocks=False)['value']
            turns = [(t['id'], t['state'], t['reason']) for t in [*cards, *asks] if t['source'] == key]
            need(all(v[k] == doc[k] for k in doc) and [(t['id'], t['state'], t['reason']) for t in v['turns']] == turns,
                 'REOPEN_TURNS_CHANGED')
            if key == 'B' and 'H' in docs:
                need('分析：该块给出一个原值。' in v['cards'], 'READING_NOTE_NOT_READABLE')
            own = []
            for row in (c for c in cards if c['source'] == key):
                res = host('locate', version=doc['version'], turn=row['id'], e='e1')
                if row['state'] != 'ok':
                    need(res == {'error': 'NO_SUCH_CITATION'}, 'FAILED_TURN_HAS_REF')
                elif 'value' in res:
                    hit = res['value']
                    need(all(hit[k] == doc[k] for k in ('version', 'sha', 'parse')) and
                         (hit['page'], hit['id']) == (row['page'], row['blockId']), 'WRONG_ACTIVE_QUOTE')
                    own.append(row['id'])
                else:
                    need(res == {'error': 'CITATION_MISMATCH'}, 'WRONG_UNVERIFIED_REASON')
            need([x['turn'] for x in v['refs']] == own, 'ACTIVE_REFS_DISAGREE')
            active.extend(own)
    need(digest(db) == before, 'REOPEN_CHANGED_DB')
    return set(active)


def fresh(pair, sources, shas):
    docs = import_docs(pair, sources, shas)
    output = exercise(pair, docs, 'cards')
    cards = output['cards']
    before = reopen(pair, docs, cards, [])
    need(before == {c['id'] for c in cards if c['located']}, 'FRESH_REOPEN_CHANGED_REFS')
    follow = exercise(pair, docs, 'follow', cards)
    card_count, ask_count = (13, 8) if 'G' in docs else (18, 6 if 'H' in docs else 7)
    asks = follow['asks']
    need(len(cards) == output['calls'] == card_count and len(asks) == follow['calls'] == ask_count
         and follow['priorRowsUnchanged'], 'WRONG_REQUEST_COUNTS')
    need(reopen(pair, docs, cards, asks) == before, 'REFS_CHANGED_AFTER_FOLLOW')
    return dict(docs=docs, cards=cards, asks=asks, calls=card_count + ask_count)


def verify(archive, older, a, b, frozen):
    shas = dict(A=a, B=b, **frozen)
    fp = discover(BOX)
    need(a != b and all(x in fp and digest(fp[x]) == x for x in (a, b)), 'FROZEN_SHAS_EXPECTED')
    with tempfile.TemporaryDirectory(prefix='pov-be3-evidence-') as temp:
        root = Path(temp)
        sources = dict(A=fp[a], B=fp[b])
        for key, raw in controls(frozen):
            sources[key] = root / f'control-{key}.pdf'
            sources[key].write_bytes(raw)
        output = fresh(prepare(root / 'fresh', archive), sources, shas)
        mismatches = [x['label'] for x in [*output['cards'], *output['asks']] if not x['passCase']]
        upgraded = None
        if older:
            writer = prepare(root / 'writer', older)
            seed = fresh(writer, sources, shas)
            cards, asks, docs = seed['cards'], seed['asks'], seed['docs']
            if 'H' in frozen:
                expected_red = {'bound-value', 'bound-short', 'front-bound-value', 'bare-paraphrase', 'han-volts'}
            elif 'G' in frozen:
                expected_red = {'weighed-prediction', 'clipped-prediction', 'han-volts', 'han-mixed'}
            elif 'F' in frozen:
                expected_red = {'alternative-last', 'alternative-fact', 'reversed-last', 'question-row',
                                'question-fact', 'han-volts', 'han-mixed'}
            else:
                expected_red = {'word-removed', 'word-cut-quote', 'rise-swapped', 'fall-swapped', 'bad-fact', 'word-added'}
            need({c['label'] for c in cards if c['state'] == 'ok' and not c['shouldAccept']} == expected_red,
                 'OLDER_NOT_EXPECTED_RED')
            contaminated = [q for q in asks if not q['passCase']]
            scopes = {'G': {'G2-follow', 'B2-follow'}, 'H': {'H2-follow', 'H4-follow', 'B2-follow'}}
            explicit = scopes.get('H' if 'H' in frozen else 'G' if 'G' in frozen else '')
            need(({q['label'] for q in contaminated} == explicit if explicit else len(contaminated) == 4),
                 'OLDER_DEPENDENCIES_NOT_REPRODUCED')
            original = writer[1] / LIB
            old_hash = digest(original / 'reading-lite.sqlite')
            next_pair = prepare(root / 'upgraded', archive)
            shutil.copytree(original, next_pair[1] / LIB)
            need(digest(next_pair[1] / LIB / 'reading-lite.sqlite') == old_hash, 'COPY_CHANGED_DB')
            active = reopen(next_pair, docs, cards, asks)
            expected = {c['id'] for c in cards if c['state'] == 'ok' and c['shouldAccept']}
            follow = exercise(next_pair, docs, 'follow', cards)
            need(follow['calls'] == len(asks) and follow['priorRowsUnchanged'] and
                 reopen(next_pair, docs, cards, [*asks, *follow['asks']]) == active and
                 digest(original / 'reading-lite.sqlite') == old_hash, 'UPGRADE_REWROTE_HISTORY')
            mismatches += ['legacy-ref-' + x['label'] for x in cards if (x['id'] in active) != (x['id'] in expected)]
            mismatches += ['legacy-' + x['label'] for x in follow['asks'] if not x['passCase']]
            upgraded = dict(docs=docs, refs=[x['label'] for x in cards if x['id'] in active],
                            olderDerived=[q['id'] for q in contaminated], asks=follow['asks'],
                            oldCalls=seed['calls'], newCalls=follow['calls'],
                            originalDbUnchanged=True, priorRowsUnchanged=True)
        need(all(digest(sources[key]) == sha for key, sha in shas.items()), 'INPUT_SHA_CHANGED')
    need(not root.exists(), 'TEMP_NOT_REMOVED')
    return dict(result='FAIL' if mismatches else 'PASS', mismatches=mismatches,
                fresh=output, upgraded=upgraded, readOnlyReopenUnchanged=True, tempRemoved=True)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--zip', required=True, type=Path)
    p.add_argument('--older', type=Path, help='review-specified older ZIP used to create a scratch library for upgrade')
    for key in 'ab':
        p.add_argument('--' + key, required=True, help='frozen PDF SHA-256')
    for key in 'defgh':
        p.add_argument('--' + key, help='frozen control SHA-256: D and E, F, G, or H')
    a = p.parse_args()
    frozen = {key: getattr(a, key.lower()) for key in 'DEFGH' if getattr(a, key.lower())}
    if set(frozen) not in ({'D', 'E'}, {'F'}, {'G'}, {'H'}):
        p.error('choose D/E, F, G, or H review controls')
    try:
        result = verify(a.zip.resolve(strict=True), a.older.resolve(strict=True) if a.older else None,
                        a.a, a.b, frozen)
        print(json.dumps(result))
        return int(result['result'] != 'PASS')
    except Exception as e:
        reason = str(e)
        print(json.dumps(dict(result='ERROR', code=reason if re.fullmatch(r'[A-Z][A-Z_0-9]{1,74}', reason)
                              else 'BE3_EVIDENCE_CHECK_ERROR')))
        return 2


if __name__ == '__main__':
    raise SystemExit(main())

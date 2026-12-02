"""BE2 acceptance against a trusted local ZIP and two frozen local PDF SHAs."""
import argparse
from contextlib import contextmanager
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import zipfile

from corpus import BOX, discover

FIXTURE = Path(__file__).with_name('be2-fixture.mjs').resolve()
REPLAY = FIXTURE.with_name('be2-replay-fixture.mjs')
HEADERS = [
    dict(title='BE2_SHARED_TITLE', date='2024-05-06', authors='BE2_AUTHOR_A1; BE2_AUTHOR_A2', first='BE2_ORG_A'),
    dict(title='BE2_SHARED_TITLE', date='', authors='BE2_AUTHOR_B', first='BE2_ORG_B'),
]
# The reopen process has neither the application's network path nor worker launch.
# Observe attempts even if the Host catches the resulting exception.
OFFLINE = '''
const { syncBuiltinESMExports } = require('node:module');
let attempts = 0;
const deny = () => { attempts++; throw Error('OFFLINE_OPERATION_DENIED'); };
globalThis.fetch = deny;
require('node:net').Socket.prototype.connect = deny;
for (const name of ['node:http', 'node:https']) {
  const m = require(name); m.request = m.get = deny;
}
const child = require('node:child_process');
for (const key of ['spawn', 'exec', 'execFile', 'fork', 'spawnSync', 'execSync', 'execFileSync']) child[key] = deny;
syncBuiltinESMExports();
process.on('exit', () => { if (attempts) process.exitCode = 3; });
'''


def need(ok, code):
    if not ok:
        raise ValueError(code)


def digest(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def child_env(root):
    env = {k: os.environ[k] for k in ('SystemRoot', 'WINDIR') if k in os.environ}
    return dict(env, TEMP=str(root), TMP=str(root))


@contextmanager
def launch(pkg, root, offline=False):
    cmd = [str(pkg / 'runtime/node.exe')]
    if offline:
        cmd += ['--require', str(root / 'offline.cjs')]
    child = subprocess.Popen([*cmd, 'app/host.mjs'], cwd=pkg, env=child_env(root),
        stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, encoding='utf-8')

    def call(op, **kwargs):
        child.stdin.write(json.dumps(dict(op=op, **kwargs)) + '\n')
        child.stdin.flush()
        return json.loads(child.stdout.readline())

    try:
        yield call
    finally:
        child.stdin.close()
        try:
            child.wait(timeout=10)
        except subprocess.TimeoutExpired:
            child.kill()
            child.wait()
        child.stdout.close()
        need(child.returncode == 0, 'OFFLINE_REOPEN_FAILED' if offline else 'HOST_EXIT')


def seed(pkg, root, versions, shas):
    args = [x for pair in zip(versions, shas) for x in pair]
    r = subprocess.run([str(pkg / 'runtime/node.exe'), '--require', str(root / 'offline.cjs'),
                        str(FIXTURE), str(root / 'reading-lite-test-library'), *args], cwd=pkg,
                       env=child_env(root), capture_output=True, encoding='utf-8', timeout=60)
    obj = json.loads(r.stdout)
    if r.returncode:
        raise ValueError(obj.get('code', 'FIXTURE_FAILED'))
    return obj


def review(archive, fp, shas):
    need(len(set(shas)) == 2 and all(k in fp for k in shas), 'TWO_FROZEN_SHAS_REQUIRED')
    with tempfile.TemporaryDirectory(prefix='pov-be2-library-') as temp:
        root = Path(temp)
        with zipfile.ZipFile(archive) as z:
            z.extractall(root)
        pkg = root / 'ReadingLite'
        (root / 'offline.cjs').write_text(OFFLINE, encoding='ascii')
        copies = []
        for i, sha in enumerate(shas):
            need(digest(fp[sha]) == sha, 'INPUT_SHA_CHANGED')
            dir_ = root / str(i)
            dir_.mkdir()
            copies.append(dir_ / 'same.pdf')
            shutil.copyfile(fp[sha], copies[-1])
            need(digest(copies[-1]) == sha, 'COPY_SHA_CHANGED')
        with launch(pkg, root) as host:
            need(host('list') == {'value': []}, 'DIRTY_TEST_LIBRARY')
            versions = [host('import', path=str(p)).get('value') for p in copies]
            need(all(isinstance(v, str) for v in versions) and len(set(versions)) == 2, 'SAME_NAME_MERGED')
            docs = [host('open', version=v, includeBlocks=False)['value'] for v in versions]
            need([d['sha'] for d in docs] == shas and [d['pageCount'] for d in docs] == [55, 9]
                 and len({d['paper'] for d in docs}) == 2 and len({d['parse'] for d in docs}) == 2,
                 'IMPORT_IDENTITY')
            need(all(d['turnCount'] == 0 and d['header']['date'] is None and d['header']['first'] is None
                     for d in docs), 'MISSING_METADATA_WAS_INVENTED')
            for version, header in zip(versions, HEADERS):
                need(host('edit', version=version, header=header) == {'value': True}, 'EDIT_FAILED')
            bad = dict(HEADERS[0], date='2024-02-31')
            need('error' in host('edit', version=versions[0], header=bad), 'INVALID_EDIT_ACCEPTED')
        witness = seed(pkg, root, versions, shas)
        structured = True
        with launch(pkg, root, offline=True) as host:
            rows = {row['version']: row for row in host('list')['value']}
            need(set(rows) == set(versions), 'SOURCE_ROWS_CHANGED')
            for i, (version, sha, saved, header, ref) in enumerate(zip(versions, shas, docs, HEADERS, witness['refs'])):
                key, other = ('A', 'B') if i == 0 else ('B', 'A')
                d = host('open', version=version, includeBlocks=False)['value']
                need(d['version'] == version and d['sha'] == sha and d['paper'] == saved['paper']
                     and d['parse'] == saved['parse'] and d['header'] == dict(header, date=header['date'] or None)
                     and not d['blocksIncluded'] and d['blocks'] == [], 'MANUAL_FIELDS_OR_VERSION_CHANGED')
                need(f'BE2_FIXTURE_ANSWER_{key}' in d['chat'] and f'BE2_FIXTURE_QUESTION_{key}' in d['chat']
                     and f'BE2_FIXTURE_ANSWER_{other}' not in d['chat'] and f'BE2_FIXTURE_QUESTION_{other}' not in d['chat']
                     and 'BE2_MUST_NOT_BECOME_ANSWER' not in d['chat'], 'HISTORY_CONTAMINATION')
                need(len([x for x in d['refs'] if x['turn'] == ref['turn']]) == 1, 'MISSING_OWN_REF')
                need(all(x['turn'] != witness['refs'][1-i]['turn'] for x in d['refs']), 'FOREIGN_REF')
                loc = host('locate', version=version, turn=ref['turn'], e='e1').get('value', {})
                need((loc['version'], loc['sha'], loc['parse'], loc['page'], loc['block'], loc['id'])
                     == (version, sha, ref['parse'], 1, ref['block'], ref['blockId']), 'REOPEN_CITATION_CHANGED')
                need(host('locate', version=versions[1-i], turn=ref['turn'], e='e1') == {'error': 'NO_SUCH_CITATION'}, 'CROSS_VERSION_CITATION')
                page = host('page', version=version, page=1)['value']
                block = next(b for b in page['blocks'] if b['id'] == loc['id'])
                need(block['page'] == 1 and loc['quote'] in block['text'], 'QUOTE_NOT_ON_SAVED_PAGE')
                need(host('import', path=str(copies[i])) == {'value': version}, 'DUPLICATE_VERSION')
                bib, turns = d.get('bibliography'), d.get('turns')
                if bib is None or turns is None:
                    structured = False  # The older baseline only has cards/chat strings.
                    continue
                need(rows[version]['sha'] == sha and rows[version]['paper'] == d['paper'], 'LIST_IDENTITY')
                need(bib['manualRevision'] and all(bib[k]['source'] == {'source': 'manual', 'verified': True}
                     for k in ('title', 'authors', 'publicationDate', 'firstAffiliation')), 'MANUAL_PROVENANCE')
                need(bib['publicationDate']['state'] == ('known' if i == 0 else 'unknown')
                     and bib['publicationDate']['precision'] == ('day' if i == 0 else None), 'DATE_PRECISION')
                expected = [[(ref['turn'], 'ok'), (witness['asks'][0], 'ok'), (witness['failed'], 'failed'),
                             (witness['invalid'], 'failed')],
                            [(ref['turn'], 'ok'), (witness['asks'][1], 'ok'), (witness['pending'], 'interrupted')]][i]
                need([(t['id'], t['state']) for t in turns] == expected and d['turnCount'] == len(expected)
                     and all((t['version'], t['sha'], t['parse'], t['page'], t['binding']) ==
                             (version, sha, d['parse'], 1, 'bound') for t in turns), 'TURN_STATES_OR_SOURCE')
                target_ref = next(x for x in d['refs'] if x['turn'] == ref['turn'])
                need(all(target_ref[k] == ref[k] for k in ('page', 'sha', 'parse', 'block', 'blockId')), 'REF_BINDING_NOT_PROJECTED')
            need(len(host('list')['value']) == 2, 'REIMPORT_ADDED_ROWS')
        need(all(digest(fp[k]) == k and digest(c) == k for k, c in zip(shas, copies)), 'INPUT_SHA_CHANGED')
        evidence = dict(samples=[dict(sha=k, version=v, paper=d['paper'], parse=d['parse'], pages=d['pageCount'])
                                 for k, v, d in zip(shas, versions, docs)],
                        sawStructuredHistory=structured, sameNameDistinct=True, manualRetained=True,
                        offlineReopen=True, tempDb='reading-lite-test-library/reading-lite.sqlite', **witness)
    need(not root.exists(), 'TEMP_LIBRARY_NOT_REMOVED')
    ok = structured and witness['wrongPage'] == 'SCOPE_BLOCK_MISMATCH' and witness['failedAnswer'] == 'INVALID_TURN_RESULT'
    return dict(result='PASS' if ok else 'FAIL', tempRemoved=True, **evidence)


def unpack(archive, root):
    with zipfile.ZipFile(archive) as z:
        z.extractall(root)
    return root / 'ReadingLite'


def replay_step(pkg, root, phase, *args):
    r = subprocess.run([str(pkg / 'runtime/node.exe'), '--require', str(root / 'offline.cjs'),
                       str(REPLAY), phase, str(root / 'reading-lite-test-library'), *args],
                       cwd=pkg, env=child_env(root), capture_output=True, encoding='utf-8', timeout=35)
    obj = json.loads(r.stdout)
    need(r.returncode == 0, obj.get('code', 'REPLAY_FIXTURE_FAILED'))
    return obj


def source(host, path, sha, count):
    version = host('import', path=str(path)).get('value')
    need(isinstance(version, str), 'REPLAY_IMPORT_FAILED')
    view = host('open', version=version, includeBlocks=False)['value']
    need((view['version'], view['sha'], view['pageCount'], view['turnCount']) == (version, sha, count, 0),
         'REPLAY_SOURCE_IDENTITY')
    return view


def replay_legacy(base, archive, root, paths, shas):
    original_host = unpack(base, root)
    prior = root / 'Previous'
    original_host.rename(prior)
    pkg = unpack(archive, root)
    with launch(prior, root) as host:
        need(host('list') == {'value': []}, 'DIRTY_TEST_LIBRARY')
        a, b = [source(host, path, sha, count) for path, sha, count in zip(paths, shas, (55, 9))]
        need(a['version'] != b['version'], 'REPLAY_SOURCE_IDENTITY')
    v, other = a['version'], b['version']
    seeded = replay_step(prior, root, 'legacy-seed', v, shas[0], other, shas[1])
    db = root / 'reading-lite-test-library/reading-lite.sqlite'
    before = digest(db)
    with launch(pkg, root, offline=True) as host:
        opened = host('open', version=v, includeBlocks=False)['value']
        need(opened['sha'] == a['sha'] and opened['parse'] == a['parse'], 'LEGACY_SOURCE_CHANGED')
        need({t['id'] for t in opened['turns']} == {seeded[k] for k in ('normalAsk', 'wrongAsk', 'failed')}
             | {seeded[k]['turn'] for k in ('normal', 'wrongCard')}, 'LEGACY_HISTORY_NOT_READABLE')
        need('BE2_REPLAY_WRONG_ANSWER' in opened['chat'] and 'BE2_REPLAY_FAILURE_BODY' not in opened['chat'],
             'LEGACY_HISTORY_NOT_READABLE')
        need([ref['turn'] for ref in opened['refs']] == [seeded['normal']['turn']], 'LEGACY_REF_LIST')
        hit = host('locate', version=v, turn=seeded['normal']['turn'], e='e1')['value']
        need((hit['page'], hit['id']) == (1, seeded['normal']['blockId']), 'LEGACY_NORMAL_LOCATE')
        need(host('locate', version=v, turn=seeded['wrongCard']['turn'], e='e1') == {'error': 'CITATION_MISMATCH'},
             'LEGACY_WRONG_LOCATE')
    need(digest(db) == before, 'READ_ONLY_REOPEN_CHANGED_DB')
    replay = replay_step(pkg, root, 'legacy-replay', v, shas[0])
    need(replay['goodCard'] and replay['goodAsk'] and
         not (replay['wrongCard'] or replay['otherAsk'] or replay['failed']), 'LEGACY_POSITIVE_CONTROL')
    ok = replay['count'] == 2 and not replay['wrongAsk'] and not replay['offPageExcerpt']
    return dict(passCase=ok, version=v, wrongTurn=seeded['wrongAsk'], readOnlyDbUnchanged=True, **replay)


def replay_bound(archive, root, path, sha):
    pkg = unpack(archive, root)
    with launch(pkg, root) as host:
        need(host('list') == {'value': []}, 'DIRTY_TEST_LIBRARY')
        orig = source(host, path, sha, 9)
    v = orig['version']
    seeded = replay_step(pkg, root, 'bound-seed', v, sha)
    with launch(pkg, root, offline=True) as host:
        before = host('open', version=v, includeBlocks=False)['value']
        need({ref['turn'] for ref in before['refs']} == {x['turn'] for x in seeded.values()}, 'BOUND_PRE_DRIFT_REFS')
        for x in seeded.values():
            need(host('locate', version=v, turn=x['turn'], e='e1')['value']['id'] == x['blockId'], 'BOUND_PRE_DRIFT_LOCATE')
    lib = root / 'reading-lite-test-library'
    db_name = 'reading-lite.sqlite'
    original = root / 'original-closed-library'
    lib.rename(original)
    before_sha = digest(original / db_name)
    shutil.copytree(original, lib)
    change = replay_step(pkg, root, 'bound-drift', v, sha)
    need(change['before'] == seeded['stale']['blockId'] != change['after'], 'WRONG_DRIFT_BLOCK')
    with launch(pkg, root, offline=True) as host:
        view = host('open', version=v, includeBlocks=False)['value']
        need((view['version'], view['sha'], view['parse'], view['paper'], view['cards'], view['turnCount']) ==
             (v, sha, orig['parse'], orig['paper'], before['cards'], 2), 'BOUND_HISTORY_OR_SOURCE_CHANGED')
        need(host('locate', version=v, turn=seeded['stale']['turn'], e='e1') == {'error': 'CITATION_MISMATCH'},
             'STALE_BOUND_LOCATE')
        hit = host('locate', version=v, turn=seeded['normal']['turn'], e='e1')['value']
        need((hit['page'], hit['id']) == (1, seeded['normal']['blockId']), 'BOUND_NORMAL_LOCATE')
        refs = {ref['turn']: ref['blockId'] for ref in view['refs']}
        need(refs.get(seeded['normal']['turn']) == seeded['normal']['blockId'] and
             set(refs).issubset(x['turn'] for x in seeded.values()), 'BOUND_POSITIVE_REFS')
    replay = replay_step(pkg, root, 'bound-replay', v, sha)
    need(replay['goodCard'] and digest(original / db_name) == before_sha, 'BOUND_POSITIVE_CONTROL')
    stale_ref = seeded['stale']['turn'] in refs
    ok = replay['count'] == 1 and not replay['staleCard'] and not stale_ref
    return dict(passCase=ok, version=v, staleTurn=seeded['stale']['turn'],
                staleOriginalId=change['before'], copiedBlockId=change['after'],
                staleRef=stale_ref, locate='CITATION_MISMATCH', originalDbUnchanged=True, **replay)


def review_replay(base, archive, fp, shas):
    need(len(set(shas)) == 2 and all(k in fp for k in shas), 'TWO_FROZEN_SHAS_REQUIRED')
    paths = [fp[sha] for sha in shas]
    need([digest(p) for p in paths] == shas, 'INPUT_SHA_CHANGED')
    with tempfile.TemporaryDirectory(prefix='pov-be2-replay-') as temp:
        root = Path(temp)
        legacy, bound = root / 'legacy', root / 'bound'
        for sub in (legacy, bound):
            sub.mkdir()
            (sub / 'offline.cjs').write_text(OFFLINE, encoding='ascii')
        l = replay_legacy(base, archive, legacy, paths, shas)
        b = replay_bound(archive, bound, paths[1], shas[1])
    need(not root.exists(), 'TEMP_LIBRARY_NOT_REMOVED')
    need([digest(p) for p in paths] == shas, 'INPUT_SHA_CHANGED')
    return dict(result='PASS' if l['passCase'] and b['passCase'] else 'FAIL',
                shaA=shas[0], shaB=shas[1], legacy=l, bound=b, tempRemoved=True)


def review_chain(base, via, archive, fp, shas):
    need(len(set(shas)) == 2 and all(k in fp for k in shas), 'TWO_FROZEN_SHAS_REQUIRED')
    paths = [fp[sha] for sha in shas]
    need([digest(p) for p in paths] == shas, 'INPUT_SHA_CHANGED')
    library = 'reading-lite-test-library'
    db_file = 'reading-lite.sqlite'
    cases = {}
    with tempfile.TemporaryDirectory(prefix='pov-be2-chain-') as temp:
        root = Path(temp)
        prior = unpack(base, root / 'base')
        intermediate = unpack(via, root / 'r2')
        with launch(prior, root) as host:
            need(host('list') == {'value': []}, 'DIRTY_TEST_LIBRARY')
            a, b = [source(host, p, sha, n) for p, sha, n in zip(paths, shas, (55, 9))]
            need(a['version'] != b['version'], 'CHAIN_SOURCE_IDENTITY')
        original = prior.parent / library
        start_sha = digest(original / db_file)
        version, sha = a['version'], shas[0]
        for variant in ('healthy', 'wrong'):
            branch = root / variant
            branch.mkdir()
            (branch / 'offline.cjs').write_text(OFFLINE, encoding='ascii')
            shutil.copytree(original, branch / library)
            pkg = unpack(archive, branch)
            seeded = replay_step(prior, branch, 'chain-seed', version, sha, variant)
            r2 = replay_step(intermediate, branch, 'chain-r2', version, sha, variant)
            wrong = variant == 'wrong'
            need(r2['usedIds'] == [seeded['good']] + ([seeded['bad']] if wrong else [])
                 and r2['savedExcerpt'] == wrong and r2['savedIds'] is None, 'CHAIN_R2_SETUP')
            db = branch / library / db_file
            before_read = digest(db)
            with launch(pkg, branch, offline=True) as host:
                opened = host('open', version=version, includeBlocks=False)['value']
                need((opened['version'], opened['sha'], opened['parse'], opened['paper']) ==
                     (version, sha, a['parse'], a['paper']), 'CHAIN_SOURCE_CHANGED')
                need([t['id'] for t in opened['turns']] == r2['usedIds'] + [r2['turn']]
                     and 'BE2_CHAIN_R2_ANSWER' in opened['chat'], 'CHAIN_HISTORY_NOT_READABLE')
            need(digest(db) == before_read, 'READ_ONLY_REOPEN_CHANGED_DB')
            probe = replay_step(pkg, branch, 'chain-probe', version, sha, variant)
            need(probe['normal'] and not probe['wrong'], 'CHAIN_DIRECT_SCOPE_REGRESSION')
            expected = [seeded['good']] + ([] if wrong else [r2['turn']])
            clean = probe['usedIds'] == expected and not probe['historyExcerpt']
            traced = probe['savedIds'] == expected
            next_ = None
            if clean and traced:
                next_ = replay_step(pkg, branch, 'chain-next', version, sha, variant)
                need(next_['usedIds'] == next_['savedIds'] == expected + [probe['turn']]
                     and next_['fresh'] and not next_['historyExcerpt'], 'CHAIN_NEW_LINEAGE_REGRESSION')
            cases[variant] = dict(cleanReplay=clean, exactHistoryIds=traced, readOnlyDbUnchanged=True,
                                  seeded=seeded, r2=r2, replay=probe, next=next_)
        need(digest(original / db_file) == start_sha, 'CHAIN_ORIGINAL_DB_CHANGED')
    need(not root.exists(), 'TEMP_LIBRARY_NOT_REMOVED')
    need([digest(p) for p in paths] == shas, 'INPUT_SHA_CHANGED')
    passed = all(c['cleanReplay'] and c['exactHistoryIds'] and c['next'] for c in cases.values())
    return dict(result='PASS' if passed else 'FAIL', version=version, shaA=sha, shaB=shas[1],
                **cases, originalDbUnchanged=True, tempRemoved=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--zip', required=True, type=Path, help='trusted local package only')
    parser.add_argument('--a', required=True, help='SHA-256 of the frozen 55-page sample')
    parser.add_argument('--b', required=True, help='SHA-256 of the frozen 9-page sample')
    parser.add_argument('--replay-base', type=Path, help='trusted archive that writes the legacy BE2 replay witness')
    parser.add_argument('--replay-via', type=Path, help='trusted R2 archive for the upgrade-chain check')
    args = parser.parse_args()
    if args.replay_via and not args.replay_base:
        parser.error('--replay-via requires --replay-base')
    try:
        archive, fp, shas = args.zip.resolve(strict=True), discover(BOX), [args.a, args.b]
        if args.replay_via:
            result = review_chain(args.replay_base.resolve(strict=True), args.replay_via.resolve(strict=True),
                                  archive, fp, shas)
        elif args.replay_base:
            result = review_replay(args.replay_base.resolve(strict=True), archive, fp, shas)
        else:
            result = review(archive, fp, shas)
        print(json.dumps(result))
        return int(result['result'] != 'PASS')
    except Exception as exc:
        # Pathnames, source text, stdout assertions, and parser diagnostics stay local.
        msg = str(exc)
        print(json.dumps(dict(result='ERROR', code=msg if re.fullmatch(r'[A-Z][A-Z_]{1,79}', msg) else 'BE2_CHECK_ERROR')))
        return 1


if __name__ == '__main__':
    raise SystemExit(main())

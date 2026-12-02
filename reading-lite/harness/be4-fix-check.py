"""Replay BE4 review 00042 against trusted local packages and two frozen SHA-256s."""
# Copyright (c) 2026 quallucan · MIT
import argparse
import json
from pathlib import Path
import re
import runpy
import shutil
import subprocess
import tempfile
from uuid import uuid4

from corpus import BOX, discover

HERE = Path(__file__).resolve().parent
B4 = runpy.run_path(str(HERE / 'be4-check.py'))
need, digest, launch, source, unpack, tree, rows, LIB = (
    B4[k] for k in ('need', 'digest', 'launch', 'source', 'unpack', 'tree', 'rows', 'LIB')
)
BE2 = B4['BE2']
OFFLINE, child_env, replay_step = (BE2[k] for k in ('OFFLINE', 'child_env', 'replay_step'))
SINGLE_MARKER = 'BE4_LEGACY_INACTIVE_BODY'
SEED_SINGLE = '''
import { openStore } from './app/store.mjs';
const [dir, version, id, variant] = process.argv.slice(2);
const s = openStore(dir);
try {
  const block = s.page(version, 1).blocks[0].block;
  s.begin(id, version, 'ask', 'BE4_SINGLE_FAILURE', {page: 1, blocks: [block]});
  s.end(id, version, 'failed', variant === 'body' ? 'BE4_LEGACY_INACTIVE_BODY' : null, 'BE2_FIXTURE_FAILURE');
} finally { s.close(); }
'''
# A synthetic, invalid v1 value inside a scratch copy; no real pending or failed body is copied into it.
INVALID_FAILURE = '''
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { canonicalJson } from './services/host/dist/parsing/artifacts.js';
const [name, id] = process.argv.slice(2);
const { archiveId, ...body } = JSON.parse(readFileSync(name, 'utf8'));
const t = body.turns.find((t) => t.id === id && t.state === 'failed' && t.answer === null);
if (!t) throw Error('EXPECTED_FAILED_TURN');
t.answer = 'BE4_INVALID_MANIFEST_BODY';
const next = createHash('sha256').update(canonicalJson(body)).digest('hex');
writeFileSync(name, canonicalJson({ ...body, archiveId: next }) + '\\n');
'''


def guard(root):
    (root / 'offline.cjs').write_text(OFFLINE, encoding='ascii')


def script(pkg, root, content, *args):
    rc = subprocess.run([str(pkg / 'runtime/node.exe'), '--require', str(root / 'offline.cjs'),
                         '--input-type=module', '-', *map(str, args)], cwd=pkg, env=child_env(root),
                        shell=False, input=content, capture_output=True, encoding='utf-8', timeout=25)
    need(rc.returncode == 0 and not rc.stdout, 'LOCAL_FIXTURE_FAILED')


def load_pair(pkg, root, files, shas):
    with launch(pkg, root) as host:
        need(host('list') == {'value': []}, 'LIBRARY_NOT_EMPTY')
        docs = [source(host, p, sha, n) for p, sha, n in zip(files, shas, (55, 9))]
    need(all(docs[0][k] != docs[1][k] for k in ('paper', 'version', 'parse')), 'TWO_SOURCE_IDENTITIES')
    return docs


def entries(root):
    # Include empty directories, not just file bytes.
    return {p.relative_to(root).as_posix(): None if p.is_dir() else digest(p)
            for p in root.rglob('*')}


def restore(host, arc, parent, identity):
    r = host('archiveRestore', path=str(arc), into=str(parent))
    if 'error' in r:
        return r['error'], None
    v = r['value']
    name = v.get('directory', '')
    need(re.fullmatch(r'reading-lite-restored-[a-zA-Z0-9]+', name) and
         v == dict(identity, directory=name), 'RESTORE_IDENTITY_OR_SHAPE')
    return 'ok', parent / name


def destinations(zip_path, root, files, shas):
    base = root / 'ownership'
    pkg = unpack(zip_path, base)
    guard(base)
    load_pair(pkg, base, files, shas)
    before = entries(base / LIB)
    archives, restored = root / '备份 测试', root / '正常 新库'
    archives.mkdir()
    restored.mkdir()
    one, two, three = (archives / name for name in ('one', 'two', 'three'))
    targets = (one, two, three)
    with launch(pkg, base, offline=True) as host:
        results = [host('archiveExport', path=str(d)).get('value') for d in targets]
        identity = results[0]
        need(identity and all(r == identity for r in results) and identity['sources'] == 2 and
             identity['objects'] == 4 and identity['turns'] == 0, 'R1_EXPORT_POSITIVE')
        baseline = [entries(p) for p in targets]
        files_only = lambda x: sum(v is not None for v in x.values())
        need([files_only(x) for x in baseline] == [5, 5, 5], 'R1_ORIGINAL_FILE_COUNT')
        good_before = [restore(host, d, restored, identity)[0] for d in targets]
        need(good_before == ['ok'] * 3, 'R1_RESTORE_POSITIVE')
        res1 = host('archiveExport', path=str(one / 'next-backup'))
        r1 = res1.get('error', 'ok')
        r2 = restore(host, two, three, identity)[0]
        after = [entries(p) for p in targets]
        observed_after = [restore(host, d, restored, identity)[0] for d in targets]
        same_before_after = [a == b for a, b in zip(baseline, after)]
        deep = None
        if r1 == r2 == 'ARCHIVE_OVERLAP':
            child = next((one / 'blobs').iterdir())
            deep = [host('archiveExport', path=str(child / 'next-backup')).get('error', 'ok'),
                    restore(host, two, child, identity)[0]]
        ok = (r1 == r2 == 'ARCHIVE_OVERLAP' and deep == ['ARCHIVE_OVERLAP'] * 2 and
              observed_after == ['ok'] * 3 and [entries(d) for d in targets] == baseline)
    need(entries(base / LIB) == before, 'R1_SOURCE_CHANGED')
    return dict(passCase=ok, archiveId=identity['archiveId'], outputCommands=[r1, r2], deep=deep,
                before=good_before, after=observed_after, originalArchivesEqual=same_before_after,
                fileCounts=[files_only(x) for x in after], sourceUnchanged=True)


def legacy_view(host, docs, evidence):
    a, b = [d['version'] for d in docs]
    views = [host('open', version=d['version'], includeBlocks=False)['value'] for d in docs]
    need([(v['sha'], v['parse'], v['turnCount']) for v in views] ==
         [(docs[0]['sha'], docs[0]['parse'], 5), (docs[1]['sha'], docs[1]['parse'], 1)], 'R2_LEGACY_VISIBLE')
    need([[t['id'] for t in v['turns']] for v in views] ==
         [[evidence['normalAsk'], evidence['normal']['turn'], evidence['wrongCard']['turn'],
           evidence['wrongAsk'], evidence['failed']], [evidence['otherAsk']]], 'R2_LEGACY_ORDER')
    need(views[0]['turns'][-1]['state'] == 'failed' and views[0]['turns'][-1]['reason'] == 'BE2_FIXTURE_FAILURE' and
         all('BE2_REPLAY_FAILURE_BODY' not in v['chat'] for v in views), 'R2_FAILED_BODY_VISIBLE')
    hit = host('locate', version=a, turn=evidence['normal']['turn'], e='e1')['value']
    need(hit['id'] == evidence['normal']['blockId'] and hit['page'] == 1 and
         [x['turn'] for x in views[0]['refs']] == [evidence['normal']['turn']] and not views[1]['refs'], 'R2_QUOTES_CHANGED')
    need(host('locate', version=a, turn=evidence['wrongCard']['turn'], e='e1') == {'error': 'CITATION_MISMATCH'} and
         host('locate', version=b, turn=evidence['normal']['turn'], e='e1') == {'error': 'NO_SUCH_CITATION'}, 'R2_SCOPE_ELEVATED')
    return views, hit


def migrate(host, arc, parent, closed_rows, inactive_marker):
    exported = host('archiveExport', path=str(arc))
    if 'error' in exported:
        need(not arc.exists(), 'R2_FAILED_EXPORT_LEFT_ARCHIVE')
        return exported['error'], None, None
    info = exported['value']
    src, turns = closed_rows
    projected = [dict(r, answer=None) if r['state'] != 'ok' else r for r in turns]
    manifest_bytes = (arc / 'manifest.json').read_bytes()
    m = json.loads(manifest_bytes)
    need(info == dict(format='reading-lite-archive', schemaVersion=1, archiveId=m['archiveId'],
                      sources=2, turns=len(projected), objects=4), 'R2_MANIFEST_SUMMARY')
    expected_src = [{k: v for k, v in row.items() if k != 'blocks'} for row in src]
    need(m['sources'] == expected_src and m['turns'] == projected and
         (not inactive_marker or inactive_marker.encode('ascii') not in manifest_bytes), 'R2_MANIFEST_LOST_ROWS_OR_LEAKED_BODY')
    out, restored = restore(host, arc, parent, info)
    need(out == 'ok' and rows(restored / LIB) == [src, projected], 'R2_RESTORED_ROWS')
    return 'ok', restored, info['archiveId']


def historical(zip_path, legacy, root, files, shas):
    orig = root / 'legacy-writing'
    old = unpack(legacy, orig)
    guard(orig)
    docs = load_pair(old, orig, files, shas)
    v = docs[0]['version']
    # A second program directory beside the legacy program uses the same *test* library.
    pkg = unpack(zip_path, root / 'candidate-program')
    candidate = orig / 'Candidate'
    pkg.rename(candidate)
    with launch(candidate, orig, offline=True) as host:
        for d, header in zip(docs, BE2['HEADERS']):
            need(host('edit', version=d['version'], header=header) == {'value': True}, 'LEGACY_BIB_EDIT')
    parent = root / 'roundtrips'
    parent.mkdir()
    empty = rows(orig / LIB)
    before = entries(orig / LIB)
    with launch(candidate, orig, offline=True) as host:
        no_turns, _, _ = migrate(host, root / 'empty-history', parent, empty, None)
    need(no_turns == 'ok' and not empty[1] and entries(orig / LIB) == before, 'R2_EMPTY_HISTORY_POSITIVE')
    pair_branches = []
    same_id = str(uuid4())
    single_views = []
    for label in ('null', 'body'):
        branch = root / label
        # Closed, harness-owned source, not a snapshot of a live database.
        shutil.copytree(orig / LIB, branch / LIB)
        guard(branch)
        script(old, branch, SEED_SINGLE, branch / LIB, v, same_id, label)
        prev = entries(branch / LIB)
        snap = rows(branch / LIB)
        need(len(snap[1]) == 1 and snap[1][0]['id'] == same_id and
             snap[1][0]['answer'] == (SINGLE_MARKER if label == 'body' else None), 'R2_OLD_WRITER_DID_NOT_KEEP_BODY')
        program = unpack(zip_path, branch)
        with launch(program, branch, offline=True) as host:
            visible = host('open', version=v, includeBlocks=False)['value']
            turn = visible['turns'][0]
            need(visible['turnCount'] == 1 and turn['state'] == 'failed' and turn['reason'] == 'BE2_FIXTURE_FAILURE' and
                 '答：' not in visible['chat'] and SINGLE_MARKER not in visible['chat'], 'R2_SINGLE_VISIBLE_BODY')
            single_views.append([{k:w for k,w in turn.items() if k != 'createdAt'}, visible['chat']])
            outcome, _, _ = migrate(host, root / f'archive-{label}', parent, snap, SINGLE_MARKER)
        need(entries(branch / LIB) == prev, 'R2_LEGACY_BRANCH_CHANGED')
        pair_branches.append(outcome)
    need(single_views[0] == single_views[1] and pair_branches[0] == 'ok', 'R2_SINGLE_VARIABLE_POSITIVE')
    proof = replay_step(old, orig, 'legacy-seed', v, shas[0], docs[1]['version'], shas[1])
    full = rows(orig / LIB)
    need(len(full[1]) == 6 and sum(t['answer'] == 'BE2_REPLAY_FAILURE_BODY' for t in full[1]) == 1, 'R2_LEGACY_FIXTURE_STATE')
    prev = entries(orig / LIB)
    arc = root / 'legacy-full'
    inbound = None
    with launch(candidate, orig, offline=True) as host:
        before_view = legacy_view(host, docs, proof)
        result, restored, aid = migrate(host, arc, parent, full, 'BE2_REPLAY_FAILURE_BODY')
        if restored:
            rejected = root / 'invalid-incoming'
            shutil.copytree(arc, rejected)
            script(candidate, orig, INVALID_FAILURE, rejected / 'manifest.json', proof['failed'])
            initial = entries(parent)
            bad_tree = entries(rejected)
            inbound = host('archiveRestore', path=str(rejected), into=str(parent)).get('error', 'ok')
            need(entries(parent) == initial and entries(rejected) == bad_tree, 'R2_INVALID_ARCHIVE_TOUCHED_FILES')
    need(entries(orig / LIB) == prev and rows(orig / LIB) == full, 'R2_LEGACY_SOURCE_CHANGED')
    kept = None
    if restored:
        dst = unpack(zip_path, restored)
        guard(restored)
        with launch(dst, restored, offline=True) as host:
            need(legacy_view(host, docs, proof) == before_view, 'R2_LEGACY_VIEW_CHANGED')
        replay = replay_step(dst, restored, 'legacy-replay', v, shas[0])
        kept = rows(restored / LIB)[1][-1]['scope']['binding']['historyIds']
        need(replay['calls'] == 1 and replay['count'] == 2 and replay['goodCard'] and replay['goodAsk'] and
             not any(replay[k] for k in ('wrongAsk', 'wrongCard', 'otherAsk', 'failed', 'offPageExcerpt')) and
             kept == [proof['normalAsk'], proof['normal']['turn']], 'R2_LEGACY_REPLAY_ELEVATED')
    return dict(passCase=pair_branches == ['ok', 'ok'] and result == 'ok' and inbound == 'ARCHIVE_TURN',
                emptyHistory=no_turns, singleBranches=pair_branches, sameTurn=same_id, legacyExport=result,
                archiveId=aid, legacyTurns=6, legacyFailed=proof['failed'], inboundFailedBody=inbound,
                retainedHistoryIds=kept, sourceUnchanged=True)


def exercise(zip_path, legacy, shas):
    all_paths = discover(BOX)
    need(len(set(shas)) == 2 and all(x in all_paths and digest(all_paths[x]) == x for x in shas), 'FROZEN_INPUTS_EXPECTED')
    paths = [all_paths[x] for x in shas]
    with tempfile.TemporaryDirectory(prefix='pov-be4-fix1-') as t:
        root = Path(t)
        r1 = destinations(zip_path, root, paths, shas)
        r2 = historical(zip_path, legacy, root, paths, shas)
        need(all(digest(p) == x for p, x in zip(paths, shas)), 'INPUT_CHANGED')
    need(not root.exists(), 'TEMP_NOT_REMOVED')
    return dict(result='PASS' if r1['passCase'] and r2['passCase'] else 'FAIL', R1=r1, R2=r2, tempRemoved=True)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--zip', required=True, type=Path)
    p.add_argument('--legacy', required=True, type=Path)
    for k in ('a', 'b'):
        p.add_argument('--' + k, required=True)
    a = p.parse_args()
    try:
        out = exercise(a.zip.resolve(strict=True), a.legacy.resolve(strict=True), (a.a, a.b))
        print(json.dumps(out))
        return int(out['result'] != 'PASS')
    except Exception as e:
        code = str(e)
        print(json.dumps(dict(result='ERROR', code=code if re.fullmatch(r'[A-Z][A-Z0-9_]{1,79}', code)
                              else 'BE4_FIX_CHECK_ERROR')))
        return 2


if __name__ == '__main__':
    raise SystemExit(main())

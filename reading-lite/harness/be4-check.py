"""BE4: private Host protocol, local A/B archive round trip, and no-clobber checks."""
# Copyright (c) 2026 quallucan · MIT
import argparse
from contextlib import closing
import json
from pathlib import Path
import re
import runpy
import shutil
import sqlite3
import tempfile

from corpus import BOX, discover

HERE = Path(__file__).resolve().parent
BE2 = runpy.run_path(str(HERE / 'be2-check.py'))
need, digest, launch, seed, source, unpack = (
    BE2[k] for k in ('need', 'digest', 'launch', 'seed', 'source', 'unpack')
)
LIB = 'reading-lite-test-library'
DB = 'reading-lite.sqlite'


def tree(root):
    return {p.relative_to(root).as_posix(): digest(p) for p in root.rglob('*') if p.is_file()}


def rows(root):
    # Only after Host shuts down. Never copy a live database, or write via this probe.
    with closing(sqlite3.connect((root / DB).as_uri() + '?mode=ro&immutable=1', uri=True)) as cx:
        cx.row_factory = sqlite3.Row
        out = []
        for table, fields in [('source', ('artifact', 'blocks', 'bib')), ('turn', ('scope', 'answer'))]:
            result = [dict(r) for r in cx.execute(f'SELECT * FROM {table} ORDER BY rowid')]
            for row in result:
                for key in fields:
                    if row[key] is not None:
                        row[key] = json.loads(row[key])
            out.append(result)
        return out


def readback(host, docs, evidence):
    listed = host('list')['value']
    need([r['version'] for r in listed] == [d['version'] for d in reversed(docs)], 'LIBRARY_ORDER_OR_ISOLATION')
    seen = []
    for i, d in enumerate(docs):
        other, v, ref = docs[1 - i]['version'], d['version'], evidence['refs'][i]
        view = host('open', version=v, includeBlocks=False)['value']
        page = host('page', version=v, page=1)['value']
        hit = host('locate', version=v, turn=ref['turn'], e='e1')['value']
        need((view['sha'], view['paper'], view['parse'], view['pageCount']) ==
             (d['sha'], d['paper'], d['parse'], d['pageCount']), 'SOURCE_IDENTITY_CHANGED')
        need(view['header']['title'] == BE2['HEADERS'][i]['title'] and
             view['header']['first'] == BE2['HEADERS'][i]['first'] and
             view['bibliography']['manualRevision'], 'MANUAL_BIB_LOST')
        want = [[(ref['turn'], 'ok'), (evidence['asks'][0], 'ok'), (evidence['failed'], 'failed'),
                 (evidence['invalid'], 'failed')],
                [(ref['turn'], 'ok'), (evidence['asks'][1], 'ok'), (evidence['pending'], 'interrupted')]][i]
        need([(r['id'], r['state']) for r in view['turns']] == want, 'HISTORY_LOST_OR_COMBINED')
        key, alien = ('A', 'B') if i == 0 else ('B', 'A')
        need(f'BE2_FIXTURE_ANSWER_{key}' in view['chat'] and f'BE2_FIXTURE_ANSWER_{alien}' not in view['chat'],
             'ANSWER_ISOLATION')
        offset = hit['offset'] * 2  # JavaScript offsets are UTF-16 code units.
        quote = hit['quote'].encode('utf-16-le', 'surrogatepass')
        need((hit['id'], hit['page'], hit['sha'], hit['parse']) == (ref['blockId'], 1, d['sha'], d['parse']) and
             hit['text'].encode('utf-16-le', 'surrogatepass')[offset:offset + len(quote)] == quote and
             [r['turn'] for r in view['refs']] == [ref['turn']], 'QUOTE_CHANGED')
        need(host('locate', version=other, turn=ref['turn'], e='e1') == {'error': 'NO_SUCH_CITATION'}, 'CROSS_SOURCE_QUOTE')
        seen.append((view, page, hit))
    return listed, seen


def exercise(zip_path, shas):
    fp = discover(BOX)
    need(len(set(shas)) == 2 and all(sha in fp and digest(fp[sha]) == sha for sha in shas), 'FROZEN_SHAS_EXPECTED')
    with tempfile.TemporaryDirectory(prefix='pov-be4-') as temp:
        root = Path(temp)
        writer = root / 'original'
        pkg = unpack(zip_path, writer)
        offline = BE2['OFFLINE']
        (writer / 'offline.cjs').write_text(offline, encoding='ascii')
        arc, into = root / '本地 归档', root / '移入 测试'
        into.mkdir()
        with launch(pkg, writer) as host:
            need(host('list') == {'value': []}, 'NOT_EMPTY')
            docs = [source(host, fp[sha], sha, pages) for sha, pages in zip(shas, (55, 9))]
            need(all(docs[0][k] != docs[1][k] for k in ('paper', 'version', 'parse')), 'IDENTITY_MERGED')
            for i, d in enumerate(docs):
                need(host('edit', version=d['version'], header=BE2['HEADERS'][i]) == {'value': True}, 'EDIT_FAILED')
        proof = seed(pkg, writer, [d['version'] for d in docs], shas)
        need(proof['generated'] == 5 and proof['wrongPage'] == 'SCOPE_BLOCK_MISMATCH' and
             proof['failedAnswer'] == 'INVALID_TURN_RESULT', 'BASELINE_HISTORY_PROBE')
        with launch(pkg, writer, offline=True) as host:
            original = readback(host, docs, proof)
        lib = writer / LIB
        before, original_rows = tree(lib), rows(lib)
        with launch(pkg, writer, offline=True) as host:
            export = host('archiveExport', path=str(arc))
            if export == {'error': 'UNKNOWN_READER_COMMAND'}:
                missing = host('archiveRestore', path=str(arc), into=str(into))
                need(missing == export and not arc.exists() and not list(into.iterdir()), 'BASELINE_OUTPUT_CHANGED')
                out = dict(result='FAIL', reason='ARCHIVE_COMMANDS_MISSING', positiveControl=True,
                           export=export['error'], restore=missing['error'])
            else:
                out = round_trip(host, zip_path, root, arc, into, lib, export, offline, docs, proof, original, original_rows)
            need(readback(host, docs, proof) == original, 'SOURCE_READER_CHANGED')
        need(tree(lib) == before and rows(lib) == original_rows, 'SOURCE_LIBRARY_CHANGED')
        need(all(digest(fp[sha]) == sha for sha in shas), 'INPUT_CHANGED')
    need(not root.exists(), 'TEMP_NOT_REMOVED')
    return dict(out, sourceUnchanged=True, tempRemoved=True,
                identities=[{k: d[k] for k in ('version', 'paper', 'sha', 'parse', 'pageCount')} for d in docs])


def round_trip(host, zip_path, root, arc, into, lib, exported, offline, docs, proof, original, original_rows):
    info = exported.get('value', {})
    aid = info.get('archiveId')
    need(isinstance(aid, str) and re.fullmatch(r'[a-f0-9]{64}', aid) and
         info == dict(format='reading-lite-archive', schemaVersion=1, archiveId=aid, sources=2, turns=7, objects=4),
         exported.get('error', 'EXPORT_CONTRACT'))
    contents = tree(arc)
    manifest = json.loads((arc / 'manifest.json').read_bytes())
    hashes = [d['sha'] for d in docs] + [r['artifact']['objectSha256'] for r in original_rows[0]]
    paths = {f'blobs/{sha[:2]}/{sha}' for sha in hashes}
    need(set(contents) == paths | {'manifest.json'} and manifest['archiveId'] == aid and
         all(contents[k] == k.rsplit('/', 1)[-1] for k in paths), 'ARCHIVE_FILE_IDENTITY')
    need(host('archiveExport', path=str(arc)) == {'error': 'ARCHIVE_EXISTS'}, 'ARCHIVE_OVERWROTE_DESTINATION')
    repeat = root / 'stable-id'
    need(host('archiveExport', path=str(repeat)) == exported and tree(repeat) == contents, 'ARCHIVE_ID_NOT_STABLE')
    need(host('archiveRestore', path=str(arc), into=str(lib)) == {'error': 'ARCHIVE_OVERLAP'}, 'RESTORE_TO_ACTIVE_LIBRARY')
    need(host('archiveExport', path=str(lib / 'unexpected')) == {'error': 'ARCHIVE_OVERLAP'}, 'EXPORT_IN_LIBRARY')
    need(host('archiveRestore', path=str(arc), into=str(arc)) == {'error': 'ARCHIVE_OVERLAP'}, 'RESTORE_IN_ARCHIVE')
    need(host('archiveExport', path='not-absolute') == {'error': 'ARCHIVE_LOCAL_PATH'} and
         host('archiveRestore', path=str(arc), into=str(into), allowOverwrite=True) == {'error': 'INVALID_ARCHIVE_REQUEST'},
         'ARCHIVE_REQUEST_BOUNDARY')
    bad = root / 'bad'
    shutil.copytree(arc, bad)
    obj = bad / sorted(paths)[0]
    original_bytes = obj.read_bytes()
    with obj.open('r+b') as f:
        f.write(bytes([original_bytes[0] ^ 1]))  # same length, bad integrity
    rejects = []
    for name, expected in [('sameSizeDamage', 'ARCHIVE_OBJECT'), ('missingObject', 'ARCHIVE_LAYOUT'),
                           ('unlistedEntry', 'ARCHIVE_LAYOUT'), ('hardLink', 'ARCHIVE_OBJECT'),
                           ('digest', 'ARCHIVE_DIGEST'), ('badVersion', 'ARCHIVE_VERSION')]:
        if name == 'missingObject':
            obj.unlink()
        elif name == 'unlistedEntry':
            obj.write_bytes(original_bytes)
            (bad / 'unlisted.txt').write_text('separate harmless test file', encoding='ascii')
        elif name == 'hardLink':
            (bad / 'unlisted.txt').unlink()
            obj.unlink()
            # Same hash and canonical name, but two paths to the same disposable file.
            obj.hardlink_to(arc / obj.relative_to(bad))
        elif name == 'digest':
            obj.unlink()
            obj.write_bytes(original_bytes)
            man = bad / 'manifest.json'
            raw = man.read_bytes()
            replacement = ('0' if aid[0] != '0' else '1') + aid[1:]
            witness = f'"archiveId":"{aid}"'.encode('ascii')
            need(raw.count(witness) == 1, 'DIGEST_PROBE_MISSING')
            man.write_bytes(raw.replace(witness, f'"archiveId":"{replacement}"'.encode('ascii')))
        elif name == 'badVersion':
            man = bad / 'manifest.json'
            parsed = json.loads(man.read_bytes())
            parsed['schemaVersion'] = 2
            man.write_text(json.dumps(parsed, ensure_ascii=True), encoding='utf-8')
        before = tree(bad)
        result = host('archiveRestore', path=str(bad), into=str(into))
        need(result == {'error': expected}, 'BAD_ARCHIVE_' + name.upper())
        need(not list(into.iterdir()) and tree(bad) == before, 'REJECT_MUTATED_TARGET_OR_INPUT')
        rejects.append(result['error'])
    restore = host('archiveRestore', path=str(arc), into=str(into)).get('value', {})
    directory = restore.get('directory', '')
    need(re.fullmatch(r'reading-lite-restored-[A-Za-z0-9]+', directory) and restore == dict(info, directory=directory),
         'RESTORE_CONTRACT')
    restored = into / directory
    need([p.name for p in restored.iterdir()] == [LIB], 'RESTORE_PUBLISHED_PARTIAL')
    recreated = restored / LIB
    need(rows(recreated) == original_rows, 'RESTORED_ROWS_CHANGED')
    for relative in paths:
        need(digest(recreated / relative) == contents[relative], 'RESTORED_OBJECT_CHANGED')
    restored_bytes = tree(recreated)
    need(host('archiveRestore', path=str(arc), into=str(recreated)) == {'error': 'ARCHIVE_OVERLAP'} and
         host('archiveExport', path=str(recreated / 'unexpected')) == {'error': 'ARCHIVE_OVERLAP'},
         'ARCHIVE_WRITES_IN_OTHER_LIBRARY')
    pkg = unpack(zip_path, restored)
    (restored / 'offline.cjs').write_text(offline, encoding='ascii')
    with launch(pkg, restored, offline=True) as reopened:
        need(readback(reopened, docs, proof) == original, 'RESTORED_FULL_READBACK_CHANGED')
        reexport = root / 'restored-content-id'
        need(reopened('archiveExport', path=str(reexport)) == exported and tree(reexport) == contents,
             'RESTORE_CHANGED_CONTENT_ID')
    need(rows(recreated) == original_rows and tree(recreated) == restored_bytes and tree(arc) == contents,
         'READBACK_OR_ARCHIVE_MUTATED')
    return dict(result='PASS', archive=info, rejects=rejects, sourceVersions=2, rowsEqual=True, offlineReopen=True,
                activeQuotes=[p['turn'] for p in proof['refs']], historicalTurns=7)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--zip', type=Path, required=True)
    parser.add_argument('--a', required=True)
    parser.add_argument('--b', required=True)
    args = parser.parse_args()
    try:
        output = exercise(args.zip.resolve(strict=True), (args.a, args.b))
        print(json.dumps(output))
        return int(output['result'] != 'PASS')
    except Exception as exc:
        x = str(exc)
        print(json.dumps(dict(result='ERROR', code=x if re.fullmatch(r'[A-Z][A-Z0-9_]{1,79}', x) else 'BE4_CHECK_ERROR')))
        return 2


if __name__ == '__main__':
    raise SystemExit(main())

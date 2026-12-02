"""Check BE1 on a trusted local ZIP and two frozen SHAs; never emit PDF text or paths."""
import argparse
from collections import Counter
from contextlib import contextmanager
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import unicodedata
import zipfile

from corpus import BOX, discover

DEMO_SHA = '8b3c49197a7de1240b2cbde26bf74ee524b34587bfb90f97d34df2bb5db736b9'
FORBIDDEN = re.compile(r'[\x00-\x08\x0b\x0c\x0e-\x1f]')
PAGE_ERRORS = {None, 'PAGE_TEXT_FAILED', 'NO_EXTRACTABLE_TEXT',
               'UNSUPPORTED_TEXT_ENCODING', 'PAGE_GEOMETRY_UNRELIABLE'}


def need(ok, stage):
    if not ok:
        raise ValueError(stage)


@contextmanager
def launch(pkg, temp):
    env = {k: os.environ[k] for k in ('SystemRoot', 'WINDIR') if k in os.environ}
    child = subprocess.Popen([str(pkg / 'runtime/node.exe'), 'app/host.mjs'], cwd=pkg,
        env=dict(env, TEMP=str(temp), TMP=str(temp)), stdin=subprocess.PIPE,
        stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, encoding='utf-8')

    def call(op, **request):
        child.stdin.write(json.dumps(dict(op=op, **request)) + '\n')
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
        need(child.returncode == 0, 'HOST_EXIT')


def verify(archive, fp, target, over_limit):
    need(target in fp and over_limit in fp and target != over_limit, 'FROZEN_SHA_MISSING')
    with tempfile.TemporaryDirectory(prefix='pov-be1-contract-') as temp:
        root = Path(temp)
        with zipfile.ZipFile(archive) as package:
            package.extractall(root)
        pkg = root / 'ReadingLite'
        db = root / 'reading-lite-test-library/reading-lite.sqlite'
        demo_path = str(pkg / 'sample/conference-review.pdf')
        target_path = str(fp[target])
        before = {k: digest(fp[k]) for k in (target, over_limit)}
        need(before == {target: target, over_limit: over_limit}, 'INPUT_SHA_CHANGED')
        bad = root / 'invalid.pdf'
        bad.write_bytes(b'%PDF-1.7\nThis synthetic file has no PDF structure.\n')
        huge = root / 'over-byte-limit.pdf'
        with huge.open('wb') as out:
            out.truncate(12 * 1024 * 1024 + 1)
        with launch(pkg, root) as host:
            need(host('list').get('value') == [], 'START_NOT_EMPTY')
            demo = host('import', path=demo_path).get('value')
            selected = host('import', path=target_path).get('value')
            need(isinstance(demo, str) and isinstance(selected, str) and demo != selected, 'DISTINCT_IMPORT')
            summary = host('open', version=selected, includeBlocks=False).get('value', {})
            control = host('open', version=demo, includeBlocks=False).get('value', {})
            need(summary.get('version') == selected and summary['sha'] == target
                 and summary['paper'] != control['paper'] and summary['pageCount'] == 55
                 and summary['status'] == 'partial' and summary['turnCount'] == 0
                 and not summary['blocksIncluded'] and summary['blocks'] == [], 'LONG_DOCUMENT_IDENTITY')
            demo_page = host('page', version=demo, page=1).get('value', {})
            need(control.get('sha') == DEMO_SHA and demo_page.get('sha') == DEMO_SHA
                 and demo_page['version'] == demo and len(demo_page['blocks']) == 7
                 and all(b['quoteEligible'] for b in demo_page['blocks']), 'DEMO_PAGE')
            stats, block_ids, issues, samples = Counter(), set(), Counter(), {}
            for page in range(1, 56):
                read = host('page', version=selected, page=page).get('value', {})
                need((read.get('version'), read.get('sha'), read.get('parse'), read.get('page'), read.get('pageCount'))
                     == (selected, target, summary['parse'], page, 55), 'PAGE_IDENTITY')
                need(read['errorCode'] in PAGE_ERRORS, 'PAGE_ERROR_CODE')
                if read['errorCode'] is not None:
                    issues[read['errorCode']] += 1
                clean = degraded = 0
                for block in read['blocks']:
                    text = block['text']
                    need(block['page'] == page and block['id'] not in block_ids
                         and text.strip() and not FORBIDDEN.search(text), 'PAGE_BLOCK_SHAPE')
                    block_ids.add(block['id'])
                    private_use = any(unicodedata.category(ch) == 'Co' for ch in text)
                    stats['privateUseBlocks'] += private_use
                    if private_use or '\ufffd' in text:
                        need(block['textQuality'] == 'degraded' and block['quoteEligible'] is False
                             and block['quality'] == 'page_only' and block['rect'] is None, 'DEGRADED_CITATION')
                        degraded += 1
                    else:
                        need(block['textQuality'] == 'clean' and block['quoteEligible'] is True, 'CLEAN_BLOCK')
                        clean += 1
                if degraded:
                    need(read['errorCode'] in {'UNSUPPORTED_TEXT_ENCODING', 'PAGE_GEOMETRY_UNRELIABLE'}, 'DEGRADED_PAGE_MARKER')
                    samples.setdefault('degraded', read)
                if page in (1, 55):
                    samples[str(page)] = read
                stats.update(cleanBlocks=clean, degradedBlocks=degraded,
                             readablePages=int(any(b['quoteEligible'] and len(b['text'].strip()) >= 10 for b in read['blocks'])),
                             mixedPages=int(bool(clean and degraded)))
            need(stats['readablePages'] > 0 and stats['mixedPages'] > 0, 'NO_NORMAL_OR_MIXED_TEXT')
            for invalid in (0, 56, '1'):
                need(host('page', version=selected, page=invalid) == {'error': 'INVALID_PAGE'}, 'INVALID_PAGE_ACCEPTED')
            need(host('page', version='missing', page=1) == {'error': 'NO_SUCH_VERSION'}, 'UNKNOWN_VERSION_ACCEPTED')
            failures = {}
            for label, source, expected in (
                ('damaged', bad, 'INVALID_PDF'),
                ('pageLimit', fp[over_limit], 'PDF_PAGE_LIMIT'),
                ('byteLimit', huge, 'PDF_BYTE_LIMIT'),
            ):
                result = host('import', path=str(source))
                need(result == {'error': expected}, 'BAD_IMPORT_RESULT_' + expected)
                failures[label] = expected
            need(host('page', version=selected, page=1).get('value') == samples['1'], 'WRONG_SOURCE_AFTER_FAILURE')
            need(host('import', path=target_path).get('value') == selected, 'DUPLICATE_VERSION')
            rows = host('list')['value']
            need({r['version'] for r in rows} == {demo, selected}
                 and len(rows) == 2 and db.is_file(), 'IMPORT_CHANGED_LIST')
        with launch(pkg, root) as host:
            need(host('open', version=selected, includeBlocks=False).get('value') == summary, 'REOPEN_IDENTITY')
            for saved in samples.values():
                need(host('page', version=selected, page=saved['page']).get('value') == saved, 'REOPEN_BLOCKS')
            need(host('import', path=demo_path).get('value') == demo
                 and host('import', path=target_path).get('value') == selected
                 and len(host('list')['value']) == 2, 'REOPEN_DUPLICATE')
        need(before == {k: digest(fp[k]) for k in before}, 'INPUT_SHA_CHANGED')
        evidence = dict(target=target, demoVersion=demo, targetVersion=selected, parse=summary['parse'],
                        pages=55, **stats, pageIssues=issues, importErrors=failures,
                        sourceRowsAfterReopen=2, tempDb='reading-lite-test-library/reading-lite.sqlite')
    need(not root.exists(), 'TEMP_TEST_LIBRARY_NOT_REMOVED')
    return dict(result='PASS', tempRemoved=True, **evidence)


# This checks the actual Store/card boundary in the just-imported test library.
# Never pass text, title, or local filenames through the diagnostic JSON.
QUOTE_PROBE = r'''
import { randomUUID } from 'node:crypto';
import { openStore } from './app/store.mjs';
import { scopeOf } from './app/reader.mjs';
import { acceptCard } from './app/card.mjs';
const [path, version, sha, id] = process.argv.slice(1);
const s = openStore(path);
try {
  const p = s.page(version, 4), b = p.blocks.find(x => x.block === 'b770');
  if (p.sha !== sha || p.pageCount !== 55 || b?.id !== id) throw Error();
  const source = s.source(version);
  const pageScope = scopeOf(s.source(version, { includeBlocks: false }), 4, () => p.blocks);
  const fullScope = scopeOf(source, null);
  const contains = (scope) => scope.blocks.some(x => x.block === b.block);
  const card = {v: 1, question: null, object: null, method: null,
    claims: [], data: [], limits: [], evidence: [{id: 'e1', block: b.block, quote: b.text}]};
  const accepts = (scope) => {
    try { acceptCard(JSON.stringify(card), scope.blocks); return true; }
    catch (e) { if (e.message === 'CARD_EVIDENCE') return false; throw e; }
  };
  // Emulate an older Turn in this disposable database, before scope validation existed.
  // Do not ask the production storage boundary to accept the damaged block.
  const turn = randomUUID();
  s.db.prepare('INSERT INTO turn VALUES(?,?,?,?,?,?,?,?,?,?,?)').run(
    turn, version, 'card', null, JSON.stringify({page: 4, blocks: [b.block]}),
    'fixture', 'reading-card/1', 'ok', JSON.stringify(card), null, new Date().toISOString());
  let locate;
  try {
    const pos = s.locate(version, turn, 'e1');
    locate = pos.sha === sha && pos.id === id && pos.quote === b.text ? 'ACCEPTED' : 'WRONG_SOURCE';
  } catch (e) {
    locate = e.message === 'CITATION_TEXT_UNRELIABLE' ? e.message : 'UNEXPECTED_LOCATE_ERROR';
  }
  const pageRefs = new Set(pageScope.blocks.map(x => x.block));
  const normalPeers = p.blocks.filter(x => x.quoteEligible && /\p{L}/u.test(x.text)
    && x.text.trim().length >= 10 && pageRefs.has(x.block)).length;
  console.log(JSON.stringify({page: 4, block: 'b770', version, id, privateOnly: /^\p{Co}$/u.test(b.text.trim()),
    status: source.artifact.status, pageError: p.errorCode, textQuality: b.textQuality,
    quoteEligible: b.quoteEligible, pageOnly: b.quality === 'page_only' && b.rect === null,
    inPage: contains(pageScope), inWhole: contains(fullScope), acceptsPage: accepts(pageScope),
    acceptsWhole: accepts(fullScope), locate, normalPeers}));
} finally { s.close(); }
'''


def verify_quote(archive, fp, target):
    need(target in fp, 'FROZEN_SHA_MISSING')
    source = fp[target]
    need(digest(source) == target, 'INPUT_SHA_CHANGED')
    with tempfile.TemporaryDirectory(prefix='pov-be1-quote-') as temp:
        root = Path(temp)
        with zipfile.ZipFile(archive) as package:
            package.extractall(root)
        pkg = root / 'ReadingLite'
        with launch(pkg, root) as host:
            need(host('list').get('value') == [], 'START_NOT_EMPTY')
            version = host('import', path=str(source)).get('value')
            need(isinstance(version, str), 'DISTINCT_IMPORT')
            summary = host('open', version=version, includeBlocks=False).get('value', {})
            page = host('page', version=version, page=4).get('value', {})
            need(summary.get('sha') == page.get('sha') == target and summary.get('version') == version
                 and page.get('version') == version and page.get('page') == 4
                 and summary.get('pageCount') == 55, 'LONG_DOCUMENT_IDENTITY')
            b = next((b for b in page['blocks'] if b['block'] == 'b770'), None)
            need(b is not None, 'QUOTE_BLOCK_MISSING')
        env = {k: os.environ[k] for k in ('SystemRoot', 'WINDIR') if k in os.environ}
        result = subprocess.run([str(pkg / 'runtime/node.exe'), '--input-type=module', '-e', QUOTE_PROBE,
            str(root / 'reading-lite-test-library'), version, target, b['id']], cwd=pkg,
            env=dict(env, TEMP=temp, TMP=temp), capture_output=True, encoding='utf-8', timeout=20)
        need(result.returncode == 0, 'QUOTE_PROBE_FAILED')
        evidence = json.loads(result.stdout)
        isolated = b['text'].strip()
        need(len(isolated) == 1 and unicodedata.category(isolated) == 'Co', 'QUOTE_WITNESS_CHANGED')
        need(evidence['privateOnly'] and evidence['normalPeers'] > 0
             and all(b[k] == evidence[k] for k in ('textQuality', 'quoteEligible')),
             'QUOTE_WITNESS_CHANGED')
        need(digest(source) == target, 'INPUT_SHA_CHANGED')
    need(not root.exists(), 'TEMP_TEST_LIBRARY_NOT_REMOVED')
    passed = (evidence['pageOnly'] and evidence['textQuality'] == 'degraded'
              and evidence['pageError'] == 'UNSUPPORTED_TEXT_ENCODING'
              and not any(evidence[k] for k in ('quoteEligible', 'inPage', 'inWhole', 'acceptsPage', 'acceptsWhole'))
              and evidence['locate'] == 'CITATION_TEXT_UNRELIABLE')
    return dict(result='PASS' if passed else 'FAIL', target=target, tempRemoved=True, **evidence)


def digest(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--zip', type=Path, required=True, help='trusted local candidate only')
    ap.add_argument('--target', required=True, help='complete SHA of the designated 55-page PDF')
    mode = ap.add_mutually_exclusive_group(required=True)
    mode.add_argument('--over-limit', help='complete SHA of the page-limit control')
    mode.add_argument('--quote-only', action='store_true', help='replay the BE1 quotation regression')
    args = ap.parse_args()
    try:
        archive, fp = args.zip.resolve(strict=True), discover(BOX)
        evidence = (verify_quote(archive, fp, args.target) if args.quote_only else
                    verify(archive, fp, args.target, args.over_limit))
        print(json.dumps(evidence))
        return int(evidence['result'] != 'PASS')
    except Exception as exc:
        # Allow only stage tokens; other failures can contain a private path or a PDF string.
        message = str(exc)
        print(json.dumps({'result': 'FAIL', 'code': message if re.fullmatch(r'[A-Z][A-Z_]{1,80}', message)
                          else 'BE1_CHECK_FAILED'}))
        return 1


if __name__ == '__main__':
    raise SystemExit(main())

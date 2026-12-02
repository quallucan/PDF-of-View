"""Offline packaged generation verification; accepts two frozen local SHAs, never prints their text."""
import argparse
import json
import os
from pathlib import Path
import re
import runpy
import subprocess
import tempfile
import uuid

from corpus import BOX, discover

SUPPORT = runpy.run_path(str(Path(__file__).with_name('be2-check.py')))
need, digest, unpack, launch, child_env = (SUPPORT[k] for k in ('need', 'digest', 'unpack', 'launch', 'child_env'))
FIXTURE = Path(__file__).with_name('be3-fixture.mjs').resolve()
DEMO = '8b3c49197a7de1240b2cbde26bf74ee524b34587bfb90f97d34df2bb5db736b9'
# Do not use the shutdown guard during the legitimate spawn of the bundled Pi worker.
# Even if a networking attempt were caught by the app, it would fail this run at exit.
NO_NETWORK = '''
const { syncBuiltinESMExports } = require('node:module');
let attempts = 0;
const deny = () => { attempts++; throw Error('NETWORK_NOT_PERMITTED'); };
globalThis.fetch = deny;
require('node:net').Socket.prototype.connect = deny;
require('node:tls').connect = deny;
for (const name of ['node:http', 'node:https']) {
  const m = require(name); m.request = m.get = deny;
}
syncBuiltinESMExports();
process.on('exit', () => { if (attempts) process.exitCode = 3; });
'''


def verify(archive, shas):
    paths = discover(BOX)
    need(len(set(shas)) == 2 and all(x in paths and digest(paths[x]) == x for x in shas), 'FROZEN_SHAS_EXPECTED')
    with tempfile.TemporaryDirectory(prefix='pov-be3-generation-') as temp:
        root = Path(temp)
        pkg = unpack(archive, root)
        (root / 'offline.cjs').write_text(SUPPORT['OFFLINE'], encoding='ascii')
        (root / 'no-network.cjs').write_text(NO_NETWORK, encoding='ascii')
        demo_turn = str(uuid.uuid4())
        valid = dict(name='Fixture only', action='card', range='page', prompt='Local fixed protocol test', format='card_json')
        with launch(pkg, root) as host:
            need(host('list') == {'value': []}, 'TEST_LIBRARY_NOT_EMPTY')
            cap = host('capabilities').get('value', {})
            need(cap == dict(kind='fixture', provider='reading-lite-offline', model='fixture-v1', api='openai-completions',
                             tools=0, maxRequests=1, externalExchange=False), 'DEFAULT_ROUTE_OR_CAPABILITIES')
            doc = [host('import', path=str(paths[x]))['value'] for x in shas]
            for v, sha, pages in zip(doc, shas, (55, 9)):
                o = host('open', version=v, includeBlocks=False)['value']
                need((o['version'], o['sha'], o['pageCount'], o['turnCount']) == (v, sha, pages, 0), 'SOURCE_IDENTITY')
            demo = host('import', path=str(pkg / 'sample/conference-review.pdf'))['value']
            expected = dict(version=demo, page=1, action='card')
            need(len(set([*doc, demo])) == 3, 'DISTINCT_VERSIONS')
            need(host('send', id=str(uuid.uuid4()), **expected, profile=dict(valid, tools=[])) ==
                 {'error': 'INVALID_READING_PROFILE'}, 'PROFILE_TOOL_OVERRIDE')
            need(host('send', id=str(uuid.uuid4()), **expected, provider='openai') == {'error': 'INVALID_TURN'}, 'IPC_PROVIDER_OVERRIDE')
            need(host('send', id=demo_turn, **expected, profile=valid)['value']['state'] == 'ok', 'FIXTURE_CARD_FAILED')
            view = host('open', version=demo, includeBlocks=False)['value']
            need(view['sha'] == DEMO and view['turnCount'] == 1 and view['turns'][0]['model'] == 'pi-ai/reading-lite-offline/fixture-v1',
                 'FIXTURE_NOT_ISOLATED')
            failed = host('send', id=str(uuid.uuid4()), version=doc[0], page=1, action='card')['value']
            need(failed['reason'] == 'FIXTURE_SAMPLE_ONLY', 'FIXTURE_USED_FOR_USER_PDF')
        ab = [value for pair in zip(doc, shas) for value in pair]
        p = subprocess.run([str(pkg / 'runtime/node.exe'), '--require', str(root/'no-network.cjs'), str(FIXTURE),
                            str(root / 'reading-lite-test-library'), *ab], cwd=pkg, env=child_env(root),
                           capture_output=True, text=True, encoding='utf-8', timeout=45)
        relay = json.loads(p.stdout)
        need(p.returncode == 0, relay.get('code', 'RELAY_FIXTURE_ERROR'))
        need(relay['calls'] == 10 and len(relay['failed']) == 4 and relay['exactWire'], 'EXCHANGE_COUNT')
        db = root / 'reading-lite-test-library/reading-lite.sqlite'
        before = digest(db)
        with launch(pkg, root, offline=True) as host:
            need(len(host('list')['value']) == 3 and host('capabilities')['value'] == cap, 'OFFLINE_REOPEN_IDENTITY')
            for i, v in enumerate(doc):
                view = host('open', version=v, includeBlocks=False)['value']
                item = relay['successes'][i]
                ts = {t['id']: t for t in view['turns']}
                own, other = ('A', 'B') if i == 0 else ('B', 'A')
                need(view['sha'] == shas[i] and f'BE3_{own}_LOCAL_REPLY' in view['chat'] and
                     f'BE3_{other}_LOCAL_REPLY' not in view['chat'] and ts[item['ask']]['model'] == relay['model'],
                     'OFFLINE_REOPEN_HISTORY')
                if i == 1:
                    need(all(ts[x]['state'] == 'failed' for x in relay['failed']) and
                         ts[relay['cancelled']]['state'] == 'cancelled', 'FAILED_CANCELLED_HISTORY')
                hit = host('locate', version=v, turn=item['card'], e='e1')['value']
                need((hit['id'], hit['sha'], hit['page']) == (item['block'], shas[i], 1), 'REOPEN_QUOTE')
        need(digest(db) == before, 'READ_ONLY_REOPEN_CHANGED_DB')
        need(all(digest(paths[x]) == x for x in shas), 'INPUT_SHA_CHANGED')
    need(not root.exists(), 'TEMP_NOT_REMOVED')
    return dict(result='PASS', samples=[dict(sha=k, version=v) for k,v in zip(shas, doc)], demo=demo,
                demoTurn=demo_turn, relay=relay, offlineReopen=True, tempRemoved=True)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--zip', required=True, type=Path)
    ap.add_argument('--a', required=True)
    ap.add_argument('--b', required=True)
    a = ap.parse_args()
    try:
        print(json.dumps(verify(a.zip.resolve(strict=True), [a.a, a.b])))
    except Exception as e:
        code = str(e)
        print(json.dumps({'result':'ERROR', 'code': code if re.fullmatch(r'[A-Z][A-Z_0-9]{1,74}', code) else 'BE3_CHECK_ERROR'}))
        return 1
    return 0


if __name__ == '__main__':
    raise SystemExit(main())

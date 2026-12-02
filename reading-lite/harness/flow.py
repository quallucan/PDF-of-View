"""PDF-of-View development workflow. Single operator; append-only progress, no product actions."""
import argparse
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
ORDER = 'P0 BE1 BE2 BE3 BE4 GB FE1 FE2 FE3 GF V1 GR'.split()
GATES = {'GB', 'GF', 'GR'}
NORMAL = {('ready','begin'):'working', ('working','submit'):'review', ('review','accept'):'done', ('review','reject'):'fix', ('fix','begin'):'working'}
GATE = {('ready','request'):'awaiting_user', ('awaiting_user','approve'):'done', ('awaiting_user','decline'):'changes', ('changes','request'):'awaiting_user'}


def step(state, unit, action):
    current = next((u for u in ORDER if state[u] != 'done'), None)
    if unit != current or unit not in ORDER:
        raise ValueError(f'locked or unknown unit: {unit}; current: {current}')
    if unit in GATES and state[unit] == 'changes' and action.startswith('return:'):
        dest = action.partition(':')[2]
        if dest not in ORDER[:ORDER.index(unit)] or dest in GATES: raise ValueError('invalid rework target')
        for u in ORDER[ORDER.index(dest):]: state[u] = 'ready'
        state[dest] = 'fix'
        return
    target = (GATE if unit in GATES else NORMAL).get((state[unit], action))
    if not target:
        raise ValueError(f'{unit}: {action} not allowed from {state[unit]}')
    state[unit] = target


def replay(root):
    state = dict.fromkeys(ORDER, 'ready')
    events = sorted((root/'events').glob('*.json'))
    for i, p in enumerate(events, 1):
        if p.name != f'{i:05}.json': raise ValueError('event sequence gap')
        e = json.loads(p.read_text(encoding='utf8'))
        note = root/'records'/e['note']
        if note.parent.resolve() != (root/'records').resolve() or hashlib.sha256(note.read_bytes()).hexdigest() != e['sha256']: raise ValueError('record changed or missing')
        step(state, e['unit'], e['action'])
    return state, len(events)


def main():
    ap = argparse.ArgumentParser(description=__doc__); ap.add_argument('cmd',choices=['status','check','record']); ap.add_argument('unit',nargs='?'); ap.add_argument('action',nargs='?'); ap.add_argument('note',nargs='?'); a = ap.parse_args()
    state,n = replay(ROOT)
    if a.cmd == 'status':
        current = next((u for u in ORDER if state[u]!='done'), None)
        print(json.dumps({'current':current,'state':{u:(v if u==current or v=='done' else 'locked') for u,v in state.items()}})); return
    step(state,a.unit,a.action)
    if a.cmd == 'record':
        if not a.note or Path(a.note).name != a.note: raise ValueError('supply a record filename under records/')
        p = ROOT/'records'/a.note
        if p.suffix!='.md' or not p.read_text(encoding='utf8').strip():raise ValueError('nonempty Markdown evidence required')
        data = dict(unit=a.unit,action=a.action,note=a.note,sha256=hashlib.sha256(p.read_bytes()).hexdigest()); (ROOT/'events').mkdir(exist_ok=True)
        with (ROOT/'events'/f'{n+1:05}.json').open('x',encoding='utf8') as out:json.dump(data,out)
    print(a.unit,state[a.unit])

if __name__=='__main__':
    try:main()
    except (ValueError, OSError, KeyError) as e:raise SystemExit(str(e))

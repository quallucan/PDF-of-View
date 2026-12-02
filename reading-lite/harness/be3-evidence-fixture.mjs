// Copyright (c) 2026 quallucan · MIT
// Verify actual Store / Reader / worker request and replay; outputs never contain paper text.
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const mod = (name) => import(pathToFileURL(resolve(`app/${name}.mjs`)).href);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function need(ok, code) {
  if (!ok) throw Error(code);
}
const data = (metric, result, condition = null) => ({
  data: [
    { e: 'e1', metric, result, condition, comparison: null, uncertainty: null },
  ],
});
const fact = (text) => ({ claims: [{ kind: 'fact', text, e: 'e1' }] });
const route = { kind: 'provider', provider: 'openai', model: 'gpt-4.1-mini' };
const selections = [
  ['D', 1],
  ['E', 1],
  ['E', 2],
  ['E', 3],
  ['E', 4],
  ['B', 2],
  ['A', 1],
];
const controlSelections = (key, pages) => [
  ...Array.from({ length: pages }, (_, i) => [key, i + 1]),
  ['B', 2],
  ['A', 1],
];
function bareCases(bare) {
  return [
    ['bare-fact', 'B', 2, fact(`The cited value was ${bare}.`), null, bare],
    ['bare-reference', 'B', 2, fact('该引文给出了原值。'), null, bare],
    ['digits-volts', 'B', 2, fact('电压为10伏。'), 'CARD_NUMBER', bare],
    ['han-volts', 'B', 2, fact('电压为十伏。'), 'CARD_NUMBER', bare],
    ['han-spelled', 'B', 2, fact('时长为十二毫秒。'), 'CARD_NUMBER', bare],
    ['han-mixed', 'B', 2, fact('时长为十二 ms。'), 'CARD_NUMBER', bare],
  ];
}
function fCases(bare) {
  const delay = (condition, result = '12.5 ms') =>
    data('delay', result, `${condition} K`);
  const stated = fact('At 40 K the delay was 12.5 ms.');
  return [
    ['alternative-first', 'F', 1, delay(20), 'CARD_DATA'],
    ['alternative-last', 'F', 1, delay(40), 'CARD_DATA'],
    ['alternative-fact', 'F', 1, stated, 'CARD_NUMBER'],
    ['reversed-first', 'F', 2, delay(40), 'CARD_DATA'],
    ['reversed-last', 'F', 2, delay(20), 'CARD_DATA'],
    ['both-first-row', 'F', 3, delay(20, '8 ms')],
    ['both-second-fact', 'F', 3, stated],
    ['both-cross-row', 'F', 3, delay(40, '8 ms'), 'CARD_DATA'],
    ['question-row', 'F', 4, delay(40), 'CARD_DATA'],
    ['question-fact', 'F', 4, stated, 'CARD_NUMBER'],
    ['stated-row', 'F', 5, delay(40)],
    ['stated-fact', 'F', 5, stated],
    ...bareCases(bare),
  ];
}
function gCases(bare) {
  const weighed = data('recorded value', '8 mg', '20 K');
  const mass = data('sample mass', '8 mg', '20 K');
  return [
    ['weighed-result', 'G', 1, weighed],
    ['weighed-prediction', 'G', 2, weighed, 'CARD_DATA'],
    ['clipped-prediction', 'G', 2, weighed, 'CARD_DATA', '8 mg at 20 K'],
    ['prediction-reference', 'G', 2, fact('可查阅原文。')],
    ['mass-prediction', 'G', 3, mass, 'CARD_DATA'],
    ['mass-result', 'G', 4, mass],
    ['condition-first', 'G', 5, weighed, 'CARD_DATA'],
    ['condition-first-result', 'G', 6, weighed],
    // Five of the frozen B2 controls; the full six still run with F.
    ...bareCases(bare).filter(([label]) => label !== 'han-spelled'),
  ];
}
function hCases(bare) {
  const weighed = (condition) => data('recorded value', '8 mg', condition);
  const mass = (condition) => data('sample mass', '8 mg', condition);
  const originalValue = data('recorded value', bare);
  const paraphrase = '该块给出一个原值。';
  const note = {
    ...originalValue,
    claims: [{ kind: 'analysis', text: paraphrase, e: 'e1' }],
  };
  return [
    ['exact', 'H', 1, weighed('20 K')],
    ['exact-full', 'H', 1, weighed('at 20 K')],
    ['bound-full', 'H', 2, weighed('under 20 K')],
    ['bound-value', 'H', 2, weighed('20 K'), 'CARD_DATA'],
    ['bound-short', 'H', 2, weighed('20 K'), 'CARD_DATA', '8 mg under 20 K'],
    ['bound-as-at', 'H', 2, weighed('at 20 K'), 'CARD_DATA'],
    ['bound-neutral', 'H', 2, fact('可查阅原文。')],
    ['named', 'H', 3, weighed('Condition R')],
    ['named-swapped', 'H', 3, weighed('Condition S'), 'CARD_DATA'],
    ['front-bound-full', 'H', 4, mass('Under 20 K')],
    ['front-bound-value', 'H', 4, mass('20 K'), 'CARD_DATA'],
    ['front-bound-fact', 'H', 4, fact('Under 20 K the sample mass was 8 mg.')],
    [
      'front-bound-as-at',
      'H',
      4,
      fact('At 20 K the sample mass was 8 mg.'),
      'CARD_NUMBER',
    ],
    ['bare-row', 'B', 2, originalValue, null, bare],
    ['bare-reference', 'B', 2, fact('该引文给出了原值。'), null, bare],
    ['bare-paraphrase', 'B', 2, fact(paraphrase), 'CARD_NUMBER', bare],
    ['bare-reading-note', 'B', 2, note, null, bare, false],
    ['han-volts', 'B', 2, fact('电压为十伏。'), 'CARD_NUMBER', bare],
  ];
}
async function run(s, phase, docs, known) {
  const { configuredPi } = await mod('pi-bridge'),
    { Reader } = await mod('reader');
  let ready,
    wire,
    fault,
    calls = 0;
  const r = new Reader(
    s,
    configuredPi(route, async ({ url, method, redirect, body }, signal) => {
      calls++;
      try {
        const p = JSON.parse(body.messages[1].content),
          { page, args, reply } = ready;
        need(
          !signal.aborted &&
            url === 'https://api.openai.com/v1/chat/completions' &&
            method === 'POST' &&
            redirect === 'error' &&
            body.model === route.model &&
            body.store === false &&
            body.tool_choice === 'none' &&
            !Object.hasOwn(body, 'tools') &&
            body.messages.length === 2 &&
            p.action === args.action &&
            p.question === args.question &&
            same(
              p.blocks,
              page.blocks
                .filter((b) => b.quoteEligible)
                .map(({ block, text }) => ({ block, text })),
            ),
          'WRONG_REQUEST_WIRE',
        );
        wire = p.history;
        const f = {
          choices: [
            { index: 0, delta: { content: reply }, finish_reason: 'stop' },
          ],
        };
        return new Response(`data: ${JSON.stringify(f)}\n\ndata: [DONE]\n\n`, {
          headers: { 'content-type': 'text/event-stream' },
        });
      } catch (e) {
        fault = e;
        throw e;
      }
    }),
  );
  const stored = (key) => s.turns(docs[key].version);
  function pageAt(key, n) {
    const d = docs[key],
      p = s.page(d.version, n);
    need(
      p.sha === d.sha && p.parse === d.parse && p.page === n,
      'SCOPE_IDENTITY',
    );
    return p;
  }
  async function send(key, n, action, reply) {
    const args = {
      id: randomUUID(),
      version: docs[key].version,
      action,
      page: n,
      question:
        action === 'card'
          ? null
          : docs.H
            ? 'Check this page only.'
            : 'Verify local evidence history',
    };
    ready = { page: pageAt(key, n), args, reply };
    const prev = calls,
      response = await r.send(args);
    if (fault) throw fault;
    const row = stored(key).find((t) => t.id === args.id);
    need(
      calls === prev + 1 &&
        row?.state === response.state &&
        row.reason === (response.reason ?? null) &&
        row.model === `pi-ai/openai/${route.model}`,
      'TURN_OR_EXCHANGE_MISSING',
    );
    return row;
  }
  if (phase === 'cards') {
    need(
      Object.keys(docs).every((k) => stored(k).length === 0),
      'DIRTY_CARD_DB',
    );
    const b98 = pageAt('B', 2).blocks.find(
      (b) => b.block === 'b98' && b.quoteEligible,
    );
    const bare = b98?.text.trim();
    need(/^[+−-]?\d+\.\d+$/u.test(bare ?? ''), 'REAL_BARE_BLOCK_NOT_FOUND');
    const cases = docs.D
      ? [
          ['good-row', 'D', 1, data('delay', '12.5 ms', '20 K')],
          ['bad-row', 'D', 1, data('delay', '12.5 ms', '40 K'), 'CARD_DATA'],
          [
            'good-fact',
            'D',
            1,
            fact('At 20 K the measured delay was 12.5 ms.'),
          ],
          [
            'bad-fact',
            'D',
            1,
            fact('At 40 K the measured delay was 12.5 ms.'),
            'CARD_NUMBER',
          ],
          [
            'invented-fact',
            'D',
            1,
            fact('At 60 K the measured delay was 12.5 ms.'),
            'CARD_NUMBER',
          ],
          ['word-full', 'E', 1, data('measured delay', '12 milliseconds')],
          ['word-removed', 'E', 1, data('measured delay', '12'), 'CARD_DATA'],
          [
            'word-cut-quote',
            'E',
            1,
            data('measured delay', '12'),
            'CARD_EVIDENCE',
            '12',
          ],
          ['symbol-full', 'E', 2, data('measured delay', '12 ms')],
          ['symbol-removed', 'E', 2, data('measured delay', '12'), 'CARD_DATA'],
          ['count', 'E', 3, data('event count', '12')],
          ['rise-own', 'E', 4, data('rise time', '8 ms')],
          ['fall-own', 'E', 4, data('fall time', '9 ms')],
          ['rise-swapped', 'E', 4, data('rise time', '9 ms'), 'CARD_DATA'],
          ['fall-swapped', 'E', 4, data('fall time', '8 ms'), 'CARD_DATA'],
          [
            'bare-fact',
            'B',
            2,
            fact(`The cited value was ${bare}.`),
            null,
            bare,
          ],
          [
            'word-added',
            'B',
            2,
            fact(`The cited value was ${bare} milliseconds.`),
            'CARD_NUMBER',
            bare,
          ],
          [
            'symbol-added',
            'B',
            2,
            fact(`The cited value was ${bare} ms.`),
            'CARD_NUMBER',
            bare,
          ],
        ]
      : (docs.H ? hCases : docs.G ? gCases : fCases)(bare);
    const cards = [];
    for (const [
      label,
      key,
      page,
      fields,
      want,
      excerpt,
      shouldReplay = !want,
    ] of cases) {
      const p = pageAt(key, page),
        b = key === 'B' ? b98 : p.blocks[0];
      need(
        b?.quoteEligible && (key === 'B' || p.blocks.length === 1),
        'ROLE_BLOCK_MISSING',
      );
      const quote = excerpt ?? b.text;
      const card = {
        v: 1,
        question: null,
        object: null,
        method: null,
        claims: [],
        data: [],
        limits: [],
        evidence: [{ id: 'e1', block: b.block, quote }],
        ...fields,
      };
      const row = await send(key, page, 'card', JSON.stringify(card));
      need(same(wire, []), 'INITIAL_CARD_GOT_HISTORY');
      const hasAnswer =
        s.db
          .prepare('SELECT answer IS NOT NULL AS present FROM turn WHERE id=?')
          .get(row.id).present === 1;
      need(
        hasAnswer === (row.answer !== null) &&
          (!hasAnswer || same(row.answer, card)),
        'BODY_CHANGED',
      );
      let located = false;
      try {
        const hit = s.locate(docs[key].version, row.id, 'e1');
        need(
          hit.id === b.id &&
            hit.page === page &&
            hit.sha === docs[key].sha &&
            hit.parse === docs[key].parse &&
            hit.quote === quote &&
            hit.text.slice(hit.offset, hit.offset + quote.length) === quote,
          'LOCATION_CHANGED',
        );
        located = true;
      } catch (e) {
        if (e.message !== 'NO_SUCH_CITATION') throw e;
      }
      cards.push({
        label,
        source: key,
        page,
        id: row.id,
        blockId: b.id,
        state: row.state,
        reason: row.reason,
        hasAnswer,
        located,
        shouldAccept: !want,
        shouldReplay,
        passCase: want
          ? row.state === 'failed' &&
            row.reason === want &&
            !hasAnswer &&
            !located
          : row.state === 'ok' && hasAnswer && located,
      });
    }
    return { calls, cards };
  }
  need(phase === 'follow' && known.length === (docs.G ? 13 : 18), 'BAD_PHASE');
  const prior = Object.fromEntries(
    Object.keys(docs).map((k) => [k, stored(k)]),
  );
  const good = new Set(
    known.filter((x) => x.shouldReplay && x.state === 'ok').map((x) => x.id),
  );
  const labels = new Map(known.map((x) => [x.id, x.label]));
  const asks = [];
  const ranges = docs.D
    ? selections
    : docs.H
      ? controlSelections('H', 4)
      : docs.G
        ? controlSelections('G', 6)
        : controlSelections('F', 5);
  const reply = docs.H
    ? 'Local page check.'
    : 'Local evidence history fixture.';
  for (const [key, n] of ranges) {
    const before = prior[key],
      byId = new Map(before.map((t) => [t.id, t]));
    const intended = before
      .filter(
        (t) =>
          t.scope.page === n &&
          t.state === 'ok' &&
          (t.action === 'card'
            ? good.has(t.id)
            : t.scope.binding.historyIds.every((id) => good.has(id))),
      )
      .map((t) => t.id);
    const row = await send(key, n, 'ask', reply);
    const usedIds = row.scope.binding.historyIds;
    const used = usedIds.map((id) => byId.get(id));
    need(
      row.state === 'ok' &&
        row.answer === reply &&
        used.every((t) => t?.scope.page === n) &&
        row.scope.historyTurns === used.length &&
        same(
          wire,
          used.map(({ action, question, answer }) => ({
            action,
            question,
            answer,
          })),
        ),
      'WIRE_HISTORY_NOT_PERSISTED',
    );
    asks.push({
      label: `${key}${n}-follow`,
      source: key,
      page: n,
      id: row.id,
      state: row.state,
      reason: row.reason,
      usedIds,
      usedLabels: usedIds.map((id) => labels.get(id) ?? 'older-ask'),
      passCase: same(usedIds, intended),
    });
  }
  return {
    calls,
    asks,
    priorRowsUnchanged: Object.entries(prior).every(([k, ts]) =>
      same(stored(k).slice(0, ts.length), ts),
    ),
  };
}

try {
  const [phase, library, docs, known] = process.argv.slice(2),
    { openStore } = await mod('store');
  const s = openStore(library);
  try {
    console.log(
      JSON.stringify(await run(s, phase, JSON.parse(docs), JSON.parse(known))),
    );
  } finally {
    s.close();
  }
} catch (e) {
  console.log(
    JSON.stringify({
      code: /^[A-Z][A-Z_0-9]{1,65}$/u.test(e?.message)
        ? e.message
        : 'EVIDENCE_FIXTURE_ERROR',
    }),
  );
  process.exitCode = 1;
}

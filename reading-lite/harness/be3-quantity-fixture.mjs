// Copyright (c) 2026 quallucan · MIT
// Only labels, IDs, counts and state cross this fixture's stdout, never block text.
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const mod = (name) => import(pathToFileURL(resolve(`app/${name}.mjs`)).href);
function need(ok, code) {
  if (!ok) throw Error(code);
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const own = (s, input) => s.turns(input.version).find((x) => x.id === input.id);
const route = { kind: 'provider', provider: 'openai', model: 'gpt-4.1-mini' };
function input(doc, action, page) {
  return { id: randomUUID(), version: doc.version, action, page };
}
async function verify(s, docs) {
  const { configuredPi } = await mod('pi-bridge'),
    { Reader } = await mod('reader');
  let calls = 0,
    active,
    sent,
    fault;
  const generate = configuredPi(
    route,
    async ({ url, method, redirect, body }, signal) => {
      calls++;
      try {
        const { doc, args, reply } = active,
          page = s.page(args.version, args.page);
        const payload = JSON.parse(body.messages[1].content);
        need(
          !signal.aborted &&
            url === 'https://api.openai.com/v1/chat/completions' &&
            method === 'POST' &&
            redirect === 'error' &&
            body.model === route.model &&
            body.store === false &&
            body.tool_choice === 'none' &&
            !Object.hasOwn(body, 'tools') &&
            page.sha === doc.sha &&
            same(
              payload.blocks,
              page.blocks
                .filter((b) => b.quoteEligible)
                .map(({ block, text }) => ({ block, text })),
            ) &&
            payload.action === args.action &&
            payload.question === (args.question ?? null),
          'WRONG_REQUEST_WIRE',
        );
        sent = payload.history;
        const chunk = {
          choices: [
            { index: 0, delta: { content: reply }, finish_reason: 'stop' },
          ],
        };
        return new Response(
          `data: ${JSON.stringify(chunk)}\n\ndata: [DONE]\n\n`,
          {
            headers: { 'content-type': 'text/event-stream' },
          },
        );
      } catch (error) {
        fault = error;
        throw error;
      }
    },
  );
  const reader = new Reader(s, generate);
  async function turn(doc, args, reply) {
    const before = calls;
    active = { doc, args, reply };
    const r = await reader.send(args);
    if (fault) throw fault;
    const saved = own(s, args);
    need(
      calls === before + 1 &&
        saved?.state === r.state &&
        saved.reason === (r.reason ?? null) &&
        saved.model === `pi-ai/openai/${route.model}`,
      'TURN_OR_EXCHANGE_NOT_PERSISTED',
    );
    return saved;
  }
  const [a, b, c] = docs;
  const pdfBlock = (d, page, find) => {
    const x = s.page(d.version, page),
      bs = x.blocks.filter((y) => y.quoteEligible);
    need(x.sha === d.sha && x.page === page, 'DOC_PAGE_IDENTITY');
    const hit = find ? bs.find(find) : bs[0];
    need(hit && (find || bs.length === 1), 'FIXTURE_BLOCK_MISSING');
    return hit;
  };
  // Same real PDF, page, and block as the review. Keep the matched lexemes local.
  const b98 = pdfBlock(b, 2, (x) => x.block === 'b98');
  const decimal = /(?<![\p{L}\d.,+−-])[1-9]\d*\.\d+(?![\p{L}\d.,])/u;
  const full = b98.text.match(decimal)?.[0];
  need(full, 'REAL_DECIMAL_MISSING');
  const suffix = full.slice(full.indexOf('.'));
  const scan = [a, b].map((d) =>
    [1, 2].map(
      (p) =>
        s
          .page(d.version, p)
          .blocks.filter((x) => x.quoteEligible && decimal.test(x.text)).length,
    ),
  );
  const [r1, r2, r3, r4] = [1, 2, 3, 4].map((p) => pdfBlock(c, p));
  const cases = [
    ['R-correct', c, r1, '12.5 ms', 'Condition R'],
    ['S-correct', c, r1, '50 ms', 'Condition S'],
    ['leading-decimal', c, r2, '.5 ms', 'Condition T'],
    ['complete-unit', c, r3, '12 m/s', 'Condition U'],
    ['invented-value', c, r1, '999 ms', 'Condition R', 'CARD_DATA'],
    ['cut-unit', c, r3, '12 m', 'Condition U', 'CARD_DATA'],
    ['whereas-cross', c, r4, '12.5 ms', 'Condition S', 'CARD_DATA'],
    ['cut-result', c, r1, '.5 ms', 'Condition R', 'CARD_DATA'],
    ['cut-quote', c, r1, '.5 ms', null, 'CARD_EVIDENCE', '.5 ms'],
    ['and-under-cross', c, r1, '12.5 ms', 'Condition S', 'CARD_DATA'],
    ['and-under-reverse', c, r1, '50 ms', 'Condition R', 'CARD_DATA'],
    [
      'cut-local-context',
      c,
      r1,
      '12.5 ms',
      'Condition S',
      'CARD_DATA',
      '12.5 ms, and under Condition S',
    ],
    ['real-complete', b, b98, full, null, null, full],
    ['real-cut-result', b, b98, suffix, null, 'CARD_DATA', full],
  ];
  const cards = [],
    asks = [];
  for (const [
    label,
    doc,
    block,
    result,
    condition,
    error,
    quote = block.text,
  ] of cases) {
    const card = {
      v: 1,
      question: null,
      object: null,
      method: null,
      claims: [],
      data: [
        {
          // The old fixture's generic label made no measurement-name claim.
          // Preserve that for a literal/implicit value; name explicit metrics verbatim.
          metric:
            doc === b || result === '50 ms'
              ? 'recorded value'
              : block.page === 3
                ? 'speed'
                : 'delay',
          result,
          condition,
          comparison: null,
          uncertainty: null,
          e: 'e1',
        },
      ],
      limits: [],
      evidence: [{ id: 'e1', block: block.block, quote }],
    };
    const args = input(doc, 'card', block.page),
      saved = await turn(doc, args, JSON.stringify(card));
    need(same(sent, []), 'INITIAL_CARD_GOT_HISTORY');
    const hasAnswer = saved.answer !== null;
    const persisted =
      s.db
        .prepare('SELECT answer IS NOT NULL AS present FROM turn WHERE id=?')
        .get(args.id).present === 1;
    need(
      hasAnswer === persisted && (!hasAnswer || same(card, saved.answer)),
      'WRONG_SAVED_ANSWER',
    );
    let located = false;
    try {
      const x = s.locate(doc.version, args.id, 'e1');
      need(
        x.page === block.page &&
          x.id === block.id &&
          x.sha === doc.sha &&
          x.quote === quote &&
          x.text.slice(x.offset, x.offset + quote.length) === quote,
        'WRONG_LOCATED_QUOTE',
      );
      located = true;
    } catch (e) {
      if (e.message !== 'NO_SUCH_CITATION') throw e;
    }
    const passCase = error
      ? saved.state === 'failed' &&
        saved.reason === error &&
        !hasAnswer &&
        !located
      : saved.state === 'ok' && saved.reason === null && hasAnswer && located;
    cards.push({
      label,
      source: doc.name,
      id: args.id,
      page: block.page,
      blockId: block.id,
      state: saved.state,
      reason: saved.reason,
      expectedReason: error ?? null,
      hasAnswer,
      located,
      passCase,
    });
  }
  for (const [doc, page] of [
    [c, 1],
    [b, 2],
  ]) {
    const args = {
      ...input(doc, 'ask', page),
      question: 'Offline evidence check',
    };
    const intended = cards.filter(
      (x) =>
        x.source === doc.name && x.page === page && x.expectedReason === null,
    );
    const actual = cards.filter(
      (x) => x.source === doc.name && x.page === page && x.state === 'ok',
    );
    const history = (rows) =>
      rows.map((x) => ({
        action: 'card',
        question: null,
        answer: own(s, { version: doc.version, id: x.id }).answer,
      }));
    const saved = await turn(doc, args, 'Local evidence check only.');
    need(
      saved.state === 'ok' &&
        same(sent, history(actual)) &&
        same(
          saved.scope.binding.historyIds,
          actual.map((x) => x.id),
        ),
      'ACTUAL_HISTORY_NOT_ACCOUNTED',
    );
    const passCase =
      same(
        intended.map((x) => x.id),
        saved.scope.binding.historyIds,
      ) && same(sent, history(intended));
    asks.push({
      label: `${doc.name}-follow-up`,
      source: doc.name,
      id: args.id,
      page,
      state: saved.state,
      reason: saved.reason,
      usedIds: saved.scope.binding.historyIds,
      historyTurns: sent.length,
      passCase,
    });
  }
  need(calls === cards.length + asks.length, 'REQUEST_TOTAL');
  return { calls, scan, realBlock: b98.block, cards, asks };
}

try {
  const [lib, ...values] = process.argv.slice(2),
    { openStore } = await mod('store');
  const docs = ['A', 'B', 'control'].map((name, i) => ({
    name,
    version: values[i * 2],
    sha: values[i * 2 + 1],
  }));
  const s = openStore(lib);
  try {
    console.log(JSON.stringify(await verify(s, docs)));
  } finally {
    s.close();
  }
} catch (e) {
  console.log(
    JSON.stringify({
      code: /^[A-Z][A-Z0-9_]{1,64}$/.test(e?.message)
        ? e.message
        : 'QUANTITY_FIXTURE_ERROR',
    }),
  );
  process.exitCode = 1;
}

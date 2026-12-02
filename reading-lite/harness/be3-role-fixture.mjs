// Copyright (c) 2026 quallucan · MIT
// Run the actual bundled Pi path with one in-memory SSE per Turn. Emit only IDs and outcomes.
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const mod = (name) => import(pathToFileURL(resolve(`app/${name}.mjs`)).href);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function need(ok, code) {
  if (!ok) throw Error(code);
}
const cases = [
  ['measured-temp', 1, 'delay', '12.5 ms', '20 K'],
  ['unmeasured-temp', 1, 'delay', '12.5 ms', '40 K', null, null, false],
  ['measured-first', 2, 'delay', '12.5 ms', '20 K'],
  ['measured-second', 2, 'delay', '50 ms', '40 K'],
  ['cross-measurement', 2, 'delay', '12.5 ms', '40 K', null, null, false],
  ['sd-present', 3, 'measured delay', '12.5 ms', null, null, 'SD 0.2 ms'],
  ['sd-omitted', 3, 'measured delay', '12.5 ms'],
  ['sd-as-main', 3, 'measured delay', '0.2 ms', null, null, null, false],
  ['equal-distinct', 4, 'sample delay', '8 ms', null, '8 ms'],
  ['unequal-distinct', 5, 'sample delay', '8 ms', null, '9 ms'],
  ['one-position-once', 6, 'sample delay', '8 ms'],
  ['same-position-twice', 6, 'sample delay', '8 ms', null, '8 ms', null, false],
];
const route = { kind: 'provider', provider: 'openai', model: 'gpt-4.1-mini' };
async function exercise(s, phase, version, sha, known) {
  const { configuredPi } = await mod('pi-bridge'),
    { Reader } = await mod('reader');
  let calls = 0,
    pending,
    history,
    error;
  const r = new Reader(
    s,
    configuredPi(route, async ({ url, method, redirect, body }, signal) => {
      calls++;
      try {
        const { b, request, reply } = pending,
          user = JSON.parse(body.messages[1].content);
        need(
          !signal.aborted &&
            url === 'https://api.openai.com/v1/chat/completions' &&
            method === 'POST' &&
            redirect === 'error' &&
            !Object.hasOwn(body, 'tools') &&
            body.tool_choice === 'none' &&
            body.model === route.model &&
            body.store === false &&
            body.messages.length === 2 &&
            user.action === request.action &&
            user.question === request.question &&
            same(user.blocks, [{ block: b.block, text: b.text }]),
          'UNEXPECTED_WIRE',
        );
        history = user.history;
        const frame = JSON.stringify({
          choices: [
            { index: 0, delta: { content: reply }, finish_reason: 'stop' },
          ],
        });
        return new Response(`data: ${frame}\n\ndata: [DONE]\n\n`, {
          headers: { 'content-type': 'text/event-stream' },
        });
      } catch (e) {
        error = e;
        throw e;
      }
    }),
  );
  const block = (page) => {
    const p = s.page(version, page);
    need(
      p.page === page &&
        p.sha === sha &&
        p.blocks.length === 1 &&
        p.blocks[0].quoteEligible,
      'CONTROL_BLOCK_IDENTITY',
    );
    return p.blocks[0];
  };
  const stored = () => s.turns(version);
  async function send(b, action, question, reply) {
    const request = {
        id: randomUUID(),
        version,
        page: b.page,
        action,
        question,
      },
      before = calls;
    pending = { b, request, reply };
    const out = await r.send(request);
    if (error) throw error;
    const row = stored().find((x) => x.id === request.id);
    need(
      calls === before + 1 &&
        row?.state === out.state &&
        row.reason === (out.reason ?? null),
      'MISSED_REQUEST_OR_TURN',
    );
    return row;
  }
  if (phase === 'cards') {
    need(stored().length === 0, 'DIRTY_CARD_DATABASE');
    const cards = [];
    for (const [
      label,
      page,
      metric,
      result,
      condition = null,
      comparison = null,
      uncertainty = null,
      shouldAccept = true,
    ] of cases) {
      const b = block(page);
      const candidate = {
        v: 1,
        question: null,
        object: null,
        method: null,
        claims: [],
        limits: [],
        data: [{ metric, result, condition, comparison, uncertainty, e: 'e1' }],
        evidence: [{ id: 'e1', block: b.block, quote: b.text }],
      };
      const row = await send(b, 'card', null, JSON.stringify(candidate));
      need(same(history, []), 'CARD_USED_HISTORY');
      const hasAnswer =
        s.db
          .prepare('SELECT answer IS NOT NULL AS present FROM turn WHERE id=?')
          .get(row.id).present === 1;
      need(
        hasAnswer === (row.answer !== null) &&
          (!hasAnswer || same(row.answer, candidate)),
        'WRONG_PERSISTED_ANSWER',
      );
      let located = false;
      try {
        const hit = s.locate(version, row.id, 'e1');
        need(
          hit.id === b.id &&
            hit.sha === sha &&
            hit.page === page &&
            hit.offset === 0 &&
            hit.quote === b.text,
          'WRONG_QUOTE',
        );
        located = true;
      } catch (e) {
        if (e.message !== 'NO_SUCH_CITATION') throw e;
      }
      cards.push({
        label,
        id: row.id,
        page,
        blockId: b.id,
        state: row.state,
        reason: row.reason,
        shouldAccept,
        hasAnswer,
        located,
        passCase: shouldAccept
          ? row.state === 'ok' && hasAnswer && located
          : row.state === 'failed' &&
            row.reason === 'CARD_DATA' &&
            !hasAnswer &&
            !located,
      });
    }
    return { cards, calls };
  }
  need(
    ['follow', 'derive'].includes(phase) && known.length === cases.length,
    'BAD_PHASE',
  );
  const before = stored(),
    asks = [];
  need(
    before.length === known.length || before.length === known.length + 1,
    'BAD_PRIOR_HISTORY',
  );
  const byId = new Map(before.map((t) => [t.id, t]));
  const labels = new Map(known.map((t) => [t.id, t.label]));
  const pages = phase === 'derive' ? [1] : [1, 3, 4, 5];
  for (const page of pages) {
    const reply =
      phase === 'derive'
        ? 'Older answer depended on both cards.'
        : 'Local role check.';
    const args = await send(
      block(page),
      'ask',
      'Check role-bound history',
      reply,
    );
    const used = args.scope.binding.historyIds;
    need(
      args.state === 'ok' &&
        args.answer === reply &&
        args.scope.historyTurns === used.length,
      'ASK_NOT_COMPLETE',
    );
    const actual = used.map((id) => byId.get(id));
    need(
      actual.every((t) => t?.scope.page === page) &&
        same(
          history,
          actual.map(({ action, question, answer }) => ({
            action,
            question,
            answer,
          })),
        ),
      'PERSISTED_IDS_NOT_WIRE',
    );
    const intended = known
      .filter((t) => t.page === page && t.shouldAccept)
      .map((x) => x.id);
    asks.push({
      label: `page-${page}-follow`,
      id: args.id,
      page,
      state: args.state,
      reason: args.reason,
      used,
      usedLabels: used.map((id) => labels.get(id) ?? 'older-derived-ask'),
      passCase: same(used, intended),
    });
  }
  return {
    asks,
    calls,
    priorRowsUnchanged: same(stored().slice(0, before.length), before),
  };
}

try {
  const [phase, library, version, sha, known] = process.argv.slice(2),
    { openStore } = await mod('store');
  const s = openStore(library);
  try {
    console.log(
      JSON.stringify(await exercise(s, phase, version, sha, JSON.parse(known))),
    );
  } finally {
    s.close();
  }
} catch (e) {
  console.log(
    JSON.stringify({
      code: /^[A-Z][A-Z0-9_]{1,64}$/.test(e?.message)
        ? e.message
        : 'ROLE_FIXTURE_ERROR',
    }),
  );
  process.exitCode = 1;
}

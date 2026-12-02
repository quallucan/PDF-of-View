// Copyright (c) 2026 quallucan · MIT
// Disposable BE2 fixtures. Never log parsed text, request payloads, or sample paths.
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const need = (ok, code) => {
  if (!ok) throw Error(code);
};
const mod = (name) => import(pathToFileURL(resolve(`app/${name}.mjs`)).href);
const [action, library, version, sha, ...extra] = process.argv.slice(2);
const mark = {
  good: 'BE2_REPLAY_NORMAL_ASK',
  wrong: 'BE2_REPLAY_WRONG_PAGE_ASK',
  other: 'BE2_REPLAY_OTHER_PAPER_ASK',
  failed: 'BE2_REPLAY_FAILED_ASK',
  derived: 'BE2_CHAIN_R2_QUESTION',
  fresh: 'BE2_CHAIN_FRESH_QUESTION',
  next: 'BE2_CHAIN_NEXT_QUESTION',
};

async function run(s) {
  function page(v, expected, n) {
    const p = s.page(v, n);
    need(
      p.version === v && p.sha === expected && p.page === n,
      'FIXTURE_PAGE_IDENTITY',
    );
    return p;
  }
  function block(p, alias) {
    const b = p.blocks.find((x) => x.block === alias);
    need(
      b?.quoteEligible && b.page === p.page && b.text.trim().length > 0,
      'FIXTURE_BLOCK_UNAVAILABLE',
    );
    return {
      ...b,
      quote: Array.from(b.text.trim()).slice(0, 160).join('').trim(),
    };
  }
  function scope(b, n = b.page) {
    return {
      page: n,
      blocks: [b.block],
      label: `BE2 replay fixture: page ${n}`,
    };
  }
  async function saveCard(b, n = b.page) {
    const { acceptCard } = await mod('card');
    const id = randomUUID();
    const candidate = {
      v: 1,
      question: null,
      object: null,
      method: null,
      claims: [],
      data: [],
      limits: [],
      evidence: [{ id: 'e1', block: b.block, quote: b.quote }],
    };
    s.begin(id, version, 'card', null, scope(b, n));
    s.end(id, version, 'ok', acceptCard(JSON.stringify(candidate), [b]));
    const hit = s.locate(version, id, 'e1');
    need(
      hit.sha === sha && hit.id === b.id && hit.quote === b.quote,
      'FIXTURE_CARD_NOT_LOCATABLE',
    );
    return { turn: id, block: b.block, blockId: b.id };
  }
  function saveAsk(v, b, question, answer, state = 'ok') {
    const id = randomUUID();
    s.begin(id, v, 'ask', question, scope(b, 1));
    s.end(
      id,
      v,
      state,
      answer,
      state === 'failed' ? 'BE2_FIXTURE_FAILURE' : null,
    );
    return id;
  }
  const p1 = page(version, sha, 1),
    b1 = block(p1, 'b1');
  function offPage() {
    const b = block(page(version, sha, 2), 'b225');
    need(
      b.quote.length >= 10 && !p1.blocks.some((x) => x.text.includes(b.quote)),
      'OFF_PAGE_MARKER_NOT_DISTINCT',
    );
    return b;
  }
  if (action === 'legacy-seed') {
    const [otherVersion, otherSha] = extra,
      b225 = offPage();
    // Seed the independent old ask first, so it predates both wrong-page rows.
    const normalAsk = saveAsk(
      version,
      b1,
      mark.good,
      'BE2_REPLAY_NORMAL_ANSWER',
    );
    const normal = await saveCard(b1),
      wrongCard = await saveCard(b225, 1);
    const wrongAsk = saveAsk(
      version,
      b225,
      mark.wrong,
      `BE2_REPLAY_WRONG_ANSWER ${b225.quote}`,
    );
    const otherAsk = saveAsk(
      otherVersion,
      block(page(otherVersion, otherSha, 1), 'b1'),
      mark.other,
      'BE2_REPLAY_OTHER_ANSWER',
    );
    const failed = saveAsk(
      version,
      b1,
      mark.failed,
      'BE2_REPLAY_FAILURE_BODY',
      'failed',
    );
    return { normal, wrongCard, normalAsk, wrongAsk, otherAsk, failed };
  }
  if (action.startsWith('chain-')) {
    const [variant] = extra,
      wrong = variant === 'wrong',
      b225 = offPage();
    need(wrong || variant === 'healthy', 'CHAIN_VARIANT');
    if (action === 'chain-seed') {
      const good = saveAsk(version, b1, mark.good, 'BE2_CHAIN_NORMAL_ANSWER');
      const bad = wrong
        ? saveAsk(
            version,
            b225,
            mark.wrong,
            `BE2_CHAIN_WRONG_ANSWER ${b225.quote}`,
          )
        : null;
      return { good, bad };
    }
    const question = {
      'chain-r2': mark.derived,
      'chain-probe': mark.fresh,
      'chain-next': mark.next,
    }[action];
    need(question, 'UNKNOWN_CHAIN_PHASE');
    const earlier = s.turns(version),
      blocks = p1.blocks
        .filter((b) => b.quoteEligible)
        .map(({ block, text }) => ({ block, text }));
    const { Reader } = await mod('reader');
    let calls = 0,
      received;
    const r = new Reader(s, async ({ messages }) => {
      calls++;
      const request = JSON.parse(messages[0].content);
      need(
        JSON.stringify(request.blocks) === JSON.stringify(blocks) &&
          !request.blocks.some((b) => b.text.includes(b225.quote)) &&
          !request.question.includes(b225.quote),
        'CHAIN_CURRENT_PAGE_CONTAINED_EXCERPT',
      );
      received = request.history;
      // R2 copies only what it actually received; this is not a manually forged row.
      return action === 'chain-r2'
        ? `BE2_CHAIN_R2_ANSWER ${received.at(-1)?.answer}`
        : 'BE2_CHAIN_NEW_ANSWER';
    });
    const id = randomUUID();
    const result = await r.send({
      id,
      version,
      action: 'ask',
      page: 1,
      question,
    });
    need(
      result.state === 'ok' && calls === 1 && Array.isArray(received),
      'CHAIN_CALLBACK_NOT_ONCE',
    );
    const t = s.turns(version).find((x) => x.id === id);
    need(
      t?.state === 'ok' &&
        t.scope.page === 1 &&
        t.scope.binding?.sha === sha &&
        t.scope.binding?.parse === p1.parse &&
        JSON.stringify(t.scope.blocks) ===
          JSON.stringify(blocks.map((b) => b.block)) &&
        t.scope.historyTurns === received.length,
      'CHAIN_SAVED_SCOPE_MISMATCH',
    );
    const usedIds = received.map(({ action, question, answer }) => {
      const matches = earlier.filter(
        (x) =>
          x.action === action && x.question === question && x.answer === answer,
      );
      need(matches.length === 1, 'CHAIN_HISTORY_ID_UNCLEAR');
      return matches[0].id;
    });
    const has = (q) => received.some((x) => x.question === q);
    return {
      turn: id,
      calls,
      count: received.length,
      usedIds,
      normal: has(mark.good),
      wrong: has(mark.wrong),
      derived: has(mark.derived),
      fresh: has(mark.fresh),
      historyExcerpt: received.some(
        (x) => typeof x.answer === 'string' && x.answer.includes(b225.quote),
      ),
      savedExcerpt: t.answer.includes(b225.quote),
      savedIds: t.scope.binding.historyIds ?? null,
    };
  }
  if (action === 'bound-seed') {
    return {
      stale: await saveCard(b1),
      normal: await saveCard(block(p1, 'b3')),
    };
  }
  if (action === 'bound-drift') {
    // Only the copy in this scenario is ever passed to this branch. Simulate a stale block ID.
    const row = s.db
      .prepare('SELECT blocks FROM source WHERE version=?')
      .get(version);
    const blocks = JSON.parse(row.blocks),
      target = blocks.find((x) => x.block === 'b1');
    need(target?.id === b1.id, 'DRIFT_BLOCK_MISSING');
    target.id = randomUUID();
    need(
      s.db
        .prepare('UPDATE source SET blocks=? WHERE version=?')
        .run(JSON.stringify(blocks), version).changes === 1,
      'DRIFT_NOT_APPLIED',
    );
    return { before: b1.id, after: target.id };
  }
  need(
    ['legacy-replay', 'bound-replay'].includes(action),
    'UNKNOWN_REPLAY_PHASE',
  );
  const otherPage = action === 'legacy-replay' ? offPage() : null;
  const expected = p1.blocks
    .filter((b) => b.quoteEligible)
    .map(({ block, text }) => ({ block, text }));
  const { Reader } = await mod('reader');
  let calls = 0,
    history;
  const reader = new Reader(s, async ({ messages }) => {
    calls++;
    const seen = JSON.parse(messages[0].content);
    need(
      JSON.stringify(seen.blocks) === JSON.stringify(expected) &&
        (!otherPage ||
          !seen.blocks.some((b) => b.text.includes(otherPage.quote))),
      'CURRENT_SCOPE_NOT_MATCHED',
    );
    history = seen.history;
    return 'BE2 local protocol fixture';
  });
  const sent = await reader.send({
    id: randomUUID(),
    version,
    action: 'ask',
    page: 1,
    question: 'BE2_REPLAY_TEST_QUESTION',
  });
  need(
    sent.state === 'ok' && calls === 1 && Array.isArray(history),
    'LOCAL_FIXTURE_NOT_CALLED_ONCE',
  );
  const hasAsk = (q) =>
    history.some((t) => t.action === 'ask' && t.question === q);
  const hasCard = (alias) =>
    history.some(
      (t) =>
        t.action === 'card' && t.answer.evidence.some((e) => e.block === alias),
    );
  if (otherPage) {
    return {
      calls,
      count: history.length,
      goodCard: hasCard('b1'),
      goodAsk: hasAsk(mark.good),
      wrongAsk: hasAsk(mark.wrong),
      wrongCard: hasCard('b225'),
      otherAsk: hasAsk(mark.other),
      failed: hasAsk(mark.failed),
      offPageExcerpt: history.some(
        (t) =>
          typeof t.answer === 'string' && t.answer.includes(otherPage.quote),
      ),
    };
  }
  return {
    calls,
    count: history.length,
    staleCard: hasCard('b1'),
    goodCard: hasCard('b3'),
  };
}

try {
  const { openStore } = await mod('store');
  const store = openStore(library);
  try {
    console.log(JSON.stringify(await run(store)));
  } finally {
    store.close();
  }
} catch (error) {
  const code = /^[A-Z][A-Z_]{1,79}$/.test(error?.message)
    ? error.message
    : 'BE2_REPLAY_FIXTURE_ERROR';
  console.log(JSON.stringify({ code }));
  process.exitCode = 1;
}

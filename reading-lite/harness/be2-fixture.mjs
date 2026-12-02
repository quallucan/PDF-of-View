// Copyright (c) 2026 quallucan · MIT
// Harness only: inject deterministic local turns, never a real model. Emit IDs and assertions, not PDF text.
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const need = (ok, stage) => {
  if (!ok) throw Error(stage);
};
const mod = (name) => import(pathToFileURL(resolve(`app/${name}.mjs`)).href);
const scopeFor = ({ page, block }) => ({
  page,
  label: `BE2 fixture page ${page}`,
  blocks: [block],
});
const cardFor = ({ block, quote }) => ({
  v: 1,
  question: null,
  object: null,
  method: null,
  claims: [],
  data: [],
  limits: [],
  evidence: [{ id: 'e1', block, quote }],
});
function blockFor(store, version, sha, page) {
  const p = store.page(version, page);
  need(
    p.sha === sha && p.version === version && p.page === page,
    'PAGE_IDENTITY',
  );
  const b = p.blocks.find(
    (x) =>
      x.quoteEligible &&
      x.text.trim().length >= 10 &&
      x.text.trim().length <= 200 &&
      /\p{L}/u.test(x.text),
  );
  need(b, 'NO_FIXTURE_BLOCK');
  return {
    sha,
    parse: p.parse,
    page,
    block: b.block,
    id: b.id,
    quote: b.text.trim(),
  };
}

async function run(path, a, shaA, b, shaB) {
  const { openStore } = await mod('store'),
    { Reader } = await mod('reader');
  const store = openStore(path);
  try {
    const [ba, bb] = [blockFor(store, a, shaA, 1), blockFor(store, b, shaB, 1)];
    need(
      ba.quote !== bb.quote && ba.id !== bb.id && ba.parse !== bb.parse,
      'POSITIVE_CONTROL_NOT_DISTINCT',
    );
    const refs = [],
      asks = [];
    let generated = 0;
    for (const [key, version, own] of [
      ['A', a, ba],
      ['B', b, bb],
    ]) {
      const reader = new Reader(store, async ({ messages }) => {
        generated++;
        const sent = JSON.parse(messages[0].content);
        const expected = store
          .page(version, 1)
          .blocks.filter((x) => x.quoteEligible)
          .map(({ block, text }) => ({ block, text }));
        need(
          JSON.stringify(sent.blocks) === JSON.stringify(expected),
          'WRONG_DELIVERED_PAGE',
        );
        if (sent.action === 'card') return JSON.stringify(cardFor(own));
        need(
          sent.history.length === 1 &&
            sent.history[0].action === 'card' &&
            sent.history[0].answer.evidence[0].quote === own.quote,
          'WRONG_DELIVERED_HISTORY',
        );
        return `BE2_FIXTURE_ANSWER_${key}`;
      });
      const turn = randomUUID();
      need(
        (await reader.send({ id: turn, version, action: 'card', page: 1 }))
          .state === 'ok',
        'CARD_POSITIVE_CONTROL',
      );
      const loc = store.locate(version, turn, 'e1');
      need(
        loc.quote === own.quote &&
          loc.text.slice(loc.offset, loc.offset + loc.quote.length) ===
            own.quote,
        'FIXTURE_CITATION',
      );
      refs.push({
        turn,
        page: loc.page,
        sha: loc.sha,
        parse: loc.parse,
        block: loc.block,
        blockId: loc.id,
      });
      const ask = randomUUID();
      need(
        (
          await reader.send({
            id: ask,
            version,
            action: 'ask',
            question: `BE2_FIXTURE_QUESTION_${key}`,
            page: 1,
          })
        ).state === 'ok',
        'ASK_POSITIVE_CONTROL',
      );
      asks.push(ask);
    }
    const failed = randomUUID();
    const fail = new Reader(store, async () => {
      generated++;
      throw Error('BE2_FIXTURE_FAILURE');
    });
    need(
      (
        await fail.send({
          id: failed,
          version: a,
          action: 'ask',
          question: 'BE2_FAILED_QUESTION',
          page: 1,
        })
      ).reason === 'BE2_FIXTURE_FAILURE',
      'FAILURE_POSITIVE_CONTROL',
    );
    const f = store.turns(a).find((x) => x.id === failed);
    need(f.state === 'failed' && f.answer === null, 'FAILED_TURN_HAS_ANSWER');

    // RED 1: a block from page 2 cannot be scoped to page 1, even within one version.
    const out = blockFor(store, a, shaA, 2),
      wrongTurn = randomUUID();
    let wrongPage;
    try {
      store.begin(wrongTurn, a, 'card', null, { ...scopeFor(out), page: 1 });
      store.end(wrongTurn, a, 'ok', cardFor(out));
      const loc = store.locate(a, wrongTurn, 'e1');
      need(loc.page === 2 && loc.id === out.id, 'UNEXPECTED_SCOPE_RESULT');
      wrongPage = 'ACCEPTED_PAGE_2';
    } catch (e) {
      if (e.message !== 'SCOPE_BLOCK_MISMATCH') throw e;
      wrongPage = e.message;
      need(
        !store.turns(a).some((x) => x.id === wrongTurn),
        'WRONG_SCOPE_PERSISTED',
      );
    }

    // RED 2: a failed transition must never write a non-null answer.
    const invalid = randomUUID();
    store.begin(invalid, a, 'ask', 'BE2_FAILED_RESULT_SHAPE', scopeFor(ba));
    let failedAnswer;
    try {
      store.end(
        invalid,
        a,
        'failed',
        'BE2_MUST_NOT_BECOME_ANSWER',
        'BE2_FIXTURE_FAILURE',
      );
      const t = store.turns(a).find((x) => x.id === invalid);
      need(
        t.state === 'failed' && t.answer !== null,
        'UNEXPECTED_FAILED_RESULT',
      );
      failedAnswer = 'PERSISTED';
    } catch (e) {
      if (e.message !== 'INVALID_TURN_RESULT') throw e;
      failedAnswer = e.message;
      const t = store.turns(a).find((x) => x.id === invalid);
      need(
        t.state === 'pending' && t.answer === null,
        'FAILED_TRANSITION_NOT_ATOMIC',
      );
      store.end(invalid, a, 'failed', null, 'BE2_FIXTURE_FAILURE');
    }
    const pending = randomUUID();
    store.begin(pending, b, 'ask', 'BE2_PENDING_QUESTION', scopeFor(bb));
    need(generated === 5, 'FIXTURE_CALL_COUNT');
    return {
      wrongPage,
      failedAnswer,
      generated,
      refs,
      asks,
      failed,
      invalid,
      pending,
    };
  } finally {
    store.close();
  }
}

try {
  const out = await run(...process.argv.slice(2));
  console.log(JSON.stringify(out));
} catch (e) {
  const code = /^[A-Z][A-Z_]{1,63}$/.test(e?.message)
    ? e.message
    : 'BE2_FIXTURE_ERROR';
  console.log(JSON.stringify({ code }));
  process.exitCode = 1;
}

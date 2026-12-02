// Copyright (c) 2026 quallucan · MIT
// In-memory exchange for the configured Pi path. Never log an input block or wire body.
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const need = (ok, code) => {
  if (!ok) throw Error(code);
};
const mod = (name) => import(pathToFileURL(resolve(`app/${name}.mjs`)).href);
const headers = { 'content-type': 'text/event-stream' };
const cardProfile = {
  name: 'Extra focus',
  action: 'card',
  range: 'page',
  prompt: 'BE3_LOCAL_FOCUS_ONLY',
  format: 'card_json',
};
const route = { kind: 'provider', provider: 'openai', model: 'gpt-4.1-mini' };
const model = 'pi-ai/openai/gpt-4.1-mini';
const endpoint = 'https://api.openai.com/v1/chat/completions';
function sse(text, end = 'data: [DONE]\n\n') {
  const chunk = {
    choices: [{ index: 0, delta: { content: text }, finish_reason: 'stop' }],
  };
  return new Response(`data: ${JSON.stringify(chunk)}\n\n${end}`, { headers });
}
async function rejected(run, code) {
  try {
    await run();
  } catch (error) {
    if (error.message === code) return;
    throw error;
  }
  throw Error('EXPECTED_REJECTION_MISSING');
}
async function verify(s, a, shaA, b, shaB) {
  const { configuredPi } = await mod('pi-bridge'),
    { Reader } = await mod('reader');
  await rejected(() => configuredPi(route), 'PI_PROVIDER_DISABLED');
  let calls = 0,
    expected,
    arrived,
    release,
    aborted = false,
    seenError;
  function pick(version, page) {
    const p = s.page(version, page);
    need(p.sha === (version === a ? shaA : shaB), 'MISMATCHED_PDF');
    return p.blocks
      .filter((x) => x.quoteEligible)
      .map(({ block, text }) => ({ block, text }));
  }
  const generate = configuredPi(route, async (request, signal) => {
    calls++;
    try {
      const { url, method, redirect, body } = request,
        e = expected;
      need(
        url === endpoint &&
          method === 'POST' &&
          redirect === 'error' &&
          !Object.hasOwn(request, 'headers') &&
          body.model === route.model &&
          body.store === false &&
          body.stream === true &&
          body.tool_choice === 'none' &&
          body.max_completion_tokens === 1200 &&
          !Object.hasOwn(body, 'tools') &&
          body.messages.length === 2 &&
          body.messages[0].role === 'system' &&
          body.messages[1].role === 'user',
        'PI_WIRE_CONTRACT',
      );
      const payload = JSON.parse(body.messages[1].content),
        actual = pick(e.version, e.page);
      need(
        payload.action === e.action &&
          JSON.stringify(payload.blocks) === JSON.stringify(actual) &&
          JSON.stringify(payload.history) === JSON.stringify(e.history) &&
          payload.question === e.question,
        'WRONG_SCOPE_OR_HISTORY',
      );
      need(
        payload.readingHint === e.profile?.prompt &&
          !body.messages[0].content.includes('BE3_LOCAL_FOCUS_ONLY'),
        'PROFILE_ESCALATION',
      );
      if (e.mode === 'http')
        return new Response('local fixture', { status: 503 });
      if (e.mode === 'truncated') return sse('never save', '');
      if (e.mode === 'tail')
        return sse('never save', 'data: [DONE]\n\ndata: {"error":{}}\n\n');
      if (e.mode === 'hold') {
        signal.addEventListener(
          'abort',
          () => {
            aborted = true;
          },
          { once: true },
        );
        return await new Promise((resolve) => {
          release = resolve;
          arrived();
        });
      }
      if (e.mode === 'bad-card') return sse('```');
      return sse(e.body);
    } catch (error) {
      seenError = error;
      throw error;
    }
  });
  const r = new Reader(s, generate),
    caps = r.capabilities();
  need(
    caps.kind === 'provider' &&
      caps.provider === 'openai' &&
      caps.model === route.model &&
      caps.tools === 0 &&
      caps.maxRequests === 1,
    'CONFIGURED_ROUTE_IDENTITY',
  );
  const add = (version, action, page, question = null, profile) => ({
    id: randomUUID(),
    version,
    action,
    page,
    question,
    profile,
  });
  async function one(input, history, body, mode, reason) {
    const old = calls;
    expected = { ...input, history, body, mode };
    const out = await r.send(input);
    if (seenError) throw seenError;
    need(
      calls === old + 1 &&
        out.state === (reason ? 'failed' : 'ok') &&
        (out.reason ?? null) === (reason ?? null),
      'ONE_REQUEST_OR_RESULT',
    );
    const row = s.turns(input.version).find((t) => t.id === input.id);
    need(
      row?.model === model &&
        row.state === out.state &&
        (reason ? row.answer === null : row.answer !== null),
      'PERSISTED_TURN_RESULT',
    );
    return row;
  }
  const successes = [];
  for (const [key, v] of [
    ['A', a],
    ['B', b],
  ]) {
    const block = pick(v, 1).find(
      (x) =>
        x.text.trim().length >= 10 &&
        x.text.trim().length <= 190 &&
        /\p{L}/u.test(x.text),
    );
    need(block, 'NO_LOCAL_QUOTE_FIXTURE');
    const card = {
      v: 1,
      question: null,
      object: null,
      method: null,
      claims: [],
      data: [],
      limits: [],
      evidence: [{ id: 'e1', block: block.block, quote: block.text.trim() }],
    };
    const c = await one(
      add(v, 'card', 1, null, cardProfile),
      [],
      JSON.stringify(card),
    );
    need(
      c.scope.profile?.name === cardProfile.name &&
        !JSON.stringify(c.scope).includes(cardProfile.prompt),
      'PROFILE_NOT_BOUND',
    );
    const hit = s.locate(v, c.id, 'e1');
    need(
      hit.page === 1 &&
        hit.sha === (v === a ? shaA : shaB) &&
        hit.block === block.block,
      'QUOTE_NOT_BOUND',
    );
    await rejected(
      () => s.locate(v === a ? b : a, c.id, 'e1'),
      'NO_SUCH_CITATION',
    );
    const q = await one(
      add(v, 'ask', 1, `BE3_${key}_QUESTION`),
      [{ action: 'card', question: null, answer: card }],
      `BE3_${key}_LOCAL_REPLY`,
    );
    need(
      q.scope.binding.historyIds.length === 1 &&
        q.scope.binding.historyIds[0] === c.id,
      'WRONG_HISTORY_ID',
    );
    successes.push({ card: c.id, ask: q.id, block: hit.id });
  }
  await one(add(a, 'ask', 2, 'BE3_A_PAGE_2'), [], 'page-local fixture');
  const beforeGuards = calls;
  await rejected(
    () => r.send(add(a, 'card', 1, null, { ...cardProfile, tools: [] })),
    'INVALID_READING_PROFILE',
  );
  await rejected(
    () => r.send(add(a, 'card', null, null, cardProfile)),
    'PROFILE_PAGE_REQUIRED',
  );
  await rejected(
    () => r.send({ ...add(a, 'card', 1), id: successes[0].card }),
    'DUPLICATE_TURN',
  );
  const oversized = await r.send(add(a, 'card', null));
  need(
    oversized.reason === 'SCOPE_TOO_LARGE' && calls === beforeGuards,
    'GUARD_ESCAPED_TO_EXCHANGE',
  );
  const failed = [];
  for (const [kind, code] of [
    ['http', 'PI_STREAM_HTTP'],
    ['truncated', 'PI_STREAM_INCOMPLETE'],
    ['tail', 'PI_STREAM_INVALID'],
    ['bad-card', 'CARD_JSON'],
  ]) {
    failed.push((await one(add(b, 'card', 2), [], '', kind, code)).id);
  }
  const started = new Promise((resolve) => {
      arrived = resolve;
    }),
    pending = add(b, 'card', 2);
  expected = { ...pending, history: [], mode: 'hold' };
  const work = r.send(pending);
  let called = false;
  await Promise.race([
    started.then(() => {
      called = true;
    }),
    work,
  ]);
  if (seenError) throw seenError;
  need(called && calls === 10, 'CANCEL_FIXTURE_NOT_STARTED');
  await rejected(() => r.send(add(b, 'card', 2)), 'TURN_BUSY');
  r.cancel(pending.id);
  release(sse('late response ignored'));
  need(
    (await work).state === 'cancelled' &&
      calls === 10 &&
      aborted &&
      s.turns(b).find((t) => t.id === pending.id).answer === null,
    'LATE_RESPONSE_WAS_ACCEPTED',
  );
  return {
    calls,
    model,
    successes,
    failed,
    cancelled: pending.id,
    exactWire: true,
  };
}
try {
  const [path, a, shaA, b, shaB] = process.argv.slice(2),
    { openStore } = await mod('store');
  const s = openStore(path);
  try {
    console.log(JSON.stringify(await verify(s, a, shaA, b, shaB)));
  } finally {
    s.close();
  }
} catch (error) {
  console.log(
    JSON.stringify({
      code: /^[A-Z][A-Z0-9_]{1,63}$/.test(error?.message)
        ? error.message
        : 'BE3_FIXTURE_ERROR',
    }),
  );
  process.exitCode = 1;
}

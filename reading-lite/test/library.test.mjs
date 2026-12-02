// Copyright (c) 2026 quallucan · MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash, randomUUID } from 'node:crypto';
const here = fileURLToPath(new URL('../', import.meta.url)),
  parent = join(here, 'dist', process.env.LITE_BUILD ?? 'demo-win-x64');
const mod = (n) =>
  import(pathToFileURL(join(parent, 'ReadingLite/app/' + n + '.mjs')).href);
const { openStore } = await mod('store'),
  { Reader } = await mod('reader'),
  { view } = await mod('presentation');
const base = fs.mkdtempSync(join(parent, 'core-test-')),
  lib = () =>
    join(fs.mkdtempSync(join(base, 'case-')), 'reading-lite-test-library');
const sample = join(parent, 'ReadingLite/sample/conference-review.pdf');
const fixture = (f) =>
  join(dirname(here.replace(/[\\/]$/, '')), 'tests/fixtures', f);
const hash = (b) => createHash('sha256').update(b).digest('hex');
const turn = (version, action = 'card', question = null, page = null) => ({
  id: randomUUID(),
  version,
  action,
  question,
  page,
});

test('拒绝收编其它目录或旧库，不改其内容', () => {
  const d = lib();
  fs.mkdirSync(d);
  fs.writeFileSync(join(d, 'library.db'), 'untouched');
  assert.throws(() => openStore(d), /NOT_A_LITE_LIBRARY/);
  assert.deepEqual(fs.readdirSync(d), ['library.db']);
  assert.equal(fs.readFileSync(join(d, 'library.db'), 'utf8'), 'untouched');
  assert.throws(() => openStore(dirname(d)), /TEST_LIBRARY_ONLY/);
});
test('真实 PDF → 不可变附件、稳定定位 → 离线 Pi → 保存，关库后不用适配器可读', async () => {
  const path = lib(),
    s = openStore(path);
  let version, c, a;
  const before = hash(fs.readFileSync(sample));
  try {
    version = await s.importFile(sample);
    assert.equal(await s.importFile(sample), version);
    assert.equal(s.list().length, 1);
    const r = new Reader(s),
      source = s.source(version);
    assert.equal(source.sha, before);
    assert.equal(hash(await s.blobs.read(source.attachment)), before);
    assert.equal(source.artifact.pageCount, 1);
    assert.equal(source.artifact.status, 'completed');
    assert.equal(source.artifact.blockCount, 7);
    assert.equal(s.list()[0].date, null);
    assert.equal(s.list()[0].first, null);
    s.editHeader(version, {
      title: '本地人工题名',
      date: '2025',
      authors: '甲; 乙',
      first: '第一署名测试机构',
    });
    c = await r.send(turn(version));
    assert.equal(c.state, 'ok', c.reason);
    a = await r.send(turn(version, 'ask', '时长和条件？'));
    assert.equal(a.state, 'ok', a.reason);
    const loc = s.locate(version, c.id, 'e1');
    assert.equal(loc.page, 1);
    assert.equal(loc.sha, before);
    assert.equal(loc.parse, source.artifact.id);
    assert.equal(
      loc.quote,
      'The reported benchmark duration was 2.0 s under Condition R.',
    );
    assert.equal(
      loc.text.slice(loc.offset, loc.offset + loc.quote.length),
      loc.quote,
    );
    assert.equal(s.turns(version)[1].scope.historyTurns, 1);
    assert.equal(hash(fs.readFileSync(sample)), before);
  } finally {
    s.close();
  }
  const reopened = openStore(path);
  try {
    const v = view(reopened, version);
    assert.equal(v.turnCount, 2);
    assert.match(v.cards, /2\.0 s/);
    assert.match(v.chat, /时长和条件/);
    assert.match(v.chat, /Condition R/);
    assert.deepEqual(v.header, {
      title: '本地人工题名',
      date: '2025',
      authors: '甲; 乙',
      first: '第一署名测试机构',
    });
    assert.equal(v.refs[0].turn, c.id);
    assert.equal(reopened.locate(version, c.id, 'e1').page, 1);
  } finally {
    reopened.close();
  }
});
test('旧卡带有截短数值时只可查阅，不激活引文或复用依赖它的历史', async () => {
  const path = lib();
  let version, good, bad, derived;
  const first = openStore(path);
  try {
    version = await first.importFile(sample);
    const reader = new Reader(first);
    good = (await reader.send(turn(version, 'card', null, 1))).id;
    bad = (await reader.send(turn(version, 'card', null, 1))).id;
    derived = (await reader.send(turn(version, 'ask', 'follow-up', 1))).id;
    const stale = first.turns(version).find((t) => t.id === bad).answer;
    stale.data[0].result = '.0 s'; // Emulate a pre-fix accepted answer without using the new writer.
    assert.deepEqual(first.turns(version).at(-1).scope.binding.historyIds, [
      good,
      bad,
    ]);
    first.db
      .prepare('UPDATE turn SET answer=? WHERE id=?')
      .run(JSON.stringify(stale), bad);
  } finally {
    first.close();
  }
  const file = join(path, 'reading-lite.sqlite'),
    before = hash(fs.readFileSync(file));
  let s = openStore(path);
  try {
    const opened = view(s, version, false);
    assert.deepEqual(
      opened.turns.map((t) => [t.id, t.state]),
      [
        [good, 'ok'],
        [bad, 'ok'],
        [derived, 'ok'],
      ],
    );
    assert.deepEqual(
      opened.refs.map((x) => x.turn),
      [good],
    );
    assert.match(opened.cards, /未核验[^\n]*\.0 s/);
    assert.throws(() => s.locate(version, bad, 'e1'), /CITATION_MISMATCH/);
    assert.equal(s.locate(version, good, 'e1').page, 1);
  } finally {
    s.close();
  }
  assert.equal(hash(fs.readFileSync(file)), before);
  s = openStore(path);
  try {
    let history;
    const reader = new Reader(s, async ({ messages }) => {
      history = JSON.parse(messages[0].content).history;
      return 'local evidence check';
    });
    assert.equal(
      (await reader.send(turn(version, 'ask', 'verify replay', 1))).state,
      'ok',
    );
    assert.equal(history.length, 1);
    assert.equal(history[0].answer.data[0].result, '2.0 s');
    assert.deepEqual(s.turns(version).at(-1).scope.binding.historyIds, [good]);
  } finally {
    s.close();
  }
});

test('两篇/两版本不串文或历史；选页不发送其它页', async () => {
  const s = openStore(lib());
  try {
    const va = await s.importFile(sample),
      vb = await s.importFile(fixture('pdfs/multi-page.pdf'));
    assert.notEqual(va, vb);
    const sent = [];
    const r = new Reader(s, async (request) => {
      sent.push(request);
      return '答复：' + sent.length;
    });
    for (const [v, q, p] of [
      [vb, 'ONLY_B_QUESTION', 2],
      [va, 'ONLY_A_QUESTION', null],
      [va, 'A_NEXT', null],
    ])
      assert.equal((await r.send(turn(v, 'ask', q, p))).state, 'ok');
    const b = JSON.parse(sent[0].messages[0].content);
    assert.deepEqual(
      b.blocks,
      s
        .source(vb)
        .blocks.filter((x) => x.page === 2)
        .map(({ block, text }) => ({ block, text })),
    );
    const a = JSON.parse(sent[2].messages[0].content);
    assert.equal(a.history.length, 1);
    assert.equal(a.history[0].question, 'ONLY_A_QUESTION');
    assert.ok(!JSON.stringify(sent[2]).includes('ONLY_B_QUESTION'));
    assert.ok(!JSON.stringify(sent[2]).includes(vb));
    assert.ok(!sent[2].system.includes('ONLY_A_QUESTION'));
    assert.ok(
      !a.blocks.some((x) => Object.keys(x).sort().join() !== 'block,text'),
    );
    assert.equal(
      (await new Reader(s).send(turn(vb, 'ask', 'test'))).reason,
      'FIXTURE_SAMPLE_ONLY',
    );
    const card = await new Reader(s).send(turn(va));
    assert.throws(() => s.locate(vb, card.id, 'e1'), /NO_SUCH_CITATION/);
  } finally {
    s.close();
  }
});
test('错误/取消/重复/显式再试：每次操作最多一次，不接纳迟到答复', async () => {
  const s = openStore(lib());
  try {
    const v = await s.importFile(sample);
    let calls = 0,
      finish;
    const r = new Reader(s, async () => {
      calls++;
      return '```';
    });
    const t = turn(v);
    assert.equal((await r.send(t)).reason, 'CARD_JSON');
    assert.equal(s.turns(v)[0].answer, null);
    await assert.rejects(r.send(t), /DUPLICATE_TURN/);
    assert.equal(calls, 1);
    const delayed = new Reader(
      s,
      () =>
        new Promise((resolve) => {
          calls++;
          finish = resolve;
        }),
    );
    const q = turn(v, 'ask', '取消这轮'),
      pending = delayed.send(q);
    await assert.rejects(delayed.send(turn(v, 'ask', '双击')), /TURN_BUSY/);
    delayed.cancel(q.id);
    finish('迟到的回答');
    assert.equal((await pending).state, 'cancelled');
    assert.equal(s.turns(v)[1].answer, null);
    assert.equal(calls, 2);
    const ok = await new Reader(s).send(turn(v));
    assert.equal(ok.state, 'ok');
    assert.deepEqual(
      s.turns(v).map((t) => t.state),
      ['failed', 'cancelled', 'ok'],
    );
  } finally {
    s.close();
  }
});
test('无文本层和超范围不发送，也不静默截断', async () => {
  const s = openStore(lib());
  try {
    let calls = 0;
    const r = new Reader(s, async () => {
      calls++;
      return 'answer';
    });
    const scan = await s.importFile(fixture('pdfs/raster-no-text.pdf'));
    assert.equal(s.source(scan).artifact.status, 'no_text');
    assert.equal((await r.send(turn(scan))).reason, 'NO_EXTRACTABLE_TEXT');
    assert.equal(calls, 0);
    const v = await s.importFile(sample),
      { block } = s.page(v, 1).blocks[0];
    for (let i = 0; i < 6; i++) {
      const t = turn(v, 'ask', '先前的用户问题');
      s.begin(t.id, v, t.action, t.question, { page: null, blocks: [block] });
      s.end(t.id, v, 'ok', '文'.repeat(1750));
    }
    assert.equal(
      (await r.send(turn(v, 'ask', '后续'))).reason,
      'SCOPE_TOO_LARGE',
    );
    assert.equal(calls, 0);
  } finally {
    s.close();
  }
});

const cardFor = ({ block, text }) => ({
  v: 1,
  question: null,
  object: null,
  method: null,
  claims: [],
  data: [],
  limits: [],
  evidence: [{ id: 'e1', block, quote: text }],
});

test('自由阅读说明可落库及定位原引文，但不把整卡或依赖它的旧答回放', async () => {
  const path = lib(),
    s = openStore(path);
  let v, clean, olderAsk, annotated;
  try {
    v = await s.importFile(sample);
    const b = s
        .page(v, 1)
        .blocks.find((b) => /reported benchmark/.test(b.text)),
      base = cardFor({
        ...b,
        text: 'The reported benchmark duration was 2.0 s under Condition R.',
      });
    base.claims = [{ kind: 'fact', text: base.evidence[0].quote, e: 'e1' }];
    let answer = JSON.stringify(base),
      history;
    const reader = new Reader(s, async ({ messages }) => {
      history = JSON.parse(messages[0].content).history;
      return answer;
    });
    clean = await reader.send(turn(v, 'card', null, 1));
    assert.equal(clean.state, 'ok', clean.reason);
    annotated = [];
    for (const field of ['question', 'object', 'method', 'claims', 'limits']) {
      const c = structuredClone(base),
        text = '模型自由说明：电压为十伏。';
      if (Array.isArray(c[field])) {
        c[field].push({
          kind: field === 'claims' ? 'analysis' : 'hypothesis',
          text,
          e: field === 'claims' ? 'e1' : null,
        });
      } else c[field] = text;
      answer = JSON.stringify(c);
      const r = await reader.send(turn(v, 'card', null, 1));
      assert.equal(r.state, 'ok', r.reason);
      annotated.push(r.id);
      assert.deepEqual(s.turns(v).at(-1).answer, c);
      assert.equal(s.locate(v, r.id, 'e1').block, b.block);
    }
    answer = '这里是独立的本地回答。';
    olderAsk = await reader.send(turn(v, 'ask', 'older', 1));
    assert.equal(olderAsk.state, 'ok', olderAsk.reason);
    assert.deepEqual(history, [
      { action: 'card', question: null, answer: base },
    ]);
    assert.deepEqual(s.turns(v).at(-1).scope.binding.historyIds, [clean.id]);
    // Simulate a pre-boundary dependency on an unchanged card body. Its ID
    // cannot prove the old request used only the checked part of that body.
    const scope = s.turns(v).at(-1).scope;
    scope.binding.historyIds.push(annotated[0]);
    scope.historyTurns++;
    s.db
      .prepare('UPDATE turn SET scope=? WHERE id=?')
      .run(JSON.stringify(scope), olderAsk.id);
  } finally {
    s.close();
  }
  const file = join(path, 'reading-lite.sqlite'),
    before = hash(fs.readFileSync(file));
  const reopened = openStore(path);
  let previous;
  try {
    const opened = view(reopened, v, false);
    assert.match(opened.cards, /阅读说明[^\n]*模型自由说明/);
    assert.match(opened.chat, /这里是独立的本地回答/);
    assert.deepEqual(
      opened.refs.map((ref) => ref.turn),
      [clean.id, ...annotated],
    );
    previous = reopened.turns(v);
  } finally {
    reopened.close();
  }
  assert.equal(hash(fs.readFileSync(file)), before);
  const resumed = openStore(path);
  try {
    let sent;
    const reader = new Reader(resumed, async ({ messages }) => {
      sent = JSON.parse(messages[0].content).history;
      return '本地回放对照';
    });
    const a = await reader.send(turn(v, 'ask', 'after reload', 1)),
      b = await reader.send(turn(v, 'ask', 'clean descendant', 1));
    assert.equal(a.state, 'ok', a.reason);
    assert.equal(b.state, 'ok', b.reason);
    const turns = resumed.turns(v);
    assert.deepEqual(turns.slice(0, previous.length), previous);
    assert.deepEqual(turns.at(-2).scope.binding.historyIds, [clean.id]);
    assert.deepEqual(turns.at(-1).scope.binding.historyIds, [clean.id, a.id]);
    assert.deepEqual(
      sent,
      [turns[0], turns.at(-2)].map(({ action, question, answer }) => ({
        action,
        question,
        answer,
      })),
    );
  } finally {
    resumed.close();
  }
});

test('Turn 仅能一次性提交本版本范围的答案，并保存实际页和块 ID', async () => {
  const s = openStore(lib());
  try {
    const v = await s.importFile(sample),
      other = await s.importFile(fixture('pdfs/multi-page.pdf')),
      [b1, b2] = s.page(v, 1).blocks,
      id = randomUUID(),
      scope = { page: null, blocks: [b1.block] };
    s.begin(id, v, 'card', null, scope);
    assert.throws(() => s.end(id, other, 'ok', cardFor(b1)), /STALE_TURN/);
    assert.throws(() => s.end(id, v, 'ok', cardFor(b2)), /NO_SUCH_CITATION/);
    assert.throws(
      () => s.end(id, v, 'ok', cardFor({ ...b1, text: 'invented quote' })),
      /CITATION_MISMATCH/,
    );
    assert.throws(
      () => s.end(id, v, 'failed', 'not an answer', 'TEST_FAILURE'),
      /INVALID_TURN_RESULT/,
    );
    const unsupported = cardFor(b1);
    unsupported.claims = [
      { kind: 'fact', text: 'The delay was 999 ms.', e: 'e1' },
    ];
    assert.throws(() => s.end(id, v, 'ok', unsupported), /CITATION_MISMATCH/);
    assert.throws(
      () =>
        s.end(id, v, 'ok', {
          ...cardFor(b1),
          evidence: [],
          method: 'The duration was 99 ms.',
        }),
      /CITATION_MISMATCH/,
    );
    assert.equal(s.turns(v)[0].state, 'pending');
    assert.equal(s.turns(v)[0].answer, null);
    s.end(id, v, 'ok', cardFor(b1));
    assert.throws(
      () => s.end(id, v, 'failed', null, 'TEST_FAILURE'),
      /STALE_TURN/,
    );
    const orig = s.source(v),
      loc = s.locate(v, id, 'e1');
    assert.deepEqual(s.turns(v)[0].scope.binding, {
      sha: orig.sha,
      parse: orig.artifact.id,
      citations: [{ id: 'e1', block: b1.block, blockId: b1.id, page: 1 }],
      historyIds: [],
    });
    assert.equal(loc.id, b1.id);
    const good = randomUUID();
    s.begin(good, v, 'card', null, { page: null, blocks: [b2.block] });
    s.end(good, v, 'ok', cardFor(b2));
    assert.equal(view(s, v, false).refs.length, 2);
    // Only this owned test library simulates a stale alias or a different parse snapshot.
    const raw = s.db
      .prepare('SELECT blocks FROM source WHERE version=?')
      .get(v).blocks;
    const changed = JSON.parse(raw);
    changed[0].id = randomUUID();
    s.db
      .prepare('UPDATE source SET blocks=? WHERE version=?')
      .run(JSON.stringify(changed), v);
    assert.throws(() => s.locate(v, id, 'e1'), /CITATION_MISMATCH/);
    const stale = view(s, v, false);
    assert.deepEqual(
      stale.turns.map((t) => [t.id, t.state]),
      [
        [id, 'ok'],
        [good, 'ok'],
      ],
    );
    assert.deepEqual(
      stale.refs.map((ref) => [ref.turn, ref.blockId]),
      [[good, b2.id]],
    );
    assert.equal(s.locate(v, good, 'e1').id, b2.id);
    let replayed;
    const reader = new Reader(s, async ({ messages }) => {
      replayed = JSON.parse(messages[0].content).history;
      return 'local fixture';
    });
    assert.equal(
      (await reader.send(turn(v, 'ask', 'follow up after stale block'))).state,
      'ok',
    );
    assert.deepEqual(replayed, [
      { action: 'card', question: null, answer: cardFor(b2) },
    ]);
    s.db
      .prepare('UPDATE source SET blocks=?,artifact=? WHERE version=?')
      .run(raw, JSON.stringify({ ...orig.artifact, id: randomUUID() }), v);
    assert.throws(() => s.locate(v, id, 'e1'), /CITATION_SOURCE_MISMATCH/);
    const opened = view(s, v, false);
    assert.equal(opened.turns[0].binding, 'unavailable');
    assert.equal(opened.turns[0].parse, orig.artifact.id);
    assert.deepEqual(opened.refs, []);
  } finally {
    s.close();
  }
});

test('旧 Lite 轮次可读：有效引文仍可定位，跨页旧引用和失败答案不冒充有效结果', async () => {
  const path = lib();
  let s = openStore(path),
    v,
    good,
    wrong,
    goodAsk,
    wrongAsk,
    ambiguousAsk,
    noScope,
    failed,
    pending;
  try {
    v = await s.importFile(fixture('pdfs/multi-page.pdf'));
    const p1 = s.page(v, 1).blocks.find((b) => b.quoteEligible),
      p2 = s.page(v, 2).blocks.find((b) => b.quoteEligible);
    const seed = (action, state, blocks, answer, reason = null) => {
      const id = randomUUID();
      s.db
        .prepare('INSERT INTO turn VALUES(?,?,?,?,?,?,?,?,?,?,?)')
        .run(
          id,
          v,
          action,
          action === 'ask' ? 'legacy question' : null,
          JSON.stringify({ page: 1, blocks, label: '旧范围' }),
          'fixture',
          action === 'card' ? 'reading-card/1' : 'markdown/1',
          state,
          JSON.stringify(answer),
          reason,
          new Date().toISOString(),
        );
      return id;
    };
    goodAsk = seed('ask', 'ok', [p1.block], 'LEGACY_NORMAL_ASK');
    good = seed('card', 'ok', [p1.block], cardFor(p1));
    wrong = seed('card', 'ok', [p2.block], cardFor(p2));
    wrongAsk = seed('ask', 'ok', [p1.block, p2.block], 'LEGACY_CROSS_PAGE_ASK');
    ambiguousAsk = seed('ask', 'ok', [p1.block], 'LEGACY_UNPROVED_ASK');
    noScope = seed('ask', 'ok', [], 'LEGACY_EMPTY_SCOPE_ASK');
    failed = seed(
      'ask',
      'failed',
      [p1.block],
      'LEGACY_FAILED_BODY',
      'TEST_FAILURE',
    );
    pending = seed('ask', 'pending', [p1.block], 'LEGACY_PENDING_BODY');
  } finally {
    s.close();
  }
  s = openStore(path);
  try {
    const opened = view(s, v, false);
    assert.deepEqual(
      opened.turns.map((t) => [t.id, t.state, t.binding]),
      [
        [goodAsk, 'ok', 'legacy'],
        [good, 'ok', 'legacy'],
        [wrong, 'ok', 'legacy'],
        [wrongAsk, 'ok', 'legacy'],
        [ambiguousAsk, 'ok', 'legacy'],
        [noScope, 'ok', 'legacy'],
        [failed, 'failed', 'legacy'],
        [pending, 'interrupted', 'legacy'],
      ],
    );
    assert.ok(opened.turns.every((t) => t.sha === null && t.parse === null));
    assert.deepEqual(
      opened.refs.map((ref) => [ref.turn, ref.page, ref.binding]),
      [[good, 1, 'legacy']],
    );
    assert.equal(s.locate(v, good, 'e1').page, 1);
    assert.throws(() => s.locate(v, wrong, 'e1'), /CITATION_MISMATCH/);
    assert.deepEqual(
      s
        .turns(v)
        .slice(-2)
        .map((t) => t.answer),
      [null, null],
    );
    // Out-of-scope and unproved descendants are readable, but not replayable.
    assert.match(opened.chat, /LEGACY_CROSS_PAGE_ASK/);
    assert.match(opened.chat, /LEGACY_UNPROVED_ASK/);
    assert.doesNotMatch(opened.chat, /LEGACY_(FAILED|PENDING)_BODY/);
    assert.equal(
      s.db.prepare('SELECT answer FROM turn WHERE id=?').get(pending).answer,
      null,
    );
    let delivered;
    const reader = new Reader(s, async ({ messages }) => {
      delivered = JSON.parse(messages[0].content).history;
      return 'local protocol fixture';
    });
    assert.equal(
      (await reader.send(turn(v, 'ask', 'follow up on page one', 1))).state,
      'ok',
    );
    assert.equal(
      delivered.length,
      2,
      'cross-page, unproved and unscoped legacy answers must not be replayed',
    );
    assert.equal(delivered[0].answer, 'LEGACY_NORMAL_ASK');
    assert.equal(
      delivered[1].answer.evidence[0].quote,
      s.locate(v, good, 'e1').quote,
    );
  } finally {
    s.close();
  }
});

test('历史 Turn 记录实际交给回调的 ID，依赖失配后隔离后代但保留查阅', async () => {
  const s = openStore(lib());
  try {
    const v = await s.importFile(sample),
      [b1, b2] = s.page(v, 1).blocks;
    function saveCard(b) {
      const id = randomUUID();
      s.begin(id, v, 'card', null, { page: 1, blocks: [b.block] });
      s.end(id, v, 'ok', cardFor(b));
      return id;
    }
    let history;
    const reader = new Reader(s, async ({ messages }) => {
      history = JSON.parse(messages[0].content).history;
      return 'test fixture answer';
    });
    async function ask(question, expected) {
      const t = turn(v, 'ask', question, 1);
      assert.equal((await reader.send(t)).state, 'ok');
      const rows = s.turns(v),
        saved = rows.find((x) => x.id === t.id);
      assert.deepEqual(saved.scope.binding.historyIds, expected);
      assert.equal(saved.scope.historyTurns, expected.length);
      assert.deepEqual(
        history,
        expected.map((id) => {
          const { action, question, answer } = rows.find((x) => x.id === id);
          return { action, question, answer };
        }),
      );
      return t.id;
    }
    const root = saveCard(b1),
      first = await ask('first descendant', [root]);
    const second = await ask('second descendant', [root, first]);
    const good = saveCard(b2);
    // Only in this disposable test library, invalidate the root while leaving both descendant rows intact.
    const blocks = JSON.parse(
      s.db.prepare('SELECT blocks FROM source WHERE version=?').get(v).blocks,
    );
    blocks[0].id = randomUUID();
    s.db
      .prepare('UPDATE source SET blocks=? WHERE version=?')
      .run(JSON.stringify(blocks), v);
    const opened = view(s, v, false);
    assert.deepEqual(
      opened.turns.map((t) => t.id),
      [root, first, second, good],
    );
    assert.match(opened.chat, /second descendant/);
    assert.deepEqual(
      opened.refs.map((ref) => ref.turn),
      [good],
    );
    assert.throws(() => s.locate(v, root, 'e1'), /CITATION_MISMATCH/);
    const fresh = await ask('safe after rejection', [good]);
    await ask('next safe continuation', [good, fresh]);
  } finally {
    s.close();
  }
});

test('缺失、重复、错序、其他范围或不明旧前序的依赖不回放', async () => {
  const s = openStore(lib());
  try {
    const v = await s.importFile(fixture('pdfs/multi-page.pdf')),
      other = await s.importFile(sample);
    const block = (version, page) =>
      s.page(version, page).blocks.find((b) => b.quoteEligible).block;
    const b1 = block(v, 1),
      b2 = block(v, 2),
      seed = (version, page, alias, question) => {
        const id = randomUUID();
        s.begin(id, version, 'ask', question, { page, blocks: [alias] });
        s.end(id, version, 'ok', 'test fixture answer');
        return id;
      };
    const first = seed(v, 1, b1, 'verified one'),
      second = seed(v, 1, b1, 'verified two');
    const otherPage = seed(v, 2, b2, 'different page');
    const otherVersion = seed(other, 1, block(other, 1), 'different paper');
    const future = randomUUID(),
      self = randomUUID();
    const ins = s.db.prepare('INSERT INTO turn VALUES(?,?,?,?,?,?,?,?,?,?,?)');
    const { sha, artifact } = s.source(v, { includeBlocks: false });
    function raw(
      question,
      ids,
      id = randomUUID(),
      historyTurns = ids?.length,
      alias = b1,
    ) {
      const binding = { sha, parse: artifact.id, citations: [] };
      if (ids !== undefined) binding.historyIds = ids;
      ins.run(
        id,
        v,
        'ask',
        question,
        JSON.stringify({ page: 1, blocks: [alias], historyTurns, binding }),
        'fixture',
        'markdown/1',
        'ok',
        JSON.stringify('test fixture history'),
        null,
        new Date().toISOString(),
      );
    }
    raw('missing', [randomUUID()]);
    raw('future', [future]);
    raw('duplicate', [first, first]);
    raw('reversed', [second, first]);
    raw('self', [self], self);
    raw('different page dependency', [otherPage]);
    raw('different paper dependency', [otherVersion]);
    raw('count disagrees', [first], randomUUID(), 0);
    raw('malformed list', first, randomUUID(), 1);
    raw('valid alias on a different page', [], randomUUID(), 0, b2);
    // Counting just the two safe rows cannot prove the unknown earlier composition.
    raw('count alone is not proof', undefined, randomUUID(), 2);
    const possibleCount = s.turns(v).filter((t) => t.scope.page === 1).length;
    raw(
      'also cannot trust a coincidental prefix count',
      undefined,
      randomUUID(),
      possibleCount,
    );
    raw('verified independently', [], future);
    let history;
    const r = new Reader(s, async ({ messages }) => {
      history = JSON.parse(messages[0].content).history;
      return 'test fixture answer';
    });
    const t = turn(v, 'ask', 'replay witness', 1);
    assert.equal((await r.send(t)).state, 'ok');
    assert.deepEqual(
      history.map((x) => x.question),
      ['verified one', 'verified two', 'verified independently'],
    );
    assert.deepEqual(s.turns(v).at(-1).scope.binding.historyIds, [
      first,
      second,
      future,
    ]);
    assert.match(view(s, v, false).chat, /count alone is not proof/);
  } finally {
    s.close();
  }
});

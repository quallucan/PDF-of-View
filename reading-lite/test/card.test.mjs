// Copyright (c) 2026 quallucan · MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import { acceptCard, assessCard, evidenceSpan } from '../app/card.mjs';

const quote = 'Under Condition R, the duration was 12.0 ms.';
const blocks = [
  { block: 'b4', text: quote },
  { block: 'b6', text: 'Under Condition S, the duration was 5 ms.' },
];
const card = {
  v: 1,
  question: null,
  object: null,
  method: null,
  claims: [{ kind: 'fact', text: quote, e: 'e1' }],
  data: [
    {
      metric: '时长',
      result: '12.0 ms',
      condition: 'Condition R',
      comparison: null,
      uncertainty: null,
      e: 'e1',
    },
  ],
  limits: [],
  evidence: [{ id: 'e1', block: 'b4', quote }],
};
const run = (c) => acceptCard(JSON.stringify(c), blocks);
test('保留原始有效数字、条件和缺失值', () => assert.deepEqual(run(card), card));
for (const [name, mutate] of [
  ['非本轮块', (c) => (c.evidence[0].block = 'b3')],
  ['伪造短引', (c) => (c.evidence[0].quote = 'duration was 2.0 ms')],
  ['悬空引用', (c) => (c.claims[0].e = 'e2')],
  ['重复引用 ID', (c) => c.evidence.push({ ...c.evidence[0] })],
  ['事实无来源', (c) => (c.claims[0].e = null)],
  ['模型自填页码', (c) => (c.evidence[0].page = 1)],
  ['跨条件拼数', (c) => (c.data[0].condition = 'Condition S')],
  ['数字后缀不是原数', (c) => (c.data[0].result = '2.0 ms')],
  ['单位不匹配', (c) => (c.data[0].result = '12.0 s')],
  ['事实行中另造数值', (c) => (c.claims[0].text = '结果为 4.5 ms。')],
  ['数组过长', (c) => (c.claims = Array(4).fill(c.claims[0]))],
  ['缺字段', (c) => delete c.limits],
])
  test('拒绝：' + name, () => {
    const c = structuredClone(card);
    mutate(c);
    assert.throws(() => run(c));
  });
test('短引本身不能切掉数值前缀', () => {
  const c = structuredClone(card);
  c.evidence[0].quote = '2.0 ms';
  c.data = [];
  c.claims = [];
  assert.throws(() => run(c));
});
test('一个短引里也不能把两句实验结果拼成一行', () => {
  const c = structuredClone(card);
  const text = quote + ' Under Condition S, the duration was 5 ms.';
  c.evidence[0].quote = text;
  c.data[0].condition = 'Condition S';
  assert.throws(() => acceptCard(JSON.stringify(c), [{ block: 'b4', text }]));
});
test('带斜线、乘号或指数的合成单位不能截短', () => {
  for (const [whole, shortened] of [
    ['m/s', 'm'],
    ['m per s', 'm'],
    ['kg · m/s^2', 'kg'],
    ['µmol L⁻¹', 'µmol'],
    ['m/s^2', 'm/s'],
  ]) {
    const text = `Under Condition R, result was 12 ${whole}.`;
    const c = structuredClone(card);
    c.evidence[0].quote = text;
    c.claims = [];
    c.data[0].metric = 'result';
    c.data[0].result = `12 ${whole}`;
    assert.doesNotThrow(() =>
      acceptCard(JSON.stringify(c), [{ block: 'b4', text }]),
    );
    c.data[0].result = `12 ${shortened}`;
    assert.throws(
      () => acceptCard(JSON.stringify(c), [{ block: 'b4', text }]),
      /CARD_DATA/,
    );
  }
});
test('同一引文中的对比从句不能借给另一条件', () => {
  const c = structuredClone(card);
  const text =
    'Under Condition R, duration was 12.0 ms, whereas under Condition S it was 50 ms.';
  c.evidence[0].quote = text;
  c.data[0].condition = 'Condition S';
  assert.throws(
    () => acceptCard(JSON.stringify(c), [{ block: 'b4', text }]),
    /CARD_DATA/,
  );
});
function checkRow(text, result, condition = null, extra = {}, witness = text) {
  const c = structuredClone(card);
  c.claims = [];
  c.evidence[0].quote = witness;
  Object.assign(c.data[0], { metric: 'delay', result, condition }, extra);
  return acceptCard(JSON.stringify(c), [{ block: 'b4', text }]);
}

test('小数结果与短引必须覆盖完整数值；独立前导小数保留', () => {
  const text = 'Under Condition R the delay was 12.5 ms.';
  checkRow(text, '12.5 ms', 'Condition R');
  checkRow('Under Condition T the delay was .5 ms.', '.5 ms', 'Condition T');
  assert.throws(() => checkRow(text, '.5 ms', 'Condition R'), /CARD_DATA/);
  assert.throws(
    () => checkRow(text, '.5 ms', null, {}, '.5 ms'),
    /CARD_EVIDENCE/,
  );
});

test('重复短引从首个完整数值定位，而非较早的截短匹配', () => {
  const text = 'Condition R gave 12.5 ms; Condition S gave .5 ms.';
  checkRow(text, '.5 ms', 'Condition S', { metric: 'recorded value' });
  checkClaim(text, '可查阅原文。', { witness: '.5 ms' });
  assert.equal(evidenceSpan(text, '.5 ms').offset, text.lastIndexOf('.5 ms'));
});

test('保持符号、分组、指数以及指数中的符号', () => {
  for (const [whole, fragment] of [
    ['−.5 ms', '.5 ms'],
    ['1,234.50 ms', '234.50 ms'],
    ['1.2e−3 ms', '−3 ms'],
    ['−1.2e+5 ms', '1.2e+5 ms'],
  ]) {
    const text = `Under Condition R the delay was ${whole}.`;
    checkRow(text, whole, 'Condition R');
    assert.throws(() => checkRow(text, fragment), /CARD_DATA/);
    assert.throws(
      () => checkRow(text, fragment, null, {}, fragment),
      /CARD_EVIDENCE/,
    );
  }
});

test('并列实验的正配对均保留；两方向交叉配对均拒绝', () => {
  for (const text of [
    'Under Condition R the delay was 12.5 ms, and under Condition S it was 50 ms.',
    'Under Condition R, the delay was 12.5 ms, and under Condition S, it was 50 ms.',
    'Condition R gave 12.5 ms, Condition S gave 50 ms.',
    'Condition R gave 12.5 ms, Condition S with salt and water gave 50 ms.',
    'Under Condition R the delay was 12.5 ms, whereas under Condition S it was 50 ms.',
    'Condition R gave 12.5 ms and Condition S gave 50 ms.',
    '条件 R 的时长为 12.5 ms，条件 S 的时长为 50 ms。',
  ]) {
    const [a, b] = text.startsWith('条件')
      ? ['条件 R', '条件 S']
      : [
          'Condition R',
          text.includes('with salt')
            ? 'Condition S with salt and water'
            : 'Condition S',
        ];
    const first = {
      metric: text.startsWith('条件')
        ? '时长'
        : text.includes('gave')
          ? 'recorded value'
          : 'delay',
    };
    const second = text.includes('it was')
      ? { metric: 'recorded value' }
      : first;
    checkRow(text, '12.5 ms', a, first);
    checkRow(text, '50 ms', b, second);
    assert.throws(() => checkRow(text, '12.5 ms', b, first), /CARD_DATA/);
    assert.throws(() => checkRow(text, '50 ms', a, second), /CARD_DATA/);
    if (text.includes('with salt'))
      assert.throws(
        () => checkRow(text, '50 ms', 'Condition S', second),
        /CARD_DATA/,
      );
  }
});

test('剪短引文或把另一结果标为对照，不能制造归属', () => {
  const text =
    'Under Condition R the delay was 12.5 ms, and under Condition S it was 50 ms.';
  assert.throws(
    () =>
      checkRow(
        text,
        '12.5 ms',
        'Condition S',
        {},
        '12.5 ms, and under Condition S',
      ),
    /CARD_DATA/,
  );
  assert.throws(
    () => checkRow(text, '12.5 ms', 'Condition R', { comparison: '50 ms' }),
    /CARD_DATA/,
  );
  const list =
    'Condition R and Condition S yielded 12.5 ms and 50 ms respectively.';
  assert.throws(() => checkRow(list, '12.5 ms', 'Condition S'), /CARD_DATA/);
  const noMeasurement =
    'Under Condition R the delay was 12.5 ms, and under Condition S no measurements were taken.';
  assert.throws(
    () => checkRow(noMeasurement, '12.5 ms', 'Condition S'),
    /CARD_DATA/,
  );
});

test('同一观测明确列出的数值条件、对照与误差可核', () => {
  checkRow('At 30 °C, the sample weighed 8 mg.', '8 mg', 'At 30 °C', {
    metric: 'recorded value',
  });
  checkRow(
    '在相同温度下，样品 A 的平均响应时间为 8 ms，对照样品为 10 ms。',
    '8 ms',
    '相同温度',
    { metric: '样品 A 的平均响应时间', comparison: '10 ms' },
  );
  checkRow(
    'Under Condition R the delay was 12.5 ms ± 0.2 ms.',
    '12.5 ms',
    'Condition R',
    { uncertainty: '± 0.2 ms' },
  );
});

test('条件另启观测：无结果或否定不能借用前面的实测值', () => {
  const text =
    'At 20 K the delay was 12.5 ms, and at 40 K no delay was measured.';
  checkRow(text, '12.5 ms', '20 K');
  assert.throws(() => checkRow(text, '12.5 ms', '40 K'), /CARD_DATA/);
  assert.throws(
    () => checkRow(text, '12.5 ms', '40 K', {}, '12.5 ms, and at 40 K'),
    /CARD_DATA/,
  );
  assert.throws(
    () => checkRow('At 40 K the delay was not 12.5 ms.', '12.5 ms'),
    /CARD_DATA/,
  );
  assert.throws(
    () => checkRow('At 40 K the delay was expected to be 12.5 ms.', '12.5 ms'),
    /CARD_DATA/,
  );
  const measured =
    'At 20 K the delay was 12.5 ms, and at 40 K the delay was 50 ms.';
  checkRow(measured, '50 ms', '40 K');
  assert.throws(() => checkRow(measured, '12.5 ms', '40 K'), /CARD_DATA/);
  checkRow('The measured delay was 12.5 ms at 20 K.', '12.5 ms', '20 K');
  checkRow('Condition 2 gave 12.5 ms.', '12.5 ms', 'Condition 2', {
    metric: 'recorded value',
  });
  assert.throws(
    () =>
      checkRow(
        'The delay was 12.5 ms, no actual measurement was taken.',
        '12.5 ms',
      ),
    /CARD_DATA/,
  );
});

test('单填结果也要核验角色，不能选误差、对照或条件', () => {
  const text = 'The measured delay was 12.5 ms, SD 0.2 ms.';
  checkRow(text, '12.5 ms');
  checkRow(text, '12.5 ms', null, { uncertainty: 'SD 0.2 ms' });
  for (const [original, wrong] of [
    [text, '0.2 ms'],
    [
      'The measured delay was 12.5 ms (standard deviation was 0.2 ms).',
      '0.2 ms',
    ],
    ['The sample delay was 8 ms, and the control was 9 ms.', '9 ms'],
    ['At 20 K the delay was 12.5 ms.', '20 K'],
    ['SD was 0.2 ms.', '0.2 ms'],
    ['The control was 9 ms.', '9 ms'],
    ['The predicted delay was 12.5 ms.', '12.5 ms'],
    ['The delay was >= 12.5 ms.', '12.5 ms'],
  ])
    assert.throws(() => checkRow(original, wrong), /CARD_DATA/);
  // Standalone numeric source blocks (not a scalar clipped out of an SD) stay usable.
  checkRow('12.50', '12.50', null, { metric: 'recorded value' });
  assert.throws(
    () => checkRow(text, '0.2 ms', null, {}, '0.2 ms'),
    /CARD_DATA/,
  );
});

test('等值结果、对照、误差由各自局部位置支持，不能复用一个位置', () => {
  const equal = 'The sample delay was 8 ms, and the control was 8 ms.';
  const sample = { metric: 'sample delay' };
  checkRow(equal, '8 ms', null, { ...sample, comparison: '8 ms' });
  checkRow(
    'The sample delay was 8 ms, and the control was 9 ms.',
    '8 ms',
    null,
    { ...sample, comparison: '9 ms' },
  );
  const equalError = 'The sample delay was 8 ms, SD 8 ms.';
  checkRow(equalError, '8 ms', null, { ...sample, uncertainty: '8 ms' });
  assert.throws(
    () => checkRow(equalError, '8 ms', null, sample, 'SD 8 ms'),
    /CARD_DATA/,
  );
  const paired =
    'At 20 K the delay was 8 ms, and the control was 8 ms; at 40 K the delay was 9 ms, and the control was 9 ms.';
  checkRow(paired, '8 ms', '20 K', { comparison: '8 ms' });
  checkRow(paired, '9 ms', '40 K', { comparison: '9 ms' });
  assert.throws(
    () => checkRow(paired, '8 ms', '20 K', { comparison: '9 ms' }),
    /CARD_DATA/,
  );
  assert.throws(
    () =>
      checkRow('The sample delay was 8 ms.', '8 ms', null, {
        ...sample,
        comparison: '8 ms',
      }),
    /CARD_DATA/,
  );
  assert.throws(
    () =>
      checkRow(equal, '8 ms', null, { ...sample, comparison: '8 ms' }, '8 ms'),
    /CARD_DATA/,
  );
  assert.throws(
    () => checkRow(equal, '8 ms', null, { ...sample, uncertainty: '8 ms' }),
    /CARD_DATA/,
  );
  assert.throws(
    () =>
      checkRow(
        'The sample delay was 8 ms; the control was 8 ms.',
        '8 ms',
        null,
        { ...sample, comparison: '8 ms' },
      ),
    /CARD_DATA/,
  );
});

function checkClaim(source, text, options = {}) {
  const { kind = 'fact', witness = source, field = 'claims' } = options;
  const c = structuredClone(card);
  c.claims = [];
  c.data = [];
  c.evidence[0].quote = witness;
  if (field === 'claims' || field === 'limits')
    c[field].push({ kind, text, e: 'e1' });
  else c[field] = text;
  return acceptCard(JSON.stringify(c), [{ block: 'b4', text: source }]);
}

test('全称单位必须完整保留；不识别的量纲不能作裸数', () => {
  const source = 'The measured delay was 12 milliseconds.';
  checkRow(source, '12 milliseconds', null, { metric: 'measured delay' });
  assert.throws(
    () => checkRow(source, '12', null, { metric: 'delay' }),
    /CARD_DATA/,
  );
  assert.throws(
    () => checkClaim(source, 'The cited value was 12.', { witness: '12' }),
    /CARD_EVIDENCE/,
  );
  checkRow('The event count was 12.', '12', null, { metric: 'event count' });
  checkRow('The event count was 12 ± 2.', '12', null, {
    metric: 'event count',
    uncertainty: '± 2',
  });
  const shared = 'The delay was 12 ± 0.2 ms.';
  assert.throws(() => checkRow(shared, '12'), /CARD_DATA/);
  assert.throws(
    () => checkClaim(shared, '可查询原文。', { witness: '12' }),
    /CARD_EVIDENCE/,
  );
  for (const unknown of [
    '12 furlongs',
    '12 ms/frob',
    '12 (ticks)',
    '12 ms·xyz',
  ]) {
    const text = `The measured delay was ${unknown}.`;
    assert.throws(
      () => checkRow(text, '12', null, { metric: 'delay' }),
      /CARD_DATA/,
    );
    assert.throws(
      () => checkRow(text, unknown, null, { metric: 'delay' }),
      /CARD_DATA/,
    );
    assert.throws(
      () => checkClaim(text, '可查看原引文。', { witness: '12' }),
      /CARD_EVIDENCE/,
    );
  }
});

test('裸数只证明原值，不能加单位或附会指标', () => {
  checkClaim('0.75', 'The cited value was 0.75.');
  checkRow('0.75', '0.75', null, { metric: 'recorded value' });
  const source = [{ block: 'b4', text: '0.75' }];
  const fixed = checkClaim('0.75', '该引文给出了原值。');
  assert.equal(assessCard(fixed, source).replayable, true);
  const paraphrase = '该块给出一个原值。';
  assert.throws(() => checkClaim('0.75', paraphrase), /CARD_NUMBER/);
  const annotated = checkRow('0.75', '0.75', null, {
    metric: 'recorded value',
  });
  annotated.claims.push({ kind: 'analysis', text: paraphrase, e: 'e1' });
  assert.equal(assessCard(annotated, source).replayable, false);
  for (const text of [
    'The cited value was 0.75 milliseconds.',
    'The cited value was 0.75 ms.',
    'The delay was 0.75.',
    'At 20 K it was 0.75.',
  ])
    assert.throws(() => checkClaim('0.75', text), /CARD_NUMBER/);
  assert.throws(
    () => checkRow('0.75', '0.75', null, { metric: 'delay' }),
    /CARD_DATA/,
  );
  assert.throws(
    () => checkClaim('The event count was 12.', '事件数为零。'),
    /CARD_NUMBER/,
  );
  assert.throws(
    () => checkClaim('0.75', 'The delay was a millisecond.'),
    /CARD_NUMBER/,
  );
});

test('量化文字不能借条件、删条件或换字段绕过同一观测', () => {
  const text =
    'At 20 K the delay was 12.5 ms, and at 40 K no delay was measured.';
  checkClaim(text, 'At 20 K the measured delay was 12.5 ms.');
  checkClaim(text, '文中讨论了时长与温度。', { field: 'object' });
  for (const field of ['claims', 'limits', 'question', 'object', 'method']) {
    for (const statement of [
      'At 40 K the measured delay was 12.5 ms.',
      'The delay was 12.5 ms.',
      'At 20 K the measured speed was 12.5 ms.',
    ]) {
      assert.throws(
        () => checkClaim(text, statement, { field, kind: 'author_claim' }),
        /CARD_NUMBER/,
      );
    }
  }
  assert.throws(
    () =>
      checkClaim(text, 'At forty kelvin the delay was twelve milliseconds.'),
    /CARD_NUMBER/,
  );
  assert.throws(
    () => checkRow(text, '12.5 ms', null, { metric: 'delay' }),
    /CARD_DATA/,
  );
});

test('单位和条件 ID 的大小写不是同义改写，不能裁掉原数或指标', () => {
  const power = 'At 2 MW the delay was 8 ms.';
  checkClaim(power, 'At 2 MW the measured delay was 8 ms.');
  assert.throws(
    () => checkClaim(power, 'At 2 mW the delay was 8 ms.'),
    /CARD_NUMBER/,
  );
  const named = 'Under Condition R the delay was 8 ms.';
  assert.throws(
    () => checkClaim(named, 'Under Condition r the delay was 8 ms.'),
    /CARD_NUMBER/,
  );
  assert.throws(
    () => checkClaim('The pH was 8.', 'The PH was 8.'),
    /CARD_NUMBER/,
  );
  assert.throws(() => checkRow(power, '8 ms', '2 MW', {}, '8 ms'), /CARD_DATA/);
  assert.throws(
    () =>
      checkClaim('The delay was １２.5 ms.', '原文引述。', {
        witness: '.5 ms',
      }),
    /CARD_EVIDENCE/,
  );
});

test('原文 Results 标题不是指标，不影响自己的测量或精确短引', () => {
  const report = 'The reported benchmark duration was 2.0 s under Condition R.';
  checkRow(
    'Results: ' + report,
    '2.0 s',
    'under Condition R',
    { metric: '基准时长' },
    report,
  );
  checkClaim('Results: ' + report, report, { witness: report });
  assert.throws(
    () =>
      checkRow(
        'Prediction: ' + report,
        '2.0 s',
        'under Condition R',
        { metric: '基准时长' },
        report,
      ),
    /CARD_DATA/,
  );
});

test('称重须正向核对整个原句的主体和条件，短引不改变报告性质', () => {
  const suffix = '8 mg at 20 K';
  const weighed = { metric: 'recorded value' };
  const row = (text, witness = text) =>
    checkRow(text, '8 mg', '20 K', weighed, witness);
  const direct = `The sample weighed ${suffix}.`;
  const result = `Results: ${direct}`;
  const prediction = `Prediction: ${direct}`;
  row(direct);
  row(result);
  row(result, suffix);
  row('Results: At 20 K the sample weighed 8 mg.');
  row('The specimen A weighed 8 mg at 20 K.');
  for (const text of [
    prediction,
    `Forecast: ${direct}`,
    'Results: Projection states the sample weighed 8 mg at 20 K.',
    'Results: Weighed 8 mg at 20 K.',
    'Prediction: At 20 K the sample weighed 8 mg.',
  ])
    assert.throws(() => row(text), /CARD_DATA/);
  assert.throws(() => row(prediction, suffix), /CARD_DATA/);
  checkClaim(prediction, '可查阅原文。', { witness: suffix });
});

test('数值界限必须保留关系、原单位及引文位置，前置和后置同判', () => {
  const weighed = { metric: 'recorded value' };
  const other = '; at 20 K no mass was recorded.';
  const post = 'The sample weighed 8 mg under 20 K' + other;
  const excerpt = '8 mg under 20 K';
  checkRow(post, '8 mg', 'under 20 K', weighed);
  checkRow(post, '8 mg', 'under 20 K', weighed, excerpt);
  for (const condition of ['20 K', 'under 20', 'at 20 K', null]) {
    assert.throws(
      () => checkRow(post, '8 mg', condition, weighed),
      /CARD_DATA/,
    );
    assert.throws(
      () => checkRow(post, '8 mg', condition, weighed, excerpt),
      /CARD_DATA/,
    );
  }
  checkClaim(post, '可查阅原文。', { witness: excerpt });
  const front = 'Under 20 K the sample mass was 8 mg';
  const mass = { metric: 'sample mass' };
  checkRow(front + other, '8 mg', 'Under 20 K', mass, front);
  assert.throws(
    () => checkRow(front + other, '8 mg', '20 K', mass),
    /CARD_DATA/,
  );
  assert.throws(
    () =>
      checkRow(
        front + other,
        '8 mg',
        'Under 20 K',
        mass,
        front.slice('Under '.length),
      ),
    /CARD_DATA/,
  );
  checkClaim(front + other, front + '.');
  assert.throws(
    () => checkClaim(front + other, 'At 20 K the sample mass was 8 mg.'),
    /CARD_NUMBER/,
  );
});

test('仅允许点值和已证命名样式的等义简写', () => {
  const metric = { metric: 'recorded value' };
  const head = 'The sample weighed 8 mg ';
  for (const [literal, alias] of [
    ['at 20 K', '20 K'],
    ['under Condition R', 'Condition R'],
  ]) {
    checkRow(head + literal + '.', '8 mg', literal, metric);
    checkRow(head + literal + '.', '8 mg', alias, metric);
  }
  for (const [literal, stripped] of [
    ['under Condition R', 'R'],
    ['for 5 s', '5 s'],
    ['at a temperature of 20 K', '20 K'],
  ]) {
    const source = head + literal + '.';
    checkRow(source, '8 mg', literal, metric);
    assert.throws(
      () => checkRow(source, '8 mg', stripped, metric),
      /CARD_DATA/,
    );
  }
});

test('无指标分支不能借用不明前缀，称重变体也不能回退为指标', () => {
  for (const direct of [
    'Condition R gave 8 ms.',
    'Under Condition R it was 8 ms.',
  ]) {
    const metric = { metric: 'recorded value' };
    checkRow(direct, '8 ms', 'Condition R', metric);
    assert.throws(
      () =>
        checkRow(`Scenarios: ${direct}`, '8 ms', 'Condition R', metric, direct),
      /CARD_DATA/,
    );
  }
  assert.throws(
    () =>
      checkRow('Forecast the sample weighed as 8 mg at 20 K.', '8 mg', '20 K', {
        metric: 'Forecast the sample',
      }),
    /CARD_DATA/,
  );
});

test('同一短引中两个确切指标不能交换数量', () => {
  const text = 'The rise time was 8 ms; the fall time was 9 ms.';
  checkRow(text, '8 ms', null, { metric: 'rise time' });
  checkRow(text, '9 ms', null, { metric: 'fall time' });
  checkClaim(text, 'The fall time was 9 ms.');
  assert.throws(
    () => checkRow(text, '9 ms', null, { metric: 'rise time' }),
    /CARD_DATA/,
  );
  assert.throws(
    () => checkRow(text, '8 ms', null, { metric: 'fall time' }),
    /CARD_DATA/,
  );
  assert.throws(
    () => checkClaim(text, 'The fall time was 8 ms.'),
    /CARD_NUMBER/,
  );
  assert.throws(
    () => checkClaim(text, 'The rise time was 8 ms; the fall time was 8 ms.'),
    /CARD_NUMBER/,
  );
});

test('明示备选与疑问不能切成肯定报告，独立实测仍可核', () => {
  const stated = 'At 40 K the delay was 12.5 ms.';
  for (const text of [
    'Either at 20 K or at 40 K the delay was 12.5 ms.',
    'Either at 40 K or at 20 K the delay was 12.5 ms.',
    'Either at 20 K the delay was 12.5 ms, or at 40 K the delay was 12.5 ms.',
    'If at 20 K the delay was 12.5 ms; at 40 K the delay was 12.5 ms.',
    'At 40 K the delay was 12.5 ms?',
    'At 40 K the delay was 12.5 ms？',
    'At 20 K the delay was 12.5 ms, and at 40 K the delay was 12.5 ms?',
    'At 40 K the delay was 12.5 ms. ?',
    'At 40 K the delay was 12.5 ms. (?)',
    'At 20 K and at 40 K the delay was 12.5 ms.',
    'Hypothetical figures: At 20 K the delay was 12.5 ms, and at 40 K the delay was 12.5 ms.',
    'Either at 20 K or, e.g. at 40 K the delay was 12.5 ms.',
    'Assuming the comparison holds (see Fig. A. Appendix); at 40 K the delay was 12.5 ms.',
  ]) {
    assert.throws(() => checkRow(text, '12.5 ms', '40 K'), /CARD_DATA/);
    assert.throws(() => checkClaim(text, stated), /CARD_NUMBER/);
  }
  const alternative = 'Either at 20 K or at 40 K the delay was 12.5 ms.';
  const clipped = 'at 40 K the delay was 12.5 ms';
  assert.throws(
    () => checkClaim(alternative, stated, { witness: clipped }),
    /CARD_NUMBER/,
  );
  assert.throws(
    () =>
      checkRow(
        'At 40 K the delay was 12.5 ms?',
        '12.5 ms',
        '40 K',
        {},
        stated.slice(0, -1),
      ),
    /CARD_DATA/,
  );
  checkClaim(alternative, '可查阅原文。', { witness: clipped });
  const mixed = 'At 20 K the delay was 8 ms? ' + stated;
  checkRow(mixed, '12.5 ms', '40 K');
  checkClaim(mixed, stated);
  const both = 'At 20 K the delay was 8 ms, and at 40 K the delay was 12.5 ms.';
  checkRow(both, '8 ms', '20 K');
  checkClaim(both, stated);
  assert.throws(() => checkRow(both, '8 ms', '40 K'), /CARD_DATA/);
});

test('事实有正向证据才准入，不因拼写中没有阿拉伯数字而放行', () => {
  checkClaim('0.75', '0.75');
  checkClaim('0.75', 'The cited value was 0.75.');
  checkClaim('0.75', '该引文给出了原值。');
  for (const kind of ['fact', 'author_claim']) {
    for (const text of [
      '电压为十伏。',
      '时长为十二 ms。',
      '测到了某个电压。',
      'The sample was flat.',
    ]) {
      assert.throws(() => checkClaim('0.75', text, { kind }), /CARD_NUMBER/);
    }
  }
});

test('围栏、尾注、截断均拒绝', () => {
  const s = JSON.stringify(card);
  for (const text of ['```json\n' + s + '\n```', s + ' 注', s.slice(0, -2)])
    assert.throws(() => acceptCard(text, blocks));
});

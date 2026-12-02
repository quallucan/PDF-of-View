// Copyright (c) 2026 quallucan · MIT
// The only candidate -> card boundary. Locations are *never* parsed from model text.
const reject = (code) => {
  throw new Error(code);
};
function shape(x, keys) {
  if (
    !x ||
    typeof x !== 'object' ||
    Array.isArray(x) ||
    Object.keys(x).length !== keys.length ||
    !keys.every((k) => Object.hasOwn(x, k))
  )
    reject('CARD_FIELDS');
}
const short = (x, max = 640) =>
  typeof x === 'string' && x.trim().length > 0 && x.length <= max;
function array(x, max) {
  if (!Array.isArray(x) || x.length > max) reject('CARD_ARRAY');
}
const number =
  /[+−＋－-]?(?:\p{Nd}+|[.,．]\p{Nd}+)(?:[.,．]\p{Nd}+)*(?:[eE][+−＋－-]?\p{Nd}+)?/gu;
// Quantities preserve their exact spelling, including compound units and
// powers. An unparsed suffix is *unknown*, never an unlabelled scalar.
const atom = String.raw`(?:°[CFK]|[%‰]|(?:nano|micro|milli)?seconds?|minutes?|hours?|(?:da|[YZEPTGMkhdcmunpfazyµμ])?(?:min|mol|Hz|Pa|Ω|[sVAgWmLFKCHJNTSlB])|h)(?:(?:[⁺⁻]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+)|\^[+−-]?\d+)?(?![\p{L}\p{M}\p{N}°%‰^⁺⁻])`;
const units = new RegExp(
  String.raw`^[ \t]*${atom}(?:(?:[ \t]*[/⁄·⋅×*][ \t]*|[ \t]+per[ \t]+|[ \t]+)${atom})*`,
  'u',
);
const valueBoundary =
  /^[ \t]*(?:$|[;,，；。！？)）\]}\r\n]|[.!?](?=\s|$)|±|\([ \t]*(?:SD|SEM|SE|standard\s+(?:deviation|error))\b)/iu;
const nextRole =
  /^[ \t]+(?:(?:and|or)[ \t]+)?(?:at|under|for|condition|whereas|while|but|versus|vs|compared|control)\b|^[ \t]*(?:下|对照|误差)/iu;
const conditionBefore =
  /(?:\b(?:at|under|for|condition)\s+|(?:在|温度|剂量|压力|浓度)\s*[:=：]?\s*)$/iu;
const conditionAfter = /^[ \t]+(?:the|a|an|no|not|gave|yielded|was|were)\b/iu;

function quantities(text) {
  const spans = [];
  let end = 0;
  for (const m of text.matchAll(number)) {
    if (m.index < end) continue; // a power or an opaque suffix already covered by its quantity
    const digitsEnd = m.index + m[0].length;
    const unitLength = units.exec(text.slice(digitsEnd))?.[0].length ?? 0;
    end = digitsEnd + unitLength;
    const tail = text.slice(end);
    const delimited =
      valueBoundary.test(tail) ||
      nextRole.test(tail) ||
      (conditionAfter.test(tail) &&
        conditionBefore.test(text.slice(Math.max(0, m.index - 80), m.index)));
    const status = delimited ? (unitLength ? 'unit' : 'bare') : 'unknown';
    if (status === 'unknown') {
      // Keep the ambiguous unit material inside the protected extent. Stop
      // before a new clause; do not let a quote end inside this extent.
      const stop = tail.search(/[;,，；。！？\r\n]|[.!?](?=\s|$)/u);
      const opaque = (stop < 0 ? tail : tail.slice(0, stop)).trimEnd();
      end += opaque.length || (tail[0] ? 1 : 0);
    }
    spans.push({ start: m.index, end, status });
  }
  const complete = [];
  for (const n of spans) {
    const before = complete.at(-1);
    if (
      before?.status === 'bare' &&
      n.status === 'unit' &&
      /^\s*±\s*$/u.test(text.slice(before.end, n.start))
    ) {
      // In "12 ± 0.2 ms" the suffix might apply to both values. Never
      // present the leading value as if the original specified no unit.
      complete[complete.length - 1] = {
        start: before.start,
        end: n.end,
        status: 'unknown',
      };
    } else complete.push(n);
  }
  return complete;
}

// Check boundaries in the source, not on tokens re-read from the proposed
// excerpt. In particular `12.5` is one span, while an original `.5` is valid.
function literalOffset(source, part, spans, from = 0, limit = source.length) {
  if (!short(part)) return -1;
  let left = 0,
    right = 0;
  for (
    let i = source.indexOf(part, from);
    i >= 0 && i + part.length <= limit;
    i = source.indexOf(part, i + 1)
  ) {
    const end = i + part.length;
    while (spans[left]?.end <= i) left++;
    while (spans[right]?.end <= end) right++;
    if (spans[left]?.start < i || spans[right]?.start < end) continue;
    const before = source[i - 1] ?? '',
      after = source.slice(end);
    if (/^[\wµμ]/u.test(part) && /[\wµμ]/u.test(before)) continue;
    if (/^\d/u.test(part) && /[.+−-]/u.test(before)) continue;
    if (/[\wµμ]$/u.test(part) && /^[\wµμ]/u.test(after)) continue;
    // Also refuse incomplete unit continuations outside the recognized unit set.
    if (
      /\d[^.!?;；。！？]*$/u.test(part) &&
      /^(?:\s*[/⁄·⋅*^]\s*[\p{L}\d+−-]|[⁺⁻⁰¹²³⁴⁵⁶⁷⁸⁹])/u.test(after)
    )
      continue;
    return i;
  }
  return -1;
}

export function evidenceSpan(text, quote) {
  const spans = quantities(text),
    offset = literalOffset(text, quote, spans);
  return offset < 0
    ? null
    : { text, spans, offset, end: offset + quote.length };
}

const chineseCount =
  /(?:为|等于|是|高于|低于|达到|测得)\s*[零〇一二两三四五六七八九十百千万亿]+(?=\s*(?:$|[。！？；，,.!?;]))|一半|翻倍/u;
const quantitative =
  /\p{N}|\b(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|billion|half|quarter|dozen|twice)\b|\ban?\s+(?:(?:nano|micro|milli)?second|minute|hour)\b|[零〇一二两三四五六七八九十百千万亿]+\s*(?:分之|点|毫秒|秒|分钟|小时|赫兹|摄氏度|开尔文|(?:毫|千)?[米克]|倍|次|例|个样本|[%％])/iu;

// Do not let an inline abbreviation (e.g., a series of dotted initials)
// reset the scope of a condition. This is not general sentence recognition.
const sentenceEnd =
  /[。!?！？]|(?<!\b(?:vs|cf|ca|approx))(?<!\b\p{L}\.[ \t]*\p{L})[.．](?=\s|$|[.。!?！？．])/giu;
const attachedEnd =
  /^(?:\s*(?:[。!?！？]|[.．](?!\p{Nd})|[（(]\s*[?!？！]+\s*[)）]))+/u;
const suspendReport =
  /[!?！？]|\b(?:either|or|nor|alternatively|if|unless|whether|assuming|suppos(?:e|ing)|might|may|could|would|perhaps|possibly)\b|或|还是|如果|假如|若|是否|能否|可能/iu;
const clauseBreak = /[;；]|\b(?:whereas|while|but)\b|[,，]\s*(?:但|而)/giu;
const joinsCondition =
  /(?:[,，]\s*)?\band\b|[,，](?:\s*(?:并且|以及))?|并且|以及/giu;
const delimiters = new Map(
  Object.entries({
    '(': ')',
    '（': '）',
    '[': ']',
    '【': '】',
    '{': '}',
    '“': '”',
    '‘': '’',
    '「': '」',
    '『': '』',
    '"': '"',
  }),
);
const noMeasurement =
  /^(?:no [\p{L}\p{M} -]+ (?:was|were) (?:measured|recorded|reported|taken|made)|(?:未(?:测得|测量|报告|记录)|没有(?:测量|报告|记录))[^,，;；]*)$/iu;
const namedCondition =
  /(?:(?:\b(?:at|under|for)\s+)?\bcondition\s+|条件\s*)([\p{L}\p{N}_-]+)|在([^,，;；。\n]{1,40}?)下/dgiu;
const numericCondition =
  /(?:\b(?:at|under|for)\s+(?:(?:an?|the)\s+)?(?:(?:temperature|dose|pressure|concentration)\s+of\s+)?|\b(?:condition|temperature|dose|pressure|concentration)\s*[:=]\s*|(?:在|温度|剂量|压力|浓度)\s*[:=：]?\s*)$/iu;
const comparisonLead =
  /^[\s,，]*(?:and\s+)?((?:versus|vs\.?|compared\s+(?:with|to))\s+|(?:the\s+)?control(?:\s+(?:sample|group))?\s*(?:(?:was|is|=|:)\s*)?|对照(?:样品|组)?\s*(?:为|是|=|：)?\s*)$/diu;
const uncertaintyLead =
  /^[\s,，(（]*((?:±|(?:uncertainty|SD|SEM|SE|standard\s+(?:deviation|error))(?:\s+(?:of|was|is))?|误差|标准差)\s*[:=：]?\s*)$/diu;
const auxiliary =
  /±|\b(?:versus|vs|control|compar(?:ed|ison)|SD|SEM|SE|uncertainty|standard\s+(?:deviation|error))\b|对照|误差|标准差/iu;
const reportLead =
  /(?:\b(?:was|were|is|are|gave|yielded|weighed|reached|measured|recorded|averaged|reported|took)(?:\s+as)?\s+|(?<![<>=!≤≥≠])[=＝]|为|测得|达到)\s*$/iu;
const noReport =
  /\b(?:no|not|never|unmeasured|expected|assumed|predicted|hypothetical|would|could|threshold|target|fictional|nominal)\b|未(?:测|记录|报告)|没有|未取得/iu;
const literalValueLabel = 'recorded value';
const labelSyntax = /^[\p{L}\p{M}]+(?:[ \t’'-][\p{L}\p{M}]+){0,15}$/u;
const labelConnector =
  /\b(?:and|or|at|under|for|if|then|when|while|to|was|were|is|are|rather|replaced|instead)\b/iu;
const reportDecor = /^(?:(?:the|a|an|measured|reported)\s+)*/iu;
// A source block may begin with a section label; it is not the metric.
const resultsHeading = /^\s*(?:results?\s*:|结果\s*[:：])[ \t]*/iu;
const weighedSubject =
  /^(?:(?:the|a)[ \t]+)?(?:sample|specimen)(?:[ \t]+[A-Z])?$/iu;
const metricLabels = new Map([
  ['时长', 'duration'],
  ['基准时长', 'benchmark duration'],
]);
function metricKey(text) {
  const label = text
    .trim()
    .replace(reportDecor, '')
    .replace(/[ \t]+/g, ' ');
  return labelSyntax.test(label) && !labelConnector.test(label)
    ? (metricLabels.get(label) ?? label)
    : null;
}

const covers = (outer, inner) =>
  outer.start <= inner.start && inner.end <= outer.end;
const slot = (value, start = value.start, end = value.end) => ({
  start,
  end,
  value,
});

function conditionSlots(text, spans) {
  const names = Array.from(text.matchAll(namedCondition), (m) => {
    const [start, end] = m.indices[1] ?? m.indices[2];
    return slot({ start, end }, m.index, m.index + m[0].length);
  });
  let previous = 0,
    name = 0;
  const numeric = [];
  for (const n of spans) {
    const from = Math.max(previous, n.start - 96);
    previous = n.end;
    while (names[name]?.end <= n.start) name++;
    if (names[name] && covers(names[name], n)) continue;
    const lead = numericCondition.exec(text.slice(from, n.start));
    if (lead) numeric.push(slot(n, from + lead.index));
  }
  return [...names, ...numeric].sort((a, b) => a.start - b.start);
}

function topLevel(text) {
  const open = [],
    top = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) {
    top[i] = open.length === 0;
    const ch = text[i];
    if (ch === open.at(-1)) open.pop();
    else if (delimiters.has(ch)) open.push(delimiters.get(ch));
  }
  return top;
}

function* sentences(text, top) {
  let start = 0;
  for (const m of text.matchAll(sentenceEnd)) {
    const end = m.index;
    if (end < start || !top[end]) continue;
    const attached = attachedEnd.exec(text.slice(end + 1))?.[0] ?? '';
    yield { start, end, declarative: !attached && /^[.。．]$/u.test(m[0]) };
    start = end + 1 + attached.length;
  }
  if (start < text.length) yield { start, end: text.length, declarative: true };
}

// These explicit siblings carry no main result. They can delimit a report
// (e.g. "and at 40 K no delay was measured"), but cannot contribute a value to it.
function independentNonResult(text, { start, end, values, qualifiers }) {
  if (qualifiers.length > 1) return false;
  const condition = qualifiers[0];
  if (
    (!condition || !text.slice(start, condition.start).trim()) &&
    values.every((n) => condition && covers(condition, n)) &&
    noMeasurement.test(
      text
        .slice(condition?.end ?? start, end)
        .replace(/^[\s,，]+/u, '')
        .trimEnd(),
    )
  )
    return true;
  const n = values[0];
  if (condition || values.length !== 1 || n.status === 'unknown') return false;
  const prefix = text.slice(start, n.start);
  return (
    (comparisonLead.test(prefix) || uncertaintyLead.test(prefix)) &&
    !text.slice(n.end, end).trim()
  );
}

function* observations(text, spans) {
  const top = topLevel(text),
    conditions = conditionSlots(text, spans);
  const leads = new Set(conditions.map((x) => x.start));
  const cuts = [...text.matchAll(clauseBreak)].filter((m) => top[m.index]);
  for (const cut of text.matchAll(joinsCondition)) {
    const edge = cut.index + cut[0].length;
    const next = edge + /^\s*/u.exec(text.slice(edge))[0].length;
    if (top[cut.index] && leads.has(next)) cuts.push(cut);
  }
  cuts.sort((a, b) => a.index - b.index);
  let cutIndex = 0,
    valueIndex = 0,
    conditionIndex = 0;
  for (const sentence of sentences(text, top)) {
    // Keep mood and alternative/conditional scope until *after* considering
    // the full source sentence. A citation can omit these words, a proof cannot.
    if (
      !sentence.declarative ||
      suspendReport.test(text.slice(sentence.start, sentence.end))
    )
      continue;
    while (cuts[cutIndex]?.index < sentence.start) cutIndex++;
    const reports = [];
    let start = sentence.start,
      independent = true;
    for (;;) {
      const cut =
        cuts[cutIndex]?.index < sentence.end ? cuts[cutIndex++] : null;
      const end = cut?.index ?? sentence.end;
      if (end < start) continue;
      const values = [],
        qualifiers = [];
      for (; spans[valueIndex]?.start < end; valueIndex++) {
        const n = spans[valueIndex];
        if (n.start >= start && n.end <= end) values.push(n);
      }
      for (; conditions[conditionIndex]?.start < end; conditionIndex++) {
        const c = conditions[conditionIndex];
        if (c.start >= start && c.end <= end) qualifiers.push(c);
      }
      const area = { start, end, values, qualifiers };
      const fields = values.length ? measuredFields(text, area) : null;
      if (fields) reports.push({ start, end, fields });
      else if (!independentNonResult(text, area)) independent = false;
      if (!cut) break;
      start = end + cut[0].length;
    }
    // A dangling condition or an unknown head is not evidence that the
    // remaining clause is independent. Never validate an orphaned suffix.
    if (independent) yield* reports;
  }
}

function measuredFields(text, area) {
  // A deliberately limited observation grammar: one reported main value,
  // at most one explicit condition, and directly marked auxiliary values.
  if (
    area.qualifiers.length > 1 ||
    area.values.some((n) => n.status === 'unknown') ||
    noReport.test(text.slice(area.start, area.end))
  )
    return null;
  const reportStart =
    area.start +
    (resultsHeading.exec(text.slice(area.start, area.end))?.[0].length ?? 0);
  let condition = area.qualifiers[0];
  const fields = { condition };
  let previousEnd = reportStart,
    isolated = false,
    predicate;
  for (const n of area.values) {
    const from = previousEnd,
      prefix = text.slice(from, n.start);
    previousEnd = n.end;
    if (condition && covers(condition, n)) continue;
    const comparison = comparisonLead.exec(prefix),
      error = uncertaintyLead.exec(prefix);
    if (comparison || error) {
      const role = comparison ? 'comparison' : 'uncertainty';
      if (!fields.result || fields[role]) return null;
      fields[role] = slot(n, from + (comparison ?? error).indices[1][0]);
      continue;
    }
    if (fields.result || auxiliary.test(text.slice(reportStart, n.start)))
      return null;
    isolated = !text.slice(0, n.start).trim() && !text.slice(n.end).trim();
    if (!isolated) {
      const verb = reportLead.exec(prefix);
      if (!verb) return null;
      predicate = verb[0].trim().toLowerCase();
      const end = from + verb.index;
      const afterCondition = condition && condition.end <= end;
      if (afterCondition && text.slice(reportStart, condition.start).trim())
        return null;
      const start = afterCondition ? condition.end : reportStart;
      const head = text.slice(start, end);
      const lead = /^[\s,，]*(?:的\s*)?/u.exec(head)[0].length;
      const subject = head.slice(lead).trimEnd();
      const weighing = /^weighed(?:\s+as)?$/u.test(predicate);
      if (weighing) {
        const fullSubject = (
          afterCondition ? head.replace(/^\s*[,，]/u, '') : head
        ).trim();
        // "recorded value" omits a metric label, not evidence of a direct report.
        // Do not discard an unknown heading or send an unsupported form through metricKey.
        if (predicate !== 'weighed' || !weighedSubject.test(fullSubject))
          return null;
      }
      // A direct result can be present even when the original does not label
      // the metric (e.g. "Condition R gave …" or an explicit "it was …").
      const conditionReport =
        afterCondition && /^(?:gave|yielded)$/u.test(predicate);
      const modifier =
        conditionReport && /^with [\p{L}\p{M} ]+$/iu.test(subject);
      const unlabelled =
        (conditionReport && (!subject || modifier)) ||
        (afterCondition && /^it$/iu.test(subject)) ||
        weighing;
      if (modifier) {
        const end = start + lead + subject.length;
        condition = fields.condition = slot(
          { start: condition.value.start, end },
          condition.start,
        );
      }
      if (!unlabelled) {
        const metric = metricKey(subject);
        if (!metric || metric === literalValueLabel) return null;
        fields.metric = {
          start: start + lead + subject.match(reportDecor)[0].length,
          end: start + lead + subject.length,
          key: metric,
        };
      }
    }
    fields.result = slot(n);
  }
  if (!fields.result) return null;
  // Mixed explicit and implicit units in an auxiliary construction require
  // inference. Preserve only reports whose positions are separately complete.
  if (
    [fields.comparison, fields.uncertainty].some(
      (aux) => aux && aux.value.status !== fields.result.value.status,
    )
  )
    return null;
  const postCondition = condition && condition.start >= fields.result.end;
  if (postCondition) {
    if (
      fields.comparison ||
      fields.uncertainty ||
      text.slice(fields.result.end, condition.start).trim()
    )
      return null;
    previousEnd = condition.end;
  }
  const tail = text.slice(previousEnd, area.end);
  if (
    !/^[\s,，]*$/u.test(tail) &&
    !(fields.uncertainty && /^\s*[)）]\s*$/u.test(tail))
  )
    return null;
  const ordered = Object.values(fields)
    .filter(Boolean)
    .sort((a, b) => a.start - b.start);
  return ordered.some((entry, i) => i > 0 && ordered[i - 1].end > entry.start)
    ? null
    : { ...fields, isolated, predicate };
}

function fieldMatches(evidence, field, part) {
  if (!field || !short(part)) return false;
  // Match inside this role's exact range, covering its value/identifier. An
  // identical value in a different role is not a candidate for this field.
  const from = Math.max(
    evidence.offset,
    field.start,
    field.value.end - part.length,
  );
  const end = Math.min(
    evidence.end,
    field.end,
    field.value.start + part.length,
  );
  return literalOffset(evidence.text, part, evidence.spans, from, end) >= 0;
}

function* citedObservations(evidence) {
  for (const { start, end, fields } of observations(
    evidence.text,
    evidence.spans,
  )) {
    if (end <= evidence.offset || start >= evidence.end) continue;
    if (
      !fields.metric ||
      covers({ start: evidence.offset, end: evidence.end }, fields.metric)
    )
      yield fields;
  }
}

const fieldText = (text, field) => text.slice(field.start, field.end);
function conditionAlias(text, field) {
  const lead = text.slice(field.start, field.value.start);
  if (field.end === field.value.end && /^at\s+$/iu.test(lead))
    return fieldText(text, field.value); // a point value, not a threshold or duration
  const named = /^((?:at|under|for)\s+)condition\s+$/iu.exec(lead);
  if (named) return text.slice(field.start + named[1].length, field.end);
  // Preserve the existing literal same-temperature frame without guessing
  // which parts of other free-form qualifiers can be dropped.
  if (fieldText(text, field) === '在相同温度下') return '相同温度';
  return null;
}

function conditionMatches(evidence, field, part) {
  if (!field || !short(part)) return false;
  const { text } = evidence;
  // The value span alone is not a condition. Require the complete original
  // relation unless the source itself licenses one of the exact display aliases.
  return (
    (part === fieldText(text, field) || part === conditionAlias(text, field)) &&
    fieldMatches(evidence, field, part)
  );
}

function supportsDataRow(evidence, row) {
  if (!short(row?.metric) || !short(row.result)) return false;
  for (const fields of citedObservations(evidence)) {
    if (
      (fields.metric
        ? metricKey(row.metric) !== fields.metric.key
        : row.metric !== literalValueLabel) ||
      !fieldMatches(evidence, fields.result, row.result)
    )
      continue;
    const exactCondition =
      row.condition === null
        ? !fields.condition
        : conditionMatches(evidence, fields.condition, row.condition);
    if (
      exactCondition &&
      ['comparison', 'uncertainty'].every(
        (role) =>
          row[role] === null || fieldMatches(evidence, fields[role], row[role]),
      )
    )
      return true;
  }
  return false;
}

const conditionKey = (text, field) =>
  fieldText(text, field).replace(
    /^(?:(?:at|under|for)\s+)?condition\b|^(?:at|under|for)\b/iu,
    (prefix) => prefix.toLowerCase(), // case-normalize grammar only, never unit or condition ID
  );
function supportsText(evidence, value) {
  // A fixed direction to the anchored excerpt asserts nothing about its
  // content. All other factual prose needs a positive, role-bound proof.
  const whole = value.trim();
  if (whole === '可查阅原文。') return true;
  const text = whole.replace(/[.。]$/u, '').trimEnd();
  const bare = /^(?:The cited value was |引文原值为\s*)?(.+)$/u.exec(text)?.[1];
  for (const fields of citedObservations(evidence)) {
    if (
      fields.isolated &&
      (whole === '该引文给出了原值。' ||
        fieldMatches(evidence, fields.result, bare))
    )
      return true;
  }
  const spans = quantities(text);
  const areas = [...observations(text, spans)];
  if (
    areas.length !== 1 ||
    text.slice(0, areas[0].start).trim() ||
    text.slice(areas[0].end).trim()
  )
    return false;
  const offered = areas[0].fields;
  if (!offered.metric) return false;
  for (const fields of citedObservations(evidence)) {
    if (
      fields.isolated ||
      fields.metric?.key !== offered.metric?.key ||
      fields.predicate !== offered.predicate ||
      !fieldMatches(evidence, fields.result, fieldText(text, offered.result)) ||
      !!offered.condition !== !!fields.condition
    )
      continue;
    if (
      offered.condition &&
      (conditionKey(evidence.text, fields.condition) !==
        conditionKey(text, offered.condition) ||
        !covers(
          { start: evidence.offset, end: evidence.end },
          fields.condition,
        ))
    )
      continue;
    if (
      ['comparison', 'uncertainty'].every(
        (role) =>
          !offered[role] ||
          fieldMatches(evidence, fields[role], fieldText(text, offered[role])),
      )
    )
      return true;
  }
  return false;
}

function checkText(text, refs, asserted) {
  const proven = refs.some((r) => supportsText(r.evidence, text));
  // Keep the existing rejection diagnostic for detectable unsupported
  // quantities even in reading notes. A negative detection never grants trust.
  if (
    !proven &&
    (asserted || quantitative.test(text) || chineseCount.test(text))
  )
    reject('CARD_NUMBER');
  return proven;
}

export function acceptCard(raw, delivered) {
  if (typeof raw !== 'string' || Buffer.byteLength(raw) > 16384)
    reject('CARD_SIZE');
  let c;
  try {
    c = JSON.parse(raw);
  } catch {
    reject('CARD_JSON');
  }
  assessCard(c, delivered);
  return c;
}

// The same proof is used at write, locate, and replay. A valid display card
// can carry free reading notes; only an entirely verified card may be replayed.
export function assessCard(c, delivered) {
  shape(c, [
    'v',
    'question',
    'object',
    'method',
    'claims',
    'data',
    'limits',
    'evidence',
  ]);
  if (c.v !== 1) reject('CARD_VERSION');
  array(c.evidence, 6);
  array(c.claims, 3);
  array(c.data, 3);
  array(c.limits, 2);
  const blocks = new Map(delivered.map((b) => [b.block, b.text])),
    refs = new Map();
  for (const e of c.evidence) {
    shape(e, ['id', 'block', 'quote']);
    const evidence =
      blocks.has(e.block) &&
      short(e.quote, 480) &&
      evidenceSpan(blocks.get(e.block), e.quote);
    if (
      !short(e.id, 16) ||
      !/^e[1-9]\d*$/.test(e.id) ||
      refs.has(e.id) ||
      !evidence ||
      [...refs.values()].some((r) => r.block === e.block && r.quote === e.quote)
    )
      reject('CARD_EVIDENCE');
    refs.set(e.id, { ...e, evidence });
  }
  let replayable = true;
  for (const value of [c.question, c.object, c.method]) {
    if (value === null) continue;
    if (!short(value) || !refs.size) reject('CARD_SOURCE_REQUIRED');
    if (!checkText(value, [...refs.values()], false)) replayable = false;
  }
  for (const row of [...c.claims, ...c.limits]) {
    shape(row, ['kind', 'text', 'e']);
    if (
      !short(row.text) ||
      !['fact', 'author_claim', 'analysis', 'hypothesis'].includes(row.kind)
    )
      reject('CARD_CLAIM');
    const asserted = row.kind === 'fact' || row.kind === 'author_claim';
    if ((asserted || row.e !== null) && !refs.has(row.e))
      reject('CARD_SOURCE_REQUIRED');
    if (!checkText(row.text, row.e === null ? [] : [refs.get(row.e)], asserted))
      replayable = false;
  }
  for (const row of c.data) {
    shape(row, [
      'metric',
      'result',
      'comparison',
      'condition',
      'uncertainty',
      'e',
    ]);
    const ref = refs.get(row.e);
    if (!ref || !supportsDataRow(ref.evidence, row)) reject('CARD_DATA');
  }
  return { replayable };
}

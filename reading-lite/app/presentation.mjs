// Copyright (c) 2026 quallucan · MIT
import { metadataView } from '../services/host/dist/library/metadata.js';
import { historicalAnchor, turnBinding } from './store.mjs';
const kind = {
  fact: '文中事实',
  author_claim: '作者主张',
  analysis: '分析',
  hypothesis: '假设',
};
const fallback = '当前材料不足';
export const errors = {
  CARD_JSON: '首卡不是完整的纯 JSON',
  CARD_EVIDENCE: '短引无法回到本轮投递块',
  CARD_NUMBER: '陈述或数量无法由引文核实',
  CARD_DATA: '数据行不能从同一条短引核对',
  NO_EXTRACTABLE_TEXT: '没有可用文本层；请换数字 PDF，不会启动 OCR',
  SCOPE_TOO_LARGE: '范围或同篇历史过大，请选单页；不会静默截断',
  FIXTURE_SAMPLE_ONLY: '此 PDF 可本地阅读；固定回答仅适用于随包演示文章',
  PI_OFFLINE_FAILED: '离线 Pi 未返回完整回答；所选页需包含示例结果',
  PI_STREAM_INCOMPLETE: '回答流未完整结束；未保存答案',
  PI_STREAM_INVALID: '回答流格式异常；未保存答案',
  PI_STREAM_LIMIT: '回答流超过上限；未保存答案',
  PI_EXCHANGE_FAILED: '生成传输失败；未重发',
  PI_TIMEOUT: '生成超时；未重发',
  CANCELLED: '已取消',
  INTERRUPTED: '关闭前未完成',
  TURN_SOURCE_MISMATCH: '轮次的原文版次无法核对',
  ANSWER_UNAVAILABLE: '已存回答不可读取',
};
// Output is plain text. A model newline must not create a separate fact row.
const inline = (text) =>
  String(text).replace(/\s*[\r\n\u0085\u2028\u2029]+\s*/gu, ' ');
function renderCard(c, active) {
  const note = (label, text) =>
    `阅读说明 · ${label}：${inline(text ?? fallback)}`;
  const citation = (id) => (active.has(id) ? ` [${id}]` : '');
  const claim = (r) => {
    const label = kind[r.kind];
    return r.kind === 'fact' || r.kind === 'author_claim'
      ? active.has(r.e)
        ? label
        : `原标注（未核验） · ${label}`
      : `阅读说明 · ${label}`;
  };
  const rows = [
    note('研究问题', c.question),
    note('对象', c.object),
    note('方法', c.method),
  ];
  for (const r of c.claims)
    rows.push(`${claim(r)}：${inline(r.text)}${citation(r.e)}`);
  for (const d of c.data) {
    const [metric, result, condition, comparison, uncertainty] = [
      d.metric,
      d.result,
      d.condition ?? '未知',
      d.comparison ?? '未知',
      d.uncertainty ?? '未知',
    ].map(inline);
    const label = active.has(d.e) ? metric : `原数据（未核验） · ${metric}`;
    rows.push(
      `${label}：${result}；条件 ${condition}；对照 ${comparison}；误差 ${uncertainty}${citation(d.e)}`,
    );
  }
  for (const r of c.limits)
    rows.push(`局限（${claim(r)}）：${inline(r.text)}${citation(r.e)}`);
  return rows.join('\n');
}
export function view(store, version, includeBlocks = true) {
  if (typeof includeBlocks !== 'boolean') throw Error('INVALID_READ_OPTIONS');
  const s = store.source(version, { includeBlocks }),
    b = metadataView(s.bib),
    ts = store.turns(version),
    turns = [],
    refs = [],
    cards = [],
    chat = [];
  for (const [i, t] of ts.entries()) {
    const binding = turnBinding(t.scope, s),
      label = t.scope.label ?? '范围未记录',
      state = t.state === 'ok' && t.answer === null ? 'unavailable' : t.state,
      reason = state === 'unavailable' ? 'ANSWER_UNAVAILABLE' : t.reason;
    turns.push({
      id: t.id,
      version: t.version,
      action: t.action,
      state,
      reason,
      page: t.scope.page ?? null,
      blockCount: t.scope.blocks?.length ?? 0,
      label,
      binding,
      sha: t.scope.binding?.sha ?? null,
      parse: t.scope.binding?.parse ?? null,
      model: t.model,
      format: t.format,
      profile: t.scope.profile ?? null,
      createdAt: t.created,
    });
    const target = t.action === 'card' ? cards : chat;
    target.push(
      `第 ${i + 1} 轮 · ${label} · ${t.action === 'card' ? '阅读卡' : '追问'}`,
    );
    if (t.question) target.push('问：' + t.question);
    if (state !== 'ok') {
      const displayBlocks =
        reason === 'NO_EXTRACTABLE_TEXT'
          ? t.scope.page === null
            ? includeBlocks
              ? s.blocks
              : store.source(version, { includeBlocks: true }).blocks
            : store.page(version, t.scope.page).blocks
          : [];
      const hasDisplayText = displayBlocks.some((b) => b.text.trim());
      const message =
        reason === 'NO_EXTRACTABLE_TEXT'
          ? hasDisplayText
            ? '已有文本可展示，但本轮没有可可靠引用的块；请换页/范围并人工核对原文，不启用 OCR，不恢复降级文本为证据。未发送模型。'
            : t.scope.page !== null
              ? `所选 PDF 第 ${t.scope.page} 页没有可用文本；请换页或选其他可读范围，不表示整篇无文本。未发送模型。`
              : errors[reason]
          : (errors[reason] ?? reason ?? '尚未完成');
      target.push(`${state}：${message}`, '');
      continue;
    }
    if (t.action === 'ask') {
      target.push('答：' + t.answer, '');
      continue;
    }
    const active = new Set();
    for (const e of binding === 'unavailable' ? [] : t.answer.evidence) {
      // A saved anchor is a claim to verify, not a substitute for locating the live block.
      const anchor = historicalAnchor(store, version, t.id, e.id);
      if (!anchor || anchor.block !== e.block) continue;
      const { page, block, blockId } = anchor;
      active.add(e.id);
      refs.push({
        turn: t.id,
        id: e.id,
        version,
        sha: s.sha,
        parse: s.artifact.id,
        page,
        block,
        blockId,
        binding,
        label: `第 ${i + 1} 轮 [${e.id}] ${e.quote}`,
      });
    }
    target.push(renderCard(t.answer, active), '');
  }
  const header = {
    title: b.title.value,
    date: b.publicationDate.value,
    authors: b.authors.values.map((x) => x.name).join('; '),
    first: b.firstAffiliation.value?.name ?? null,
  };
  return {
    version,
    paper: s.paper,
    sha: s.sha,
    parse: s.artifact.id,
    pageCount: s.artifact.pageCount,
    status: s.artifact.status,
    header,
    bibliography: { ...b, manualRevision: s.bib.manualRevision },
    blocksIncluded: includeBlocks,
    blocks: s.blocks.map(
      ({ block, text, page, textQuality, quoteEligible }) => ({
        block,
        text,
        page,
        textQuality,
        quoteEligible,
      }),
    ),
    cards: cards.join('\n'),
    chat: chat.join('\n'),
    refs,
    turns,
    turnCount: ts.length,
  };
}

// Copyright (c) 2026 quallucan · MIT
// The simulated component: only this synthetic sample has an answer. Never answer other PDFs with it.
export const sampleSha =
  '8b3c49197a7de1240b2cbde26bf74ee524b34587bfb90f97d34df2bb5db736b9';
export const quote =
  'The reported benchmark duration was 2.0 s under Condition R.';
export const fixedReply =
  '在 Condition R 下，文中报告的基准时长为 2.0 s。这是自造材料中的示例值，不代表独立验证的测量。';
export function fixedResponse(body) {
  const input = JSON.parse(body.messages.at(-1).content);
  const b = input.blocks.find((b) => b.text.includes(quote));
  if (!b) throw Error('FIXTURE_RANGE');
  const card = {
    v: 1,
    question: null,
    object: null,
    method: null,
    claims: [{ kind: 'author_claim', text: quote, e: 'e1' }],
    data: [
      {
        metric: '基准时长',
        result: '2.0 s',
        comparison: null,
        condition: 'under Condition R',
        uncertainty: null,
        e: 'e1',
      },
    ],
    limits: [],
    evidence: [{ id: 'e1', block: b.block, quote }],
  };
  const content = input.action === 'card' ? JSON.stringify(card) : fixedReply;
  const chunk = {
    id: 'offline',
    model: body.model,
    choices: [
      {
        index: 0,
        delta: { role: 'assistant', content },
        finish_reason: 'stop',
      },
    ],
  };
  return new Response(
    'data: ' + JSON.stringify(chunk) + '\n\ndata: [DONE]\n\n',
    { headers: { 'content-type': 'text/event-stream' } },
  );
}

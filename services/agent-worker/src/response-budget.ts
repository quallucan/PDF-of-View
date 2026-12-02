import {
  MODEL_RESPONSE_POLICY as policy,
  ModelBoundaryError,
  type ModelOutputLimitDiagnostic,
} from '@pdf-of-view/contracts/model-security';

type Boundary = Exclude<
  ModelOutputLimitDiagnostic['boundary'],
  'output_tokens' | 'finish_length'
>;
function invalid(): never {
  throw new ModelBoundaryError('MODEL_INVALID_RESPONSE');
}
const object = (v: unknown): v is Record<string, any> =>
  v !== null && typeof v === 'object' && !Array.isArray(v);
export class ResponseBudgetExceeded extends Error {
  constructor(
    readonly boundary: Boundary,
    readonly observed: number,
    readonly limit: number,
  ) {
    super('MODEL_OUTPUT_LIMIT');
  }
}
function bounded(boundary: Boundary, value: number, limit: number) {
  if (value > limit) throw new ResponseBudgetExceeded(boundary, value, limit);
}
// Reserve an isolated high surrogate as U+FFFD (3 bytes). If the next delta
// completes it, add only one byte (4 in total), never merge unrelated streams.
class Utf8Counter {
  value = 0;
  private high = new Set<string>();
  constructor(
    private boundary: Boundary,
    private limit: number,
  ) {}
  add(key: string, text: unknown) {
    if (typeof text !== 'string') invalid();
    if (!text.length) return;
    const first = text.charCodeAt(0),
      last = text.charCodeAt(text.length - 1);
    this.value +=
      Buffer.byteLength(text) -
      (this.high.has(key) && first >= 0xdc00 && first <= 0xdfff ? 2 : 0);
    if (last >= 0xd800 && last <= 0xdbff) this.high.add(key);
    else this.high.delete(key);
    bounded(this.boundary, this.value, this.limit);
  }
}
/** One instance per runModelSession. Counters deliberately survive each HTTP response. */
export class ModelResponseBudget {
  responseBytes = 0;
  frames = 0;
  readonly arguments = new Utf8Counter(
    'tool_argument_bytes',
    policy.toolArgumentBytes,
  );
  readonly text = new Utf8Counter('text_bytes', policy.textBytes);
  readonly thinking = new Utf8Counter('thinking_bytes', policy.thinkingBytes);
  private responses = 0;
  constructor(private api: 'openai-completions' | 'anthropic-messages') {}
  openResponse() {
    return new BoundedSseResponse(this, this.api, ++this.responses);
  }
  receive(value: Uint8Array) {
    if (!(value instanceof Uint8Array)) invalid();
    this.responseBytes += value.byteLength;
    bounded('response_bytes', this.responseBytes, policy.responseBytes);
  }
  frame() {
    bounded('sse_frames', ++this.frames, policy.frames);
  }
}

type Tool = {
  json: string;
  choice: number;
  hasDelta: boolean;
  direct?: object;
};
/** Buffers at most one 64KiB frame, not the body. Original bytes go to the SDK unchanged. */
class BoundedSseResponse {
  private buffer = new Uint8Array(policy.frameBytes);
  private used = 0;
  private position = 0;
  private lineBytes = 0;
  private cr = false;
  private firstFrame = true;
  private terminal = false;
  private messageStarted = false;
  private reasons = new Map<number, string>();
  private choices = new Set<number>();
  private blocks = new Map<number, { kind: string; closed: boolean }>();
  private tools = new Map<string, Tool>();
  constructor(
    private owner: ModelResponseBudget,
    private api: 'openai-completions' | 'anthropic-messages',
    private response: number,
  ) {}
  write(value: Uint8Array) {
    this.owner.receive(value);
    for (const byte of value) {
      this.position++;
      if (this.cr) {
        this.cr = false;
        if (byte === 10) {
          this.append(byte);
          this.newline();
          continue;
        }
        this.newline();
      }
      this.append(byte);
      if (byte === 13) this.cr = true;
      else if (byte === 10) this.newline();
      else {
        this.lineBytes++;
        // SSE discards one initial UTF-8 BOM, including for empty-line framing.
        // Raw/frame byte accounting still includes its original three bytes.
        if (
          this.position === 3 &&
          this.used === 3 &&
          this.buffer[0] === 0xef &&
          this.buffer[1] === 0xbb &&
          this.buffer[2] === 0xbf
        )
          this.lineBytes = 0;
      }
    }
  }
  finish() {
    if (this.cr) {
      this.cr = false;
      this.newline();
    }
    if (this.used || !this.terminal) invalid();
    this.tools.clear();
    this.blocks.clear();
  }
  private append(byte: number) {
    bounded('sse_frame_bytes', this.used + 1, policy.frameBytes);
    this.buffer[this.used++] = byte;
  }
  private newline() {
    if (this.lineBytes === 0) {
      this.completeFrame();
      this.used = 0;
    }
    this.lineBytes = 0;
  }
  private completeFrame() {
    this.owner.frame();
    let text: string;
    try {
      text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(
        this.buffer.subarray(0, this.used),
      );
    } catch {
      return invalid();
    }
    if (this.firstFrame) {
      text = text.replace(/^\uFEFF/, '');
      this.firstFrame = false;
    }
    const data: string[] = [];
    let event: string | undefined;
    for (const line of text.split(/\r\n|\r|\n/)) {
      if (!line || line.startsWith(':')) continue;
      const colon = line.indexOf(':'),
        field = colon < 0 ? line : line.slice(0, colon);
      let value = colon < 0 ? '' : line.slice(colon + 1);
      if (value.startsWith(' ')) value = value.slice(1);
      if (field === 'data') data.push(value);
      else if (field === 'event') event = value;
    }
    if (!data.length) return; // Heartbeats, empty and unknown-field frames still counted.
    if (this.terminal) invalid();
    const payload = data.join('\n');
    if (this.api === 'openai-completions' && payload.trim() === '[DONE]') {
      if (
        !this.choices.size ||
        [...this.choices].some((i) => !this.reasons.has(i))
      )
        invalid();
      this.validateTools();
      this.terminal = true;
      return;
    }
    let value: Record<string, any>;
    try {
      const v: unknown = JSON.parse(payload);
      if (!object(v)) return invalid();
      value = v;
    } catch {
      return invalid();
    }
    if (this.api === 'openai-completions') this.openai(value);
    else {
      if (event && event !== 'message' && event !== value.type) invalid();
      this.anthropic(value);
    }
  }
  private index(value: unknown) {
    if (!Number.isSafeInteger(value) || (value as number) < 0) invalid();
    return value as number;
  }
  private key(local: string) {
    return this.response + ':' + local;
  }
  private argument(local: string, value: unknown, choice: number) {
    if (typeof value !== 'string') invalid();
    const key = this.key(local);
    this.owner.arguments.add(key, value);
    const tool = this.tools.get(local) ?? { json: '', choice, hasDelta: false };
    tool.json += value;
    tool.hasDelta = true;
    this.tools.set(local, tool);
  }
  private openai(value: Record<string, any>) {
    if (value.choices === undefined) return; // Usage/vendor metadata is raw/frame bounded.
    if (!Array.isArray(value.choices)) invalid();
    for (const c of value.choices) {
      if (!object(c)) invalid();
      const index = this.index(c.index),
        delta = c.delta ?? {};
      this.choices.add(index);
      if (!object(delta)) invalid();
      if (delta.content !== undefined && delta.content !== null)
        this.owner.text.add(this.key('text:' + index), delta.content);
      for (const field of ['reasoning_content', 'reasoning', 'reasoning_text'])
        if (delta[field] !== undefined && delta[field] !== null)
          this.owner.thinking.add(this.key(field + ':' + index), delta[field]);
      if (
        delta.reasoning_details !== undefined &&
        delta.reasoning_details !== null
      ) {
        if (!Array.isArray(delta.reasoning_details)) invalid();
        if (delta.reasoning_details.length)
          this.owner.thinking.add(
            this.key('details:' + index),
            JSON.stringify(delta.reasoning_details),
          );
      }
      if (delta.tool_calls !== undefined && delta.tool_calls !== null) {
        if (!Array.isArray(delta.tool_calls)) invalid();
        for (const call of delta.tool_calls) {
          if (!object(call)) invalid();
          const local = index + ':' + this.index(call.index);
          if (!this.tools.has(local))
            this.tools.set(local, { json: '', choice: index, hasDelta: false });
          if (call.function !== undefined && call.function !== null) {
            if (!object(call.function)) invalid();
            if (call.function.arguments !== undefined)
              this.argument(local, call.function.arguments, index);
          }
        }
      }
      if (c.finish_reason !== undefined && c.finish_reason !== null) {
        if (
          ![
            'stop',
            'tool_calls',
            'length',
            'content_filter',
            'function_call',
          ].includes(c.finish_reason)
        )
          invalid();
        this.reasons.set(index, c.finish_reason);
      }
    }
  }
  private anthropic(value: Record<string, any>) {
    if (value.type === 'message_start') {
      if (this.messageStarted) invalid();
      this.messageStarted = true;
      return;
    }
    if (value.type === 'ping' || value.type === 'error') return;
    if (!this.messageStarted) invalid();
    if (value.type === 'content_block_start') {
      const i = this.index(value.index),
        block = value.content_block;
      if (
        !object(block) ||
        this.blocks.has(i) ||
        typeof block.type !== 'string'
      )
        invalid();
      this.blocks.set(i, { kind: block.type, closed: false });
      if (block.type === 'text')
        this.owner.text.add(this.key('text:' + i), block.text ?? '');
      else if (block.type === 'thinking') {
        this.owner.thinking.add(
          this.key('thinking:' + i),
          block.thinking ?? '',
        );
        // The pinned SDK retains initial signatures just like signature_delta.
        if (block.signature !== undefined)
          this.owner.thinking.add(this.key('signature:' + i), block.signature);
      } else if (block.type === 'redacted_thinking') {
        // Opaque data is consumed as thinkingSignature, not unconsumed metadata.
        this.owner.thinking.add(this.key('redacted:' + i), block.data);
      } else if (block.type === 'tool_use') {
        if (!object(block.input)) invalid();
        this.tools.set(String(i), {
          json: '',
          choice: 0,
          hasDelta: false,
          direct: block.input,
        });
        if (Object.keys(block.input).length)
          this.owner.arguments.add(
            this.key(String(i)),
            JSON.stringify(block.input),
          );
      }
    } else if (value.type === 'content_block_delta') {
      const i = this.index(value.index),
        block = this.blocks.get(i),
        delta = value.delta;
      if (!block || block.closed || !object(delta)) invalid();
      if (delta.type === 'text_delta' && block.kind === 'text')
        this.owner.text.add(this.key('text:' + i), delta.text);
      else if (delta.type === 'thinking_delta' && block.kind === 'thinking')
        this.owner.thinking.add(this.key('thinking:' + i), delta.thinking);
      else if (delta.type === 'signature_delta' && block.kind === 'thinking')
        this.owner.thinking.add(this.key('signature:' + i), delta.signature);
      else if (delta.type === 'input_json_delta' && block.kind === 'tool_use') {
        const tool = this.tools.get(String(i))!;
        if (tool.direct && Object.keys(tool.direct).length) invalid();
        this.argument(String(i), delta.partial_json, 0);
      } else invalid();
    } else if (value.type === 'content_block_stop') {
      const block = this.blocks.get(this.index(value.index));
      if (!block || block.closed) invalid();
      block.closed = true;
    } else if (value.type === 'message_delta') {
      if (
        value.delta?.stop_reason !== undefined &&
        value.delta?.stop_reason !== null
      ) {
        if (
          ![
            'end_turn',
            'stop_sequence',
            'tool_use',
            'max_tokens',
            'refusal',
            'pause_turn',
          ].includes(value.delta.stop_reason)
        )
          invalid();
        this.reasons.set(0, value.delta.stop_reason);
      }
    } else if (value.type === 'message_stop') {
      if (
        !this.reasons.has(0) ||
        [...this.blocks.values()].some((b) => !b.closed)
      )
        invalid();
      this.validateTools();
      this.terminal = true;
    }
  }
  private validateTools() {
    for (const tool of this.tools.values()) {
      // Preserve the existing SDK per-response length error as the primary cause.
      if (
        ['length', 'max_tokens'].includes(this.reasons.get(tool.choice) ?? '')
      )
        continue;
      let parsed: unknown;
      try {
        parsed = tool.hasDelta ? JSON.parse(tool.json) : tool.direct;
      } catch {
        return invalid();
      }
      if (!object(parsed)) invalid();
    }
  }
}

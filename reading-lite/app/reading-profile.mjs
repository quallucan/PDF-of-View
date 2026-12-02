// Copyright (c) 2026 quallucan · MIT
import { fields } from './pi-policy.mjs';

export function readingProfile(input, action, page) {
  const format = action === 'card' ? 'card_json' : 'markdown';
  if (input === undefined) return null;
  if (
    !fields(input, ['name', 'action', 'range', 'prompt', 'format']) ||
    typeof input.name !== 'string' ||
    !input.name.trim() ||
    input.name.length > 80 ||
    /[\u0000-\u001f\u007f]/.test(input.name) ||
    input.action !== action ||
    !['selected', 'page'].includes(input.range) ||
    input.format !== format ||
    typeof input.prompt !== 'string' ||
    !input.prompt.trim() ||
    Buffer.byteLength(input.prompt) > 1024 ||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(input.prompt)
  )
    throw Error('INVALID_READING_PROFILE');
  if (input.range === 'page' && page === null)
    throw Error('PROFILE_PAGE_REQUIRED');
  return {
    name: input.name.trim(),
    range: input.range,
    format,
    prompt: input.prompt.trim(),
  };
}

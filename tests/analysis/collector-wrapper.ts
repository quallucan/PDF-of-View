import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import * as validation from '../../services/host/src/analysis/validator.js';
import * as classification from '../../services/host/src/analysis/classification.js';
import { createAnalysisAttemptCollector } from '../../tools/b09-analysis-check.mjs';
import { portablePath } from '../../tools/runtime-common.mjs';

// Calls the production attempt collector directly. Only the caller-owned sink,
// model and explicitly named observers/activity boundary are unit doubles.
// No source parsing, slicing, Function/eval or duplicate collection algorithm.
export function collectorWrapper(
  model: any,
  options: {
    active?: () => void;
    sink?: (path: string, value: unknown) => void;
    observer?: (...args: any[]) => any;
    inspect?: (...args: any[]) => any;
    numeric?: (...args: any[]) => any;
    directory?: string;
  } = {},
) {
  const saved = new Map<string, any>();
  const save = (p: string, v: unknown) => {
    options.sink?.(p, v);
    if (!portablePath(p)) throw Error('BAD_OWNED_PATH');
    const serialized = JSON.stringify(v, null, 2) + '\n';
    if (options.directory) {
      const file = join(options.directory, p);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, serialized, { flag: 'wx' });
    } else if (saved.has(p)) {
      throw Object.assign(Error('existing owned artifact'), { code: 'EEXIST' });
    }
    saved.set(p, JSON.parse(serialized));
  };
  const state = createAnalysisAttemptCollector(model, {
    active: options.active ?? (() => {}),
    save,
    prefix: 'cases/owned',
    inspect: options.inspect ?? validation.diagnoseAnalysisCandidateRules,
    numeric: options.numeric ?? validation.diagnoseAnalysisCandidateNumbers,
    observer: options.observer,
    normalize: classification.normalizeAnalysisLabel,
    rules: classification.analysisClassificationRules,
  });
  return Object.assign(state, { saved });
}

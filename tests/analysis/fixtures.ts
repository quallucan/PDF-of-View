import { createHash } from 'node:crypto';
import type {
  ModelConfig,
  ModelReceipt,
} from '@pdf-of-view/contracts/ipc-types';
import type {
  AnalysisCandidate,
  AnalysisModel,
  AnalysisSource,
  AnalysisScope,
} from '../../services/host/src/analysis/types.js';
import { SECTION_KINDS } from '../../services/host/src/analysis/types.js';
export const sha = (s: string) => createHash('sha256').update(s).digest('hex');
export const modelConfig: ModelConfig = {
  provider: 'b09-owned-fixture',
  model: 'fixture-model',
  api: 'openai-completions',
  baseUrl: 'http://127.0.0.1:12345/v1',
  allowInsecureLocal: true,
  pricing: { input: 1, output: 1, cacheRead: 1, cacheWrite: 1 },
};
export const texts = [
  'Metadata. Synthetic Letter; published 2025; author A. First signed Institute.',
  'Background. Synthetic measurements compare controlled responses.',
  'Methods. Experimental dose 5.2 mg at 20 C.',
  'Results. Mean response 10.5 mV after 2 h.',
  'Limitations. Only synthetic observations were examined.',
  'Data availability. Data are available in the synthetic repository.',
  'D1. We report 10.5 mV after 2 h.',
];
export function source(): AnalysisSource {
  const pdfSha256 = sha('owned synthetic paper'),
    parse = 'parse-owned';
  return {
    paperId: 'paper-owned',
    documentVersionId: 'doc-owned',
    pdfSha256,
    artifact: {
      id: parse,
      documentVersionId: 'doc-owned',
      pdfSha256,
      parserVersion: 'pdfjs-6.5.438/pov-text-1',
      configSha256: sha('config'),
      objectSha256: sha('object'),
      status: 'completed',
    },
    blocks: texts.map((text, i) => ({
      schemaVersion: 1,
      id: 'block-' + SECTION_KINDS[i],
      parseArtifactId: parse,
      documentVersionId: 'doc-owned',
      pdfSha256,
      parserVersion: 'pdfjs-6.5.438/pov-text-1',
      configVersion: 'digital-text-v1',
      configSha256: sha('config'),
      pageIndex: i,
      blockIndex: 0,
      sourceItemIndex: 0,
      text,
      coordinateQuality: 'page_only',
      rect: null,
      coordinateReason: 'MISSING_GEOMETRY',
    })),
    metadata: {
      title: { value: 'Synthetic Letter' },
      authors: { values: [{ id: 'a0', name: 'A' }] },
      publicationDate: { value: '2025', precision: 'year' },
      firstAffiliation: { value: { id: 'u0', name: 'First signed Institute' } },
      manualRevision: true,
    },
    labels: [],
    overrides: {},
  };
}
export function candidate(
  s = source(),
  scope: AnalysisScope = 'overview',
): AnalysisCandidate {
  return {
    schemaVersion: 1,
    documentVersionId: s.documentVersionId,
    parseArtifactId: s.artifact.id,
    pdfSha256: s.pdfSha256,
    sections: SECTION_KINDS.filter(
      (k) => scope === 'overview' || k === scope,
    ).map((kind) => ({
      kind,
      claims: [
        {
          state: 'reported',
          nature: 'reported_fact',
          text: (s.blocks.find((b) => b.id === 'block-' + kind) ??
            s.blocks[SECTION_KINDS.indexOf(kind)])!.text,
          evidence: [
            {
              blockId: (s.blocks.find((b) => b.id === 'block-' + kind) ??
                s.blocks[SECTION_KINDS.indexOf(kind)])!.id,
              quote: (s.blocks.find((b) => b.id === 'block-' + kind) ??
                s.blocks[SECTION_KINDS.indexOf(kind)])!.text,
            },
          ],
          missingEvidenceReason: null,
          numbers:
            kind === 'D1'
              ? [
                  {
                    rawText: '10.5',
                    normalizedValue: 10.5,
                    unit: 'mV',
                    condition: 'after 2 h',
                    evidenceBlockId: (s.blocks.find(
                      (b) => b.id === 'block-D1',
                    ) ?? s.blocks[6])!.id,
                  },
                ]
              : [],
        },
      ],
    })),
    classification: [],
    confidence: 0.99,
  };
}
export function receipt(patch: Partial<ModelReceipt> = {}): ModelReceipt {
  return {
    status: 'completed',
    provider: modelConfig.provider,
    model: modelConfig.model,
    api: modelConfig.api,
    sdkVersion: '1.4.0',
    responseModel: 'fixture-model',
    responseId: 'owned-response',
    configSha256: sha('cfg'),
    resourceSha256: sha('res'),
    settled: true,
    finishReason: 'stop',
    textSha256: sha('submitted'),
    textCharacters: 9,
    modelRequests: 2,
    toolCalls: 1,
    usage: {
      input: 90,
      output: 10,
      cacheRead: 0,
      cacheWrite: 0,
      totalTokens: 100,
    },
    estimatedCostUsd: 0.0001,
    priceSource: 'user-provided',
    sessionStored: false,
    activeTools: ['submit_analysis'],
    contextFileCount: 0,
    extensionCount: 0,
    workerExited: true,
    ...patch,
  };
}
export function modelStub(outputs: unknown[], s = source()) {
  const calls: any[] = [];
  const model: AnalysisModel = {
    async analyzeCandidate(input, options) {
      calls.push({ input, options });
      return { candidate: outputs.shift() ?? candidate(s), receipt: receipt() };
    },
  };
  return { model, calls };
}

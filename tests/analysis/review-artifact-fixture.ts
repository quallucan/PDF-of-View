// Full offline admission artifacts only. No model, SDK, credential or SQLite
// execution: provenance and readback strings are synthetic controls, not proof.
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  rmSync,
} from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import {
  analysisDatasetIdentity,
  compareAnalysisAnnotation,
} from '../../tools/b09-analysis-check.mjs';
import { validateModelConfig } from '@pdf-of-view/contracts/model-security';
import { AnalysisOrchestrator } from '../../services/host/src/analysis/orchestrator.js';
import { analysisCanonical } from '../../services/host/src/analysis/context-builder.js';
import { source, candidate, receipt } from './fixtures.js';
export const reviewRoot = fileURLToPath(new URL('../../', import.meta.url));
export const digest = (v: string | Uint8Array) =>
  createHash('sha256').update(v).digest('hex');
export async function fullOfflineEvidence(modernCase = -1) {
  const dir = mkdtempSync(join(tmpdir(), 'pov-B09-R1-offline ')),
    dataset = analysisDatasetIdentity(reviewRoot),
    config: any = {
      provider: 'r1-synthetic-only',
      model: 'r1-model',
      api: 'openai-completions',
      baseUrl: 'https://unit-a.example.invalid/v1',
      pricing: { input: 1, output: 1, cacheRead: 1, cacheWrite: 1 },
    },
    normalized = validateModelConfig(config);
  const authorization: any = {
    schemaVersion: 1,
    round: 'B09',
    approved: true,
    notBefore: '2026-11-06T00:00:00.000Z',
    expiresAt: '2026-11-06T00:30:00.000Z',
    sourceFingerprint: 'a'.repeat(64),
    datasetSha256: dataset.sha256,
    config,
    credentialMode: 'system',
    confirmations: {
      allowExternalSyntheticContent: true,
      allowProviderCalls: true,
      allowSystemAvailabilityProbe: true,
      allowSystemCredentialRead: true,
      preserveExistingKey: true,
    },
    limits: {
      maxRequests: 8,
      maxOutputTokens: 2048,
      maxTotalTokens: 65536,
      maxCostUsd: 0.1,
      timeoutMs: 60000,
    },
    stopOnFirstError: true,
  };
  const cases: any[] = [];
  for (const item of dataset.annotation.cases) {
    const s = source();
    s.paperId = 'paper-' + item.id;
    s.documentVersionId = 'doc-' + item.id;
    s.pdfSha256 = dataset.manifest.files[item.id + '.pdf'].sha256;
    s.artifact = {
      ...s.artifact,
      id: 'parse-' + item.id,
      documentVersionId: s.documentVersionId,
      pdfSha256: s.pdfSha256,
    };
    s.blocks = s.blocks.map((b: any, i: number) => ({
      ...b,
      parseArtifactId: s.artifact.id,
      documentVersionId: s.documentVersionId,
      pdfSha256: s.pdfSha256,
      text: item.paragraphs[i][1],
    }));
    const c = candidate(s);
    const d0 = c.sections.find((x) => x.kind === 'D0')!;
    d0.claims[0]!.state = item.expected.dataStatementState;
    const n = c.sections.find((x) => x.kind === 'D1')!.claims[0]!.numbers[0]!;
    Object.assign(n, {
      rawText: item.expected.number.rawText,
      unit: item.expected.number.unit,
      condition: item.expected.number.condition,
      normalizedValue: Number(item.expected.number.rawText),
    });
    c.classification = [
      'venueType',
      'articleForm',
      'researchTypes',
      'disciplines',
      'topics',
    ].flatMap((d) =>
      item.expected[d].map((v: string) => ({
        dimension: d as any,
        rawValue: v,
        normalizedValue: v,
        evidenceBlockIds: [s.blocks[0]!.id],
        missingEvidenceReason: null,
      })),
    );
    const r = receipt({
      provider: config.provider,
      model: config.model,
      api: config.api,
      configSha256: digest(JSON.stringify(normalized)),
      activeTools: [
        'get_paper_metadata',
        'list_sections',
        'read_evidence_blocks',
        'search_paper_text',
        'submit_analysis',
      ],
      workerPid: 12345,
    });
    const model: any = {
      async analyzeCandidate() {
        return { candidate: c, receipt: r };
      },
    };
    const contractVersion = cases.length === modernCase ? 2 : 1;
    if (contractVersion === 2) {
      const modern: any = c;
      modern.schemaVersion = 2;
      for (const label of modern.classification) delete label.normalizedValue;
      delete modern.sections.find((x: any) => x.kind === 'D1').claims[0]
        .numbers[0].normalizedValue;
    }
    const outcome = await new AnalysisOrchestrator(model).run(
      {
        source: s,
        config,
        credentialMode: 'memory',
        budget: { maxAttempts: 1 },
        contractVersion,
      },
      {
        evidenceIdentity: {
          sourceFingerprint: 'a'.repeat(64),
          datasetSha256: dataset.sha256,
        },
      },
    );
    if (outcome.status !== 'completed')
      throw Error(
        'OFFLINE_FIXTURE_RESULT_' +
          JSON.stringify(outcome.result?.failureCodes),
      );
    const comparison = compareAnalysisAnnotation(outcome.result, item.expected);
    if (!comparison.passed)
      throw Error('OFFLINE_FIXTURE_COMPARISON_' + comparison.codes.join(','));
    cases.push({
      id: item.id,
      result: outcome.result,
      receipts: [r],
      comparison,
      events: [
        [
          { type: 'model-start', sequence: 1 },
          {
            type: 'tool-end',
            sequence: 2,
            tool: 'submit_analysis',
            isError: false,
          },
          { type: 'model-settled', sequence: 3 },
        ],
      ],
    });
  }
  const report: any = {
    schemaVersion: 1,
    kind: 'pov-b09-analysis-evaluation-v1',
    generator: 'tools/b09-analysis-check.mjs',
    mock: false,
    status: 'passed',
    sourceFingerprint: 'a'.repeat(64),
    buildReceiptSha256: digest(
      readFileSync(join(reviewRoot, 'services/host/dist/build-manifest.json')),
    ),
    sdkVersion: '1.4.0',
    runtime: {
      nodeVersion: 'v24.22.2',
      sha256:
        '1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9',
    },
    authorizationRef: 'authorization.json',
    authorizationSha256: '',
    dataset: {
      id: dataset.annotation.id,
      sha256: dataset.sha256,
      caseCount: 2,
      license: 'MIT',
      scientificHumanReview: false,
    },
    startedAt: '2026-11-06T00:00:00.000Z',
    operationsEndedAt: '2026-11-06T00:00:19.000Z',
    endedAt: '2026-11-06T00:00:21.000Z',
    cases: cases.map((x, i) => ({
      id: x.id,
      api: config.api,
      startedAt:
        '2026-11-06T00:00:' + String(i * 10).padStart(2, '0') + '.000Z',
      operationsEndedAt:
        '2026-11-06T00:00:' + String(i * 10 + 9).padStart(2, '0') + '.000Z',
      analysisRunId: x.result.analysisRunId,
      documentVersionId: x.result.documentVersionId,
      pdfSha256: x.result.pdfSha256,
      parseArtifactId: x.result.parseArtifactId,
      status: x.result.status,
      resultRef: 'cases/' + x.id + '/result.json',
      comparisonRef: 'cases/' + x.id + '/comparison.json',
      receiptsRef: 'cases/' + x.id + '/receipts.json',
      eventsRef: 'cases/' + x.id + '/events.json',
      readbackRef: 'cases/' + x.id + '/readback.json',
      usage: { requests: 2, tokens: 100, costUsd: 0.0001 },
      comparisonPassed: true,
      independentReadback: true,
      credentialMode: 'system',
      keyPreserved: true,
    })),
    totals: { requests: 4, tokens: 200, costUsd: 0.0002 },
    totalsKnown: true,
    permissionsClosedAfterOperation: true,
    files: {},
  };
  function write() {
    report.files = {};
    const save = (name: string, v: any) => {
      const file = join(dir, name),
        bytes = Buffer.from(
          typeof v === 'string' ? v : JSON.stringify(v, null, 2) + '\n',
        );
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, bytes);
      report.files[name] = digest(bytes);
    };
    save('authorization.json', authorization);
    report.authorizationSha256 = report.files['authorization.json'];
    save(
      'dataset/annotations.json',
      readFileSync(
        join(reviewRoot, 'tests/fixtures/analysis/annotations.json'),
        'utf8',
      ),
    );
    save(
      'dataset/source-manifest.json',
      readFileSync(
        join(reviewRoot, 'tests/fixtures/analysis/source-manifest.json'),
        'utf8',
      ),
    );
    for (const c of cases) {
      const base = 'cases/' + c.id;
      save(base + '/result.json', c.result);
      save(base + '/comparison.json', c.comparison);
      save(base + '/receipts.json', c.receipts);
      save(base + '/events.json', c.events);
      save(base + '/readback.json', {
        analysisRunId: c.result.analysisRunId,
        resultSha256: digest(JSON.stringify(c.result)),
        integrity: 'ok',
        foreignKeyViolations: 0,
        allAI: true,
        revisionCount: 7,
      });
    }
    writeFileSync(
      join(dir, 'report.json'),
      JSON.stringify(report, null, 2) + '\n',
    );
  }
  write();
  return {
    dir,
    path: join(dir, 'report.json'),
    authorization,
    report,
    cases,
    write,
    normalized,
    receiptHash: (cfg: any) => digest(JSON.stringify(validateModelConfig(cfg))),
    resultHash: (cfg: any) =>
      digest(analysisCanonical(validateModelConfig(cfg))),
    dispose: () => rmSync(dir, { recursive: true, force: true }),
  };
}

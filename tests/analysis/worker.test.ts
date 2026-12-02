import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { ModelService } from '../../services/host/src/models/model-service.js';
import {
  AnalysisService,
  snapshotAnalysisSource,
} from '../../services/host/src/analysis/service.js';
import { buildAnalysisContext } from '../../services/host/src/analysis/context-builder.js';
import {
  createAnalysisSubmissionTool,
  createDomainTools,
  validateDomainCall,
} from '../../services/agent-worker/src/tools.js';
import { providerFixture } from '../agent/fixtures.js';
import { candidate, modelConfig } from './fixtures.js';
import { analysisLibrary } from './storage-fixture.js';
let f: Awaited<ReturnType<typeof analysisLibrary>>, models: ModelService;
beforeEach(async () => {
  f = await analysisLibrary();
  models = new ModelService(f.db);
});
afterEach(async () => {
  await models.close();
  f?.close();
});
const secret = 'owned-b09-memory-fixture';
describe('B09 real locked SDK and owned loopback protocols (not live provider quality)', () => {
  for (const api of ['openai-completions', 'anthropic-messages'] as const)
    it(
      api +
        ' submits candidate via explicit fifth domain tool, waits settled/exit and host validation before durable result',
      async () => {
        const s = snapshotAnalysisSource(f.db, f.documentVersionId),
          v = candidate(s),
          fixture = await providerFixture(api, secret, {
            mode: 'tool',
            toolName: 'submit_analysis',
            toolArgs: { candidate: v },
          });
        try {
          const config = { ...modelConfig, api, baseUrl: fixture.baseUrl };
          await models.setCredential(config.provider, secret, 'memory');
          const r = await new AnalysisService(f.db, models as any).run({
            documentVersionId: f.documentVersionId,
            config,
            credentialMode: 'memory',
            budget: { maxOutputTokens: 2048, maxAttempts: 1 },
          });
          expect(r.status).toBe('completed');
          expect(fixture.requests).toHaveLength(2);
          expect(fixture.requests[0]!.tools).toEqual([
            'get_paper_metadata',
            'list_sections',
            'read_evidence_blocks',
            'search_paper_text',
            'submit_analysis',
          ]);
          expect(
            fixture.requests.every((x) => x.authMatched && x.bodySecretFree),
          ).toBe(true);
          expect(r.result.usage.requests).toBe(2);
          expect(r.result.validation.semantic).toBe('not_manually_verified');
          expect(JSON.stringify(r.result)).not.toContain(secret);
        } finally {
          await fixture.close();
        }
      },
    );
  it('connection-only worker never exposes submission or lets an arbitrary tool name become a writer', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId),
      fixture = await providerFixture('openai-completions', secret, {
        mode: 'tool',
        toolName: 'submit_analysis',
        toolArgs: { candidate: candidate(s) },
      });
    try {
      await models.setCredential(modelConfig.provider, secret, 'memory');
      await expect(
        models.connectionTest({
          config: { ...modelConfig, baseUrl: fixture.baseUrl },
          credentialMode: 'memory',
          scope: { paperId: s.paperId, documentVersionId: s.documentVersionId },
          limits: { maxRequests: 2 },
        }),
      ).rejects.toMatchObject({ code: 'MODEL_TOOL_FAILED' });
      expect(fixture.requests[0]!.tools).not.toContain('submit_analysis');
    } finally {
      await fixture.close();
    }
  });
  it('new submission tool acknowledges a candidate without granting persistence and rejects duplicate calls', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId),
      ctx = buildAnalysisContext(s, modelConfig),
      scope = {
        paperId: s.paperId,
        documentVersionId: s.documentVersionId,
        parseArtifactId: s.artifact.id,
        pdfSha256: s.pdfSha256,
      },
      calls: any[] = [];
    const gateway = async (call: any) => {
        calls.push(call);
        return {
          received: true,
          hostValidationPending: true,
          persisted: false,
        };
      },
      t = createAnalysisSubmissionTool(scope, gateway, ctx.candidateSchema);
    const r = await t.execute(
      'owned-call',
      { candidate: candidate(s) },
      undefined,
      undefined,
      {} as Parameters<typeof t.execute>[4],
    );
    expect(r.content[0]).toMatchObject({ type: 'text' });
    expect(JSON.stringify(r)).toContain('hostValidationPending');
    expect(calls).toHaveLength(1);
    await expect(
      t.execute(
        'second',
        { candidate: candidate(s) },
        undefined,
        undefined,
        {} as Parameters<typeof t.execute>[4],
      ),
    ).rejects.toBeTruthy();
    expect(calls).toHaveLength(1);
    expect(createDomainTools(scope, gateway).map((t) => t.name)).not.toContain(
      'submit_analysis',
    );
    expect(() => validateDomainCall(scope, 'submit_analysis', {})).toThrow();
  });
  it('submission cancellation and host argument shape checks happen before the gateway', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId),
      ctx = buildAnalysisContext(s, modelConfig),
      scope = {
        paperId: s.paperId,
        documentVersionId: s.documentVersionId,
        parseArtifactId: s.artifact.id,
        pdfSha256: s.pdfSha256,
      },
      calls: any[] = [];
    const t = createAnalysisSubmissionTool(
        scope,
        async (c) => {
          calls.push(c);
          return {};
        },
        ctx.candidateSchema,
      ),
      c = new AbortController();
    c.abort();
    await expect(
      t.execute(
        'cancelled',
        { candidate: candidate(s) },
        c.signal,
        undefined,
        {} as Parameters<typeof t.execute>[4],
      ),
    ).rejects.toBeTruthy();
    await expect(
      t.execute(
        'wrong',
        { candidate: candidate(s), execute: 'sql' },
        undefined,
        undefined,
        {} as Parameters<typeof t.execute>[4],
      ),
    ).rejects.toBeTruthy();
    expect(calls).toHaveLength(0);
  });
});

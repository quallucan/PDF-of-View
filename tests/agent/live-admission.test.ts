import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { validateLiveAuthorization } from '../../tools/b08-provider-check.mjs';
import { validateProviderReport } from '../../tools/verify-b08.mjs';
import { validateModelConfig } from '@pdf-of-view/contracts/model-security';
import { project } from '../ipc/fixtures.js';
const sha = (v: unknown) =>
  createHash('sha256').update(JSON.stringify(v)).digest('hex');
const context = {
  sourceFingerprint: 'a'.repeat(64),
  buildReceiptSha256: 'b'.repeat(64),
  nodeSha256: 'c'.repeat(64),
  expectedPdfSha256: 'd'.repeat(64),
  now: '2026-11-05T17:00:00.000Z',
};
function authorization(): any {
  return {
    schemaVersion: 1,
    kind: 'pov-b08-live-authorization-v1',
    round: 'B08',
    approved: true,
    approvedAt: '2026-11-05T16:59:00.000Z',
    expiresAt: '2026-11-05T17:01:00.000Z',
    sourceFingerprint: context.sourceFingerprint,
    allowCredentialRead: true,
    allowSendSyntheticPdfText: true,
    fixtureId: 'single-column',
    budget: {
      maxRequests: 6,
      maxOutputTokens: 256,
      maxTotalTokens: 32768,
      maxCostUsd: 0.05,
      timeoutMs: 60000,
    },
    cases: ['openai-completions', 'anthropic-messages'].map((api, i) => ({
      api,
      credentialMode: 'system',
      config: {
        provider: 'fixture-provider-' + i,
        model: 'fixture-model-v1',
        api,
        baseUrl: 'https://fixture.invalid/v1',
        pricing: { input: 1, output: 1, cacheRead: 1, cacheWrite: 1 },
      },
    })),
  };
}
function report(): any {
  const auth = authorization();
  return {
    schemaVersion: 1,
    kind: 'pov-b08-provider-evidence-v1',
    generator: 'tools/b08-provider-check.mjs',
    mock: false,
    status: 'passed',
    sourceFingerprint: context.sourceFingerprint,
    buildReceiptSha256: context.buildReceiptSha256,
    sdkVersion: '1.4.0',
    runtime: { nodeVersion: 'v24.22.2', sha256: context.nodeSha256 },
    startedAt: context.now,
    endedAt: '2026-11-05T17:00:05.000Z',
    authorizationRef: 'authorization.json',
    authorizationSha256: sha(auth),
    dataset: {
      fixtureId: 'single-column',
      pdfSha256: context.expectedPdfSha256,
    },
    cases: auth.cases.map((c: any, index: number) => ({
      api: c.api,
      provider: c.config.provider,
      model: c.config.model,
      status: 'passed',
      startedAt: new Date(Date.parse(context.now) + index * 2000).toISOString(),
      endedAt: new Date(
        Date.parse(context.now) + (index + 1) * 2000,
      ).toISOString(),
      receipt: {
        status: 'completed',
        provider: c.config.provider,
        model: c.config.model,
        api: c.api,
        sdkVersion: '1.4.0',
        responseModel: 'fixture-model-v1',
        responseId: 'fixture-response',
        configSha256: sha(validateModelConfig(c.config)),
        resourceSha256: 'e'.repeat(64),
        settled: true,
        finishReason: 'stop',
        textSha256: 'f'.repeat(64),
        textCharacters: 9,
        modelRequests: 2,
        toolCalls: 1,
        usage: {
          input: 22,
          output: 14,
          cacheRead: 0,
          cacheWrite: 0,
          totalTokens: 36,
        },
        estimatedCostUsd: 0.000036,
        priceSource: 'user-provided',
        sessionStored: false,
        activeTools: [
          'get_paper_metadata',
          'list_sections',
          'read_evidence_blocks',
          'search_paper_text',
        ],
        contextFileCount: 0,
        extensionCount: 0,
        workerExited: true,
      },
      secretSafety: { session: true, arguments: true, normalizedOutputs: true },
      artifactRef: 'cases/' + c.api + '.json',
    })),
    files: {
      'authorization.json': sha(auth),
      'cases/openai-completions.json': '1'.repeat(64),
      'cases/anthropic-messages.json': '2'.repeat(64),
      'cases/openai-completions-events.json': '3'.repeat(64),
      'cases/anthropic-messages-events.json': '4'.repeat(64),
    },
  };
}
function code(f: () => unknown) {
  try {
    f();
    return 'NO_REJECTION';
  } catch (e) {
    return (e as { code?: string }).code;
  }
}
describe('B08 live authorization guard; all fixtures synthetic format controls, not live evidence', () => {
  it('validates an exact scoped two-family authorization without accessing credentials/network', () => {
    const a = authorization();
    expect(validateLiveAuthorization(a, context).cases).toHaveLength(2);
  });
  it('refuses absent authorization before any side effect', () => {
    expect(code(() => validateLiveAuthorization(undefined, context))).toBe(
      'LIVE_AUTHORIZATION_REQUIRED',
    );
  });
  it.each([
    (a: any) => (a.approved = false),
    (a: any) => (a.allowCredentialRead = false),
    (a: any) => (a.allowSendSyntheticPdfText = false),
    (a: any) => (a.round = 'B09'),
    (a: any) => (a.fixtureId = 'formal-library'),
    (a: any) => a.cases.pop(),
    (a: any) => (a.cases[1].api = 'openai-completions'),
    (a: any) => (a.cases[0].config.apiKey = 'not-a-key'),
    (a: any) => (a.cases[0].credentialMode = 'auto'),
    (a: any) => (a.budget.maxRequests = 9),
    (a: any) => (a.budget.maxOutputTokens = 513),
    (a: any) => (a.budget.maxTotalTokens = 65537),
    (a: any) => (a.budget.maxCostUsd = 1),
    (a: any) => (a.budget.timeoutMs = 60001),
    (a: any) => delete a.cases[0].config.pricing,
  ])('rejects missing/overbroad permission or budget (%#)', (mutate) => {
    const a = authorization();
    mutate(a);
    expect(code(() => validateLiveAuthorization(a, context))).toBe(
      'LIVE_AUTHORIZATION_INVALID',
    );
  });
  it('refuses expired time scope', () => {
    const a = authorization();
    a.expiresAt = '2026-11-05T16:59:59.000Z';
    expect(code(() => validateLiveAuthorization(a, context))).toBe(
      'LIVE_AUTHORIZATION_EXPIRED',
    );
  });
  it('refuses source drift, rather than reusing an old approved request budget', () => {
    const a = authorization();
    a.sourceFingerprint = '0'.repeat(64);
    expect(code(() => validateLiveAuthorization(a, context))).toBe(
      'LIVE_SOURCE_MISMATCH',
    );
  });
});
describe('B08 read-only current real-evidence admission; no report executes a model request', () => {
  it('accepts a structurally complete positive fixture only as a format control', () => {
    const a = authorization(),
      r = report();
    expect(
      validateProviderReport(r, { ...context, authorization: a }).status,
    ).toBe('passed');
  });
  it.each([
    (r: any) => (r.mock = true),
    (r: any) => (r.status = 'partial'),
    (r: any) => (r.generator = 'fixture-mock'),
    (r: any) => (r.files['../credential'] = '1'.repeat(64)),
    (r: any) => (r.authorizationRef = 'C:/secret'),
  ])('rejects mock/partial/unsafe-provenance report (%#)', (mutate) => {
    const r = report();
    mutate(r);
    expect(
      code(() =>
        validateProviderReport(r, {
          ...context,
          authorization: authorization(),
        }),
      ),
    ).toBe('LIVE_REPORT_INVALID');
  });
  it.each([
    ['sourceFingerprint', 'LIVE_SOURCE_MISMATCH'],
    ['buildReceiptSha256', 'LIVE_BUILD_MISMATCH'],
    ['sdkVersion', 'LIVE_SDK_MISMATCH'],
  ] as const)('rejects changed %s', (field, expected) => {
    const r = report();
    r[field] = '0'.repeat(64);
    expect(
      code(() =>
        validateProviderReport(r, {
          ...context,
          authorization: authorization(),
        }),
      ),
    ).toBe(expected);
  });
  it('rejects unverified runtime identity', () => {
    const r = report();
    r.runtime.sha256 = '0'.repeat(64);
    expect(
      code(() =>
        validateProviderReport(r, {
          ...context,
          authorization: authorization(),
        }),
      ),
    ).toBe('LIVE_RUNTIME_MISMATCH');
  });
  it.each([
    (r: any) => r.cases.pop(),
    (r: any) => (r.cases[1].api = 'openai-completions'),
    (r: any) => (r.cases[0].receipt.toolCalls = 0),
    (r: any) => (r.cases[0].receipt.settled = false),
    (r: any) => (r.cases[0].receipt.workerExited = false),
    (r: any) => (r.cases[0].receipt.sessionStored = true),
    (r: any) => (r.cases[0].secretSafety.session = false),
    (r: any) => (r.dataset.pdfSha256 = '0'.repeat(64)),
  ])(
    'rejects incomplete two-family text/tool/secret/owned-data evidence (%#)',
    (mutate) => {
      const r = report();
      mutate(r);
      expect(
        code(() =>
          validateProviderReport(r, {
            ...context,
            authorization: authorization(),
          }),
        ),
      ).toBe('LIVE_PROTOCOL_EVIDENCE_REQUIRED');
    },
  );
  it('rejects any request/token/cost/time budget overrun', () => {
    const r = report();
    r.cases[0].receipt.modelRequests = 9;
    expect(
      code(() =>
        validateProviderReport(r, {
          ...context,
          authorization: authorization(),
        }),
      ),
    ).toBe('LIVE_BUDGET_EXCEEDED');
  });
  it('registers the exact B08 offline tests and fail-closed read-only provider postCheck', () => {
    const m = JSON.parse(
      readFileSync(join(project, 'tools/harness/rounds.json'), 'utf8'),
    );
    expect(m.rounds.B08.implemented).toBe(true);
    expect(m.rounds.B08.prerequisites).toEqual(['B07']);
    expect(m.rounds.B08.testFiles).toEqual([
      'tests/agent/tool-policy.test.ts',
      'tests/agent/auth-redaction.test.ts',
      'tests/agent/provider-contract.test.ts',
      'tests/agent/live-admission.test.ts',
      'tests/ipc/methods.test.ts',
    ]);
    expect(m.rounds.B08.postChecks).toEqual([
      {
        name: 'live-provider-evidence',
        script: 'tools/verify-b08.mjs',
        args: [],
      },
    ]);
    expect(m.rounds.B08.liveTestFiles).toEqual([
      'tests/live/providers.test.ts',
    ]);
    expect(m.rounds.B09.implemented).toBe(true);
    expect(m.rounds.B09.prerequisites).toEqual(['B08']);
    expect(m.rounds.B10.implemented).toBe(false);
  });
  it('separates explicit live configuration from default offline/full source without skipping live acceptance', () => {
    const config = readFileSync(join(project, 'vitest.config.ts'), 'utf8');
    expect(config).toContain('tests/live/**');
  });
});

describe('B08-R1-01 success evidence must bind all operation times to the absolute window', () => {
  function admit(r: any, a: any) {
    r.authorizationSha256 = sha(a);
    r.files['authorization.json'] = sha(a);
    return code(() =>
      validateProviderReport(r, { ...context, authorization: a }),
    );
  }
  it.each(['2026-11-05T17:00:04.000Z', '2026-11-05T17:00:05.000Z'])(
    'rejects operations stopping after/at expiresAt despite a valid start (%s)',
    (expiresAt) => {
      const a = authorization(),
        r = report();
      a.expiresAt = expiresAt;
      expect(admit(r, a)).toBe('LIVE_AUTHORIZATION_EXPIRED');
    },
  );
  it('retains a complete operation strictly inside the authorization window', () => {
    const a = authorization(),
      r = report();
    a.expiresAt = '2026-11-05T17:00:05.001Z';
    expect(admit(r, a)).toBe('NO_REJECTION');
  });
  it('separates actual operation stop from later local fingerprint/hash sealing time', () => {
    const a = authorization(),
      r = report();
    a.expiresAt = '2026-11-05T17:00:06.000Z';
    r.operationsEndedAt = r.endedAt;
    r.endedAt = '2026-11-05T17:02:00.000Z';
    expect(admit(r, a)).toBe('NO_REJECTION');
  });
  it.each(['2026-11-05T16:59:59.000Z', '2026-11-05T17:00:06.000Z', 'invalid'])(
    'rejects a malformed/out-of-order operation stop (%s)',
    (stop) => {
      const r = report();
      r.operationsEndedAt = stop;
      expect(admit(r, authorization())).toBe('LIVE_REPORT_INVALID');
    },
  );
  it('checks the operation stop against expiresAt even when local sealing finishes later', () => {
    const a = authorization(),
      r = report();
    a.expiresAt = r.endedAt;
    r.operationsEndedAt = r.endedAt;
    r.endedAt = '2026-11-05T17:00:10.000Z';
    expect(admit(r, a)).toBe('LIVE_AUTHORIZATION_EXPIRED');
  });
  it('does not erase the global relative budget when separating local sealing', () => {
    const a = authorization(),
      r = report();
    a.expiresAt = '2026-11-05T17:03:00.000Z';
    r.operationsEndedAt = '2026-11-05T17:01:01.000Z';
    r.endedAt = '2026-11-05T17:01:02.000Z';
    expect(admit(r, a)).toBe('LIVE_BUDGET_EXCEEDED');
  });
  it.each(['startedAt', 'endedAt'])(
    'requires exact per-case %s in the hash-bound case artifact',
    (field) => {
      const r = report();
      delete r.cases[1][field];
      expect(admit(r, authorization())).toBe('LIVE_REPORT_INVALID');
    },
  );
  it('rejects a case which claims to end after the actual operation stop', () => {
    const r = report();
    r.cases[1].endedAt = '2026-11-05T17:00:05.001Z';
    expect(admit(r, authorization())).toBe('LIVE_REPORT_INVALID');
  });
  it('rejects an overlapping/reversed second-case lifecycle instead of inventing timing', () => {
    const r = report();
    r.cases[1].startedAt = context.now;
    expect(admit(r, authorization())).toBe('LIVE_REPORT_INVALID');
  });
});

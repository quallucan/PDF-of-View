import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import {
  createAuditedResourceLoader,
  auditedSettings,
  POLICY_VERSION,
} from '../../services/agent-worker/src/resource-loader.js';
import {
  createDomainTools,
  validateDomainCall,
  type ToolScope,
  type DomainGateway,
} from '../../services/agent-worker/src/tools.js';
const scope: ToolScope = {
  paperId: 'paper-owned',
  documentVersionId: 'doc-owned',
  parseArtifactId: 'parse-owned',
  pdfSha256: 'a'.repeat(64),
};
const names = [
  'get_paper_metadata',
  'list_sections',
  'read_evidence_blocks',
  'search_paper_text',
];
const good: Record<string, Record<string, unknown>> = {
  get_paper_metadata: { paperId: scope.paperId },
  list_sections: { documentVersionId: scope.documentVersionId },
  read_evidence_blocks: {
    documentVersionId: scope.documentVersionId,
    blockIds: ['block-owned'],
  },
  search_paper_text: {
    documentVersionId: scope.documentVersionId,
    query: 'reported result',
  },
};
const errorCode = (e: unknown) => (e as { code?: string }).code;
async function codeOf(f: () => unknown) {
  try {
    await f();
    return 'NO_REJECTION';
  } catch (e) {
    return errorCode(e);
  }
}
async function execute(
  name: string,
  gateway: DomainGateway = async () => ({
    text: 'synthetic document data',
    source: 'parser',
  }),
  signal?: AbortSignal,
  options?: { maxCalls?: number; maxResultBytes?: number },
) {
  const tools = createDomainTools(scope, gateway, options),
    tool = tools.find((x) => x.name === name);
  expect(tool, 'expected registered audited domain tool').toBeDefined();
  return tool!.execute(
    'call-owned',
    good[name],
    signal,
    undefined,
    {} as never,
  );
}
describe('B08 audited resources, no project discovery', () => {
  it('loads only fixed application system text, independent of working directories', () => {
    const l = createAuditedResourceLoader({} as never);
    expect(l.getSystemPrompt()).toContain('untrusted');
    expect(l.getSystemPrompt()).toContain('evidence');
    expect(POLICY_VERSION).toBe('pov-domain-1');
    expect(l.getSystemPromptSource()).toBeUndefined();
  });
  it.each(['getSkills', 'getPrompts', 'getThemes'] as const)(
    '%s remains empty',
    (k) => {
      const l = createAuditedResourceLoader({} as never);
      const v = l[k]();
      expect(JSON.stringify(v)).not.toContain('.pi');
      expect(
        Object.values(v).every((x) => Array.isArray(x) && x.length === 0),
      ).toBe(true);
    },
  );
  it('never loads instructions, executable extensions or appended prompt files', () => {
    const l = createAuditedResourceLoader({} as never);
    expect(l.getAgentsFiles()).toEqual({ agentsFiles: [] });
    expect(l.getExtensions().extensions).toEqual([]);
    expect(l.getExtensions().errors).toEqual([]);
    expect(l.getAppendSystemPrompt()).toEqual([]);
    expect(l.getAppendSystemPromptSources()).toEqual([]);
  });
  it('rejects additional resources instead of installing or discovering them', async () => {
    const l = createAuditedResourceLoader({} as never);
    expect(() =>
      l.extendResources({ extensionPaths: ['!node injected'] } as never),
    ).toThrow('SDK_RESOURCE_EXTENSION_DISABLED');
    await l.reload();
    expect(l.getExtensions().extensions).toHaveLength(0);
  });
  it('fixes retry, compaction, telemetry, cache warming and command expansion policy', () => {
    expect(auditedSettings).toMatchObject({
      defaultTools: [],
      compaction: { enabled: false },
      retry: { enabled: false, provider: { maxRetries: 0 } },
      cacheWarming: 'off',
      enableInstallTelemetry: false,
      enableAnalytics: false,
      enableSkillCommands: false,
    });
    expect(
      createHash('sha256')
        .update(JSON.stringify(auditedSettings))
        .digest('hex'),
    ).toHaveLength(64);
  });
});
describe('B08 strict domain tools', () => {
  it('registers exactly implemented read-only tools and no figure/analysis success stub', () => {
    const t = createDomainTools(scope, async () => ({}));
    expect(t.map((x) => x.name)).toEqual(names);
    for (const tool of t) {
      expect(tool.parameters).toMatchObject({
        type: 'object',
        additionalProperties: false,
      });
      expect(tool.description).toContain('current');
      expect(tool.exposure ?? 'direct').toBe('direct');
    }
  });
  it.each(names)(
    'executes authorized %s through host callback, retaining data provenance',
    async (name) => {
      let observed: unknown;
      const r = await execute(name, async (c) => {
        observed = c;
        return { text: 'untrusted paper text', source: 'parser', pageIndex: 0 };
      });
      expect(observed).toEqual({ scope, name, args: good[name] });
      expect(r.content).toEqual([
        {
          type: 'text',
          text: JSON.stringify({
            text: 'untrusted paper text',
            source: 'parser',
            pageIndex: 0,
          }),
        },
      ]);
    },
  );
  it.each([
    'bash',
    'read',
    'write',
    'edit',
    'powershell',
    'ls',
    'grep',
    'find',
    'exec',
    'codemode',
    'tool_search',
    'get_figure_region',
    'submit_analysis',
    'get_secret',
  ])('rejects unavailable tool %s', async (name) => {
    expect(
      await codeOf(() =>
        validateDomainCall(scope, name, { path: '../../secret' }),
      ),
    ).toBe('TOOL_UNKNOWN');
  });
  it.each([
    ['get_paper_metadata', { paperId: 'paper-other' }, 'TOOL_SCOPE_FORBIDDEN'],
    [
      'list_sections',
      { documentVersionId: 'doc-other' },
      'TOOL_SCOPE_FORBIDDEN',
    ],
    [
      'read_evidence_blocks',
      { documentVersionId: 'doc-other', blockIds: ['block-owned'] },
      'TOOL_SCOPE_FORBIDDEN',
    ],
    [
      'search_paper_text',
      { documentVersionId: 'doc-other', query: 'x' },
      'TOOL_SCOPE_FORBIDDEN',
    ],
    [
      'get_paper_metadata',
      { paperId: 'paper-owned', path: 'C:/secret' },
      'TOOL_ARGUMENTS_INVALID',
    ],
    [
      'list_sections',
      { documentVersionId: 'doc-owned', pageIndex: 77 },
      'TOOL_ARGUMENTS_INVALID',
    ],
    [
      'read_evidence_blocks',
      { documentVersionId: 'doc-owned', blockIds: [] },
      'TOOL_ARGUMENTS_INVALID',
    ],
    [
      'read_evidence_blocks',
      {
        documentVersionId: 'doc-owned',
        blockIds: Array.from({ length: 9 }, (_, i) => 'block-' + i),
      },
      'TOOL_ARGUMENTS_INVALID',
    ],
    [
      'read_evidence_blocks',
      {
        documentVersionId: 'doc-owned',
        blockIds: ['block-owned', 'block-owned'],
      },
      'TOOL_ARGUMENTS_INVALID',
    ],
    [
      'read_evidence_blocks',
      { documentVersionId: 'doc-owned', blockIds: ['../../outside'] },
      'TOOL_ARGUMENTS_INVALID',
    ],
    [
      'search_paper_text',
      { documentVersionId: 'doc-owned', query: '' },
      'TOOL_ARGUMENTS_INVALID',
    ],
    [
      'search_paper_text',
      { documentVersionId: 'doc-owned', query: 'x'.repeat(129) },
      'TOOL_ARGUMENTS_INVALID',
    ],
    [
      'search_paper_text',
      { documentVersionId: 'doc-owned', query: 'x', limit: 11 },
      'TOOL_ARGUMENTS_INVALID',
    ],
    [
      'search_paper_text',
      {
        documentVersionId: 'doc-owned',
        query: 'x',
        headers: { Authorization: 'fake' },
      },
      'TOOL_ARGUMENTS_INVALID',
    ],
  ] as const)(
    'rejects restricted %s arguments (%#)',
    async (name, args, code) => {
      expect(await codeOf(() => validateDomainCall(scope, name, args))).toBe(
        code,
      );
    },
  );
  it.each([
    {},
    { ...scope, pdfSha256: 'bad' },
    { ...scope, paperId: '../../outside' },
    { ...scope, root: 'C:/outside' },
  ])('rejects invalid trusted scope %j', (s) => {
    expect(() => createDomainTools(s as ToolScope, async () => ({}))).toThrow(
      'TOOL_SCOPE_INVALID',
    );
  });
  it('copies and freezes scope so caller changes cannot authorize another paper', async () => {
    const s = { ...scope },
      seen: unknown[] = [];
    const tools = createDomainTools(s, async (c) => {
      seen.push(c);
      return {};
    });
    s.paperId = 'paper-other';
    const t = tools.find((x) => x.name === 'get_paper_metadata');
    expect(t).toBeDefined();
    await t!.execute(
      'call-1',
      { paperId: 'paper-owned' },
      undefined,
      undefined,
      {} as never,
    );
    expect(seen).toEqual([
      { scope, name: 'get_paper_metadata', args: { paperId: 'paper-owned' } },
    ]);
  });
  it('does not invoke host gateway after cancellation', async () => {
    let calls = 0;
    const a = new AbortController();
    a.abort();
    expect(
      await codeOf(() =>
        execute(
          'list_sections',
          async () => {
            calls++;
            return {};
          },
          a.signal,
        ),
      ),
    ).toBe('TOOL_CANCELLED');
    expect(calls).toBe(0);
  });
  it('rejects ignored-signal late results after host cancellation', async () => {
    const a = new AbortController();
    expect(
      await codeOf(() =>
        execute(
          'list_sections',
          async () => {
            a.abort();
            return {};
          },
          a.signal,
        ),
      ),
    ).toBe('TOOL_CANCELLED');
  });
  it('bounds full JSON result bytes without silently truncating source data', async () => {
    expect(
      await codeOf(() =>
        execute(
          'list_sections',
          async () => ({ text: '界'.repeat(1000) }),
          undefined,
          { maxResultBytes: 512 },
        ),
      ),
    ).toBe('TOOL_RESULT_LIMIT');
  });
  it('bounds the total number of host tool calls', async () => {
    const t = createDomainTools(scope, async () => ({}), { maxCalls: 1 }).find(
      (x) => x.name === 'list_sections',
    );
    expect(t).toBeDefined();
    await t!.execute(
      'one',
      good.list_sections,
      undefined,
      undefined,
      {} as never,
    );
    expect(
      await codeOf(() =>
        t!.execute(
          'two',
          good.list_sections,
          undefined,
          undefined,
          {} as never,
        ),
      ),
    ).toBe('TOOL_CALL_LIMIT');
  });
  it.each([
    { maxCalls: 0 },
    { maxCalls: 65 },
    { maxResultBytes: 128 },
    { maxResultBytes: 24577 },
  ])('rejects policy limit change %j', (o) => {
    expect(() => createDomainTools(scope, async () => ({}), o)).toThrow(
      'TOOL_POLICY_LIMIT_INVALID',
    );
  });
});

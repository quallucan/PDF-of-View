import { describe, expect, it } from 'vitest';
import { validateParserResponse } from '../../services/host/src/parsing/worker-client.js';
import { requestFor } from './fixtures.js';
import type {
  ParseCandidate,
  ParserMetrics,
} from '@pdf-of-view/contracts/parsing-types';
const { request } = requestFor('single-column');
const candidate: ParseCandidate = {
  schemaVersion: 1,
  documentVersionId: request.documentVersionId,
  pdfSha256: request.pdfSha256,
  parserVersion: 'pdfjs-6.5.438/pov-text-1',
  configVersion: 'digital-text-v1',
  configSha256: request.configSha256,
  status: 'completed',
  pageCount: 1,
  pages: [
    {
      pageIndex: 0,
      geometry: {
        viewBox: [0, 0, 400, 300],
        rotation: 0,
        userUnit: 1,
        width: 400,
        height: 300,
        origin: 'top_left',
        unit: 'pt',
      },
      layout: 'single_column',
      sourceItemCount: 1,
      blocks: [
        {
          sourceItemIndex: 0,
          order: 0,
          text: 'alpha',
          coordinateQuality: 'approximate',
          rect: { left: 0.1, top: 0.2, right: 0.3, bottom: 0.4 },
          coordinateReason: 'FONT_METRICS_ESTIMATE',
        },
      ],
      errorCode: null,
    },
  ],
};
const metrics: ParserMetrics = {
  elapsedMs: 10,
  peakHeapUsed: 1024,
  peakRss: 2048,
  nodeVersion: process.versions.node,
  nodePermission: {
    addons: false,
    child: false,
    worker: false,
    fsWrite: false,
  },
};
const good = { protocolVersion: 1, kind: 'result', candidate, metrics };
const raw = (v: unknown) => JSON.stringify(v) + '\n';
describe('B05 untrusted worker protocol guard using synthetic packets, not real runtime telemetry', () => {
  it('accepts a structurally and request-bound candidate packet', () => {
    expect(
      validateParserResponse(raw(good), request, process.versions.node),
    ).toEqual({ candidate, metrics });
  });
  const patches = [
    {
      label: 'document',
      value: {
        ...good,
        candidate: {
          ...candidate,
          documentVersionId: '22222222-2222-4222-8222-222222222222',
        },
      },
    },
    {
      label: 'PDF hash',
      value: {
        ...good,
        candidate: { ...candidate, pdfSha256: 'f'.repeat(64) },
      },
    },
    {
      label: 'config hash',
      value: {
        ...good,
        candidate: { ...candidate, configSha256: 'f'.repeat(64) },
      },
    },
    {
      label: 'actual page count',
      value: { ...good, candidate: { ...candidate, pageCount: 2 } },
    },
    {
      label: 'unknown outer field',
      value: { ...good, url: 'http://127.0.0.1:1' },
    },
    { label: 'protocol version', value: { ...good, protocolVersion: 2 } },
    {
      label: 'native addon permission',
      value: {
        ...good,
        metrics: {
          ...metrics,
          nodePermission: { ...metrics.nodePermission, addons: true },
        },
      },
    },
    {
      label: 'runtime version',
      value: { ...good, metrics: { ...metrics, nodeVersion: '0.0.0' } },
    },
    {
      label: 'unknown permission field',
      value: {
        ...good,
        metrics: {
          ...metrics,
          nodePermission: { ...metrics.nodePermission, network: true },
        },
      },
    },
    {
      label: 'invalid heap observation',
      value: { ...good, metrics: { ...metrics, peakHeapUsed: -1 } },
    },
    {
      label: 'impossible declared duration',
      value: { ...good, metrics: { ...metrics, elapsedMs: 200000 } },
    },
    {
      label: 'model-elevated exact coordinate',
      value: {
        ...good,
        candidate: {
          ...candidate,
          pages: [
            {
              ...candidate.pages[0]!,
              blocks: [
                {
                  ...candidate.pages[0]!.blocks[0]!,
                  coordinateQuality: 'exact',
                  coordinateReason: null,
                },
              ],
            },
          ],
        },
      },
    },
  ];
  it.each(patches)(
    'rejects $label rather than publishing a successful result',
    ({ value }) => {
      expect(() =>
        validateParserResponse(raw(value), request, process.versions.node),
      ).toThrow('PARSER_INVALID_RESPONSE');
    },
  );
  it('enforces original request text quota even when candidate is below schema hard maximum', () => {
    expect(() =>
      validateParserResponse(
        raw(good),
        { ...request, config: { ...request.config, maxTextCharacters: 2 } },
        process.versions.node,
      ),
    ).toThrow('PARSER_INVALID_RESPONSE');
  });
  it('propagates only the recognized structured worker error code', () => {
    expect(() =>
      validateParserResponse(
        raw({ protocolVersion: 1, kind: 'error', code: 'ENCRYPTED_PDF' }),
        request,
        process.versions.node,
      ),
    ).toThrow('ENCRYPTED_PDF');
  });
  it('unknown worker codes and arbitrary text do not become Job/error details', () => {
    expect(() =>
      validateParserResponse(
        raw({ protocolVersion: 1, kind: 'error', code: 'SECRET_TEXT' }),
        request,
        process.versions.node,
      ),
    ).toThrow('PARSER_INVALID_RESPONSE');
  });
  it.each([
    'prefix\n' + raw(good),
    raw(good) + raw(good),
    '{"protocolVersion":1',
  ])('rejects extra/partial protocol bytes %#', (bytes) => {
    expect(() =>
      validateParserResponse(bytes, request, process.versions.node),
    ).toThrow('PARSER_INVALID_RESPONSE');
  });
});

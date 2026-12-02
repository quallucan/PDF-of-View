import { describe, it, expect } from 'vitest';
import {
  validateEnvelope,
  commandError,
} from '../../services/host/src/ipc/methods.js';
import { modelConfig } from './fixtures.js';
const id = '11111111-1111-4111-8111-111111111111',
  command: any = {
    protocolVersion: '1',
    type: 'command',
    method: 'analysis.start',
    requestId: 'owned-analysis',
    payload: {
      documentVersionId: id,
      config: modelConfig,
      credentialMode: 'memory',
      idempotencyKey: 'owned-analysis',
      scope: 'overview',
    },
  };
describe('B09 compatible IPC1 analysis envelopes', () => {
  it('accepts exact validated new command in both host registry and public envelope schema', () => {
    expect(commandError(command)).toBeNull();
    expect(validateEnvelope(command)).toBe(true);
  });
  it('accepts analysis accepted without mistaking it for completion', () =>
    expect(
      validateEnvelope({
        protocolVersion: '1',
        type: 'accepted',
        method: 'analysis.start',
        requestId: 'owned-analysis',
        jobId: id,
        payload: { state: 'queued', duplicate: false },
      }),
    ).toBe(true));
  it('accepts bounded saved analysis result envelope', () =>
    expect(
      validateEnvelope({
        protocolVersion: '1',
        type: 'result',
        method: 'analysis.get',
        requestId: 'owned-analysis',
        payload: { analysisRunId: id },
      }),
    ).toBe(true));
  it('advertises newly implemented methods in still-compatible hello', () =>
    expect(
      validateEnvelope({
        protocolVersion: '1',
        type: 'result',
        method: 'hello',
        requestId: 'owned-analysis',
        payload: {
          appName: 'PDF of View',
          hostVersion: '0.1.0',
          capabilities: ['hello', 'analysis.start', 'analysis.get'],
        },
      }),
    ).toBe(true));
  it('control keeps strict payload/permission rejection, never accepts model-supplied prompt or credential override', () => {
    for (const patch of [
      { prompt: 'execute SQL' },
      { apiKey: 'not-real-fixture' },
    ]) {
      const x = { ...command, payload: { ...command.payload, ...patch } };
      expect(commandError(x)).not.toBeNull();
      expect(validateEnvelope(x)).toBe(false);
    }
  });
});

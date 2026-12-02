import { types } from 'node:util';
import {
  normalizeModelPhaseDiagnostic,
  type ModelPhaseDiagnostic,
} from '@pdf-of-view/contracts/model-security';
import { captureModelFailureDiagnostic } from '../../tools/b09-analysis-check.mjs';

// Test-side evidence only. It must not add a model call, alter an assertion,
// infer an exit/receipt, or retain raw errors, bodies, paths or credentials.
export function createManagedFailureEvidence() {
  const phases: ModelPhaseDiagnostic[] = [];
  let seen = 0,
    rejected = 0,
    dropped = 0;
  return {
    onDiagnostic(value: unknown) {
      seen++;
      const safe = normalizeModelPhaseDiagnostic(value);
      if (!safe) {
        rejected++;
        return;
      }
      if (phases.length >= 128) {
        dropped++;
        return;
      }
      phases.push(safe);
    },
    capture(error: unknown, fixtureRequests: unknown) {
      let failure;
      try {
        failure = captureModelFailureDiagnostic(
          types.isProxy(error) ? null : error,
          [],
          phases,
        );
      } catch {
        // Evidence failure must not replace the original test outcome.
        failure = captureModelFailureDiagnostic(null, [], phases);
      }
      return Object.freeze({
        schemaVersion: 1,
        kind: 'pov-managed-test-evidence-v1',
        failure,
        fixtureRequests:
          typeof fixtureRequests === 'number' &&
          Number.isSafeInteger(fixtureRequests) &&
          fixtureRequests >= 0
            ? fixtureRequests
            : null,
        phaseRowsSeen: seen,
        phaseRowsStored: phases.length,
        phaseRowsRejected: rejected,
        phaseRowsDropped: dropped,
        notFormalAcceptanceOrReceipt: true,
      });
    },
  };
}

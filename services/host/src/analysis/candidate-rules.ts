// Copyright (c) 2026 quallucan
import { analysisClassificationRules } from './classification.js';
export {
  claimStateRules,
  numberRules,
} from '@pdf-of-view/contracts/analysis-contract';
export type {
  ClaimStateRule,
  NumberRule,
} from '@pdf-of-view/contracts/analysis-contract';
/** Add descriptions only to a private v1 tool-schema copy, not stored bytes. */
export function annotateCandidateSchema(
  schema: Record<string, unknown>,
): Record<string, unknown> {
  const copy = JSON.parse(JSON.stringify(schema));
  const claim = copy.$defs.claim.properties;
  claim.state.description =
    'reported:paper-stated, not scientific verification. Missing metadata≠no facts. D0:declaration,not URL test;not_reported:absence excerpt.';
  claim.text.description = 'unknown:null;reported:nonblank;exact quotes.';
  claim.numbers.description =
    'unknown:[];keep all;rawText:full numeric span;normalizedValue:null or =rawText value;digits ' +
    /^[+\-−]?\d+(?:\.\d+)?(?:[eE][+\-]?\d+)?$/.source +
    '.one quote/same-block supports rawText,whole unit,exact condition;no unit/condition:null.';
  const label = copy.$defs.label.properties;
  label.rawValue.description = 'verbatim';
  label.normalizedValue.description =
    'No guessed aliases.\nRules: ' +
    JSON.stringify(analysisClassificationRules());
  return copy;
}

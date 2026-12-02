import { readFileSync, lstatSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, relative, dirname, join, isAbsolute, sep } from 'node:path';
import { isIP } from 'node:net';
import { isPublicAddress } from '../services/host/dist/import/download.js';
import {
  validatePaper,
  assertBibliography,
  assertJob,
} from '../services/host/dist/storage/contracts.js';
const fail = (code) => {
  throw new Error(code);
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const hex = (v) => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
const doi = (v) =>
  typeof v === 'string' &&
  /^10\.[0-9]{4,9}\/[^\s\u0000-\u001f]+$/.test(v) &&
  v === v.toLowerCase() &&
  v.length <= 2048;
const uuid = (v) =>
  typeof v === 'string' &&
  /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(v);
const inside = (base, p) => {
  const rel = relative(base, p);
  return (
    rel !== '' &&
    !isAbsolute(rel) &&
    rel !== '..' &&
    !rel.startsWith('..' + sep)
  );
};
function regular(root, path, maximum, missingCode) {
  const p = resolve(path);
  if (!inside(root, p)) fail('UNSAFE_LIVE_DOI_EVIDENCE_PATH');
  let current = root;
  const parts = relative(root, p).split(sep);
  for (let i = 0; i < parts.length; i++) {
    current = join(current, parts[i]);
    let stat;
    try {
      stat = lstatSync(current);
    } catch {
      fail(missingCode);
    }
    if (
      stat.isSymbolicLink() ||
      (i < parts.length - 1
        ? !stat.isDirectory()
        : !stat.isFile() || stat.nlink !== 1)
    )
      fail('UNSAFE_LIVE_DOI_EVIDENCE_PATH');
    if (i === parts.length - 1 && stat.size > maximum) fail(missingCode);
  }
  return readFileSync(p);
}
function reference(root, value, folder, maximum, missingCode) {
  if (
    typeof value !== 'string' ||
    value.includes('\\') ||
    value.includes('\0') ||
    isAbsolute(value) ||
    value.split('/').some((x) => !x || x === '.' || x === '..') ||
    /[:\u0000-\u001f]/.test(value)
  )
    fail('UNSAFE_LIVE_DOI_EVIDENCE_PATH');
  const p = resolve(root, value);
  if (folder && !inside(folder, p)) fail('UNSAFE_LIVE_DOI_EVIDENCE_PATH');
  return regular(root, p, maximum, missingCode);
}
function json(bytes, code) {
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    fail(code);
  }
}
function manifest(value) {
  if (
    !value ||
    value.schemaVersion !== 2 ||
    !value.source ||
    !hex(value.source.fingerprint) ||
    !value.source.files ||
    !Object.keys(value.source.files).length ||
    Object.values(value.source.files).some((v) => !hex(v)) ||
    hash(JSON.stringify(value.source.files)) !== value.source.fingerprint ||
    !value.compilerInputs ||
    !Object.keys(value.compilerInputs).length ||
    Object.values(value.compilerInputs).some((v) => !hex(v)) ||
    !value.files ||
    Object.values(value.files).some((v) => !hex(v)) ||
    [
      'services/host/dist/import/import-service.js',
      'services/host/dist/import/providers/datacite.js',
      'services/host/dist/import/download.js',
    ].some((p) => !hex(value.files[p]))
  )
    fail('LIVE_DOI_BUILD_MISMATCH');
}
export function verifyAuditedDoiEvidence(
  rootInput,
  reportPath,
  expectedSource,
  currentReceipt,
) {
  const root = resolve(rootInput),
    reportFile = resolve(reportPath),
    folder = dirname(reportFile),
    allowed = join(root, 'artifacts', 'B04');
  if (!isAbsolute(reportPath) || !inside(allowed, reportFile))
    fail('UNSAFE_LIVE_DOI_EVIDENCE_PATH');
  const reportBytes = regular(
      root,
      reportFile,
      2 * 1024 * 1024,
      'LIVE_DOI_EVIDENCE_REQUIRED',
    ),
    r = json(reportBytes, 'INVALID_LIVE_DOI_EVIDENCE');
  if (
    !r ||
    r.schemaVersion !== 1 ||
    r.kind !== 'B04-system-lookup-audited-metadata' ||
    r.mock !== false ||
    r.status !== 'passed' ||
    !hex(r.sourceFingerprint) ||
    !Array.isArray(r.errors) ||
    r.errors.length
  )
    fail('INVALID_LIVE_DOI_EVIDENCE');
  if (r.sourceFingerprint !== expectedSource) fail('LIVE_DOI_SOURCE_MISMATCH');
  const relFolder = relative(root, folder).split(sep).join('/'),
    artifactGenerator = relFolder + '/run-system-lookup-check.mjs';
  if (r.generatedBy !== artifactGenerator) fail('LIVE_DOI_PRODUCER_MISMATCH');
  // Hash only: an evidence-supplied script is never imported, evaluated or spawned.
  const producer = reference(
      root,
      r.generatedBy,
      folder,
      1024 * 1024,
      'LIVE_DOI_PRODUCER_MISMATCH',
    ),
    wrapperRef = relFolder + '/audit-transport.mjs',
    wrapper = reference(
      root,
      wrapperRef,
      folder,
      1024 * 1024,
      'LIVE_DOI_PRODUCER_MISMATCH',
    );
  if (
    !hex(r.runnerSha256) ||
    hash(producer) !== r.runnerSha256 ||
    !hex(r.auditWrapperSha256) ||
    hash(wrapper) !== r.auditWrapperSha256
  )
    fail('LIVE_DOI_PRODUCER_MISMATCH');
  const allowedAuth = [
    relFolder + '/user-authorization.json',
    relFolder + '/authorization.json',
  ];
  if (!allowedAuth.includes(r.authorizationRef))
    fail('UNSAFE_LIVE_DOI_EVIDENCE_PATH');
  const authBytes = reference(
    root,
    r.authorizationRef,
    folder,
    65536,
    'LIVE_DOI_AUTHORIZATION_REQUIRED',
  );
  if (!hex(r.authorizationSha256) || hash(authBytes) !== r.authorizationSha256)
    fail('LIVE_DOI_AUTHORIZATION_MISMATCH');
  const auth = json(authBytes, 'LIVE_DOI_AUTHORIZATION_REQUIRED');
  if (
    !auth ||
    ![1, 2].includes(auth.schemaVersion) ||
    ![
      'explicit_current_user_instruction',
      'explicit_user_instruction',
    ].includes(auth.source) ||
    auth.publicMetadata !== true
  )
    fail('LIVE_DOI_AUTHORIZATION_REQUIRED');
  const b = auth.budget;
  if (
    auth.publicFulltext !== false ||
    auth.unpaywallEnabled !== false ||
    auth.modelRequests !== false ||
    !Array.isArray(auth.dois) ||
    auth.dois.length < 2 ||
    auth.dois.length > 3 ||
    auth.dois.some((v) => !doi(v)) ||
    new Set(auth.dois).size !== auth.dois.length ||
    !b ||
    !Number.isSafeInteger(b.maxHttpRequests) ||
    b.maxHttpRequests < 1 ||
    b.maxHttpRequests > 16 ||
    !Number.isSafeInteger(b.maxReceivedBodyBytes) ||
    b.maxReceivedBodyBytes < 1 ||
    b.maxReceivedBodyBytes > 16 * 1024 * 1024 ||
    !Number.isSafeInteger(b.maxWallMs) ||
    b.maxWallMs < 1 ||
    b.maxWallMs > 120000
  )
    fail('LIVE_DOI_AUTHORIZATION_MISMATCH');
  if (
    !Array.isArray(r.cases) ||
    r.cases.length !== auth.dois.length ||
    r.cases.some((c, i) => !c || c.doi !== auth.dois[i]) ||
    new Set(r.cases.map((c) => c.doi)).size !== auth.dois.length
  )
    fail('LIVE_DOI_AUTHORIZATION_MISMATCH');
  if (
    !r.scope ||
    [
      'metadataOnly',
      'noPdf',
      'noUnpaywall',
      'noModel',
      'defaultProductSystemLookup',
      'noResolve4OrResolve6Precondition',
      'firstFailureStops',
      'noAutomaticRetry',
      'allOriginalAddressPinTlsRedirectProtections',
    ].some((k) => r.scope[k] !== true) ||
    !Array.isArray(r.restartChecks) ||
    r.restartChecks.length !== auth.dois.length ||
    r.persistenceIntegrityPassed !== true ||
    r.stoppedBeforeRemainingDois !== false
  )
    fail('INVALID_LIVE_DOI_EVIDENCE');
  if (
    !r.cases.some((c) => c.provider === 'crossref') ||
    !r.cases.some((c) => c.provider === 'datacite') ||
    r.cases.some(
      (c) =>
        !['crossref', 'datacite'].includes(c.provider) ||
        c.status !== 'metadata_validated' ||
        c.metadataStatus !== 'fetched' ||
        c.fulltextStatus !== 'not_requested' ||
        c.code !== null ||
        !uuid(c.paperId) ||
        !uuid(c.jobId) ||
        !c.metadataValidation ||
        [
          'inputAndStoredDoiMatch',
          'providerIdentityCheckedByOriginalAdapter',
          'paperDtoValid',
          'bibliographyDtoValid',
          'jobDtoValid',
          'noSelectedPdf',
        ].some((k) => c.metadataValidation[k] !== true),
    )
  )
    fail('LIVE_DOI_CASES_REQUIRED');
  if (
    auth.expectedProviders &&
    (!Array.isArray(auth.expectedProviders) ||
      !same(
        auth.expectedProviders,
        r.cases.map((c) => c.provider),
      ))
  )
    fail('LIVE_DOI_CASES_REQUIRED');
  const n = r.http;
  if (
    !n ||
    !Number.isSafeInteger(n.transportAttempts) ||
    n.transportAttempts < 1 ||
    !Array.isArray(n.records) ||
    n.records.length !== n.transportAttempts ||
    n.records.length > 16 ||
    n.httpResponses !== n.transportAttempts ||
    n.requestCountConfirmedByResponse !== n.transportAttempts ||
    !Number.isSafeInteger(n.receivedBodyBytes) ||
    n.receivedBodyBytes < 1 ||
    !Number.isSafeInteger(r.elapsedMs) ||
    r.elapsedMs < 0
  )
    fail('INVALID_LIVE_DOI_NETWORK_RECORD');
  if (
    n.transportAttempts > b.maxHttpRequests ||
    n.receivedBodyBytes > b.maxReceivedBodyBytes ||
    r.elapsedMs > b.maxWallMs
  )
    fail('LIVE_DOI_BUDGET_EXCEEDED');
  if (
    !r.budget ||
    r.budget.maxHttpAttempts !== b.maxHttpRequests ||
    r.budget.maxReceivedBodyBytes !== b.maxReceivedBodyBytes ||
    r.budget.maxWallMs !== b.maxWallMs
  )
    fail('LIVE_DOI_AUTHORIZATION_MISMATCH');
  const t1 = Date.parse(r.startedAt),
    t2 = Date.parse(r.finishedAt);
  if (
    !Number.isFinite(t1) ||
    !Number.isFinite(t2) ||
    t2 < t1 ||
    Math.abs(t2 - t1 - r.elapsedMs) > 1000 ||
    t2 - t1 > b.maxWallMs
  )
    fail('LIVE_DOI_BUDGET_EXCEEDED');
  const authorizedAt = Date.parse(auth.capturedAtUtc ?? auth.authorizedAt);
  if (
    !Number.isFinite(authorizedAt) ||
    authorizedAt > t1 ||
    (auth.source === 'explicit_current_user_instruction' &&
      (typeof auth.userQuote !== 'string' || !auth.userQuote.trim()))
  )
    fail('LIVE_DOI_AUTHORIZATION_MISMATCH');
  const initial = json(
      regular(
        root,
        join(folder, 'initial-build-receipt.json'),
        4 * 1024 * 1024,
        'LIVE_DOI_BUILD_MISMATCH',
      ),
      'LIVE_DOI_BUILD_MISMATCH',
    ),
    post = json(
      regular(
        root,
        join(folder, 'post-live-build-receipt.json'),
        4 * 1024 * 1024,
        'LIVE_DOI_BUILD_MISMATCH',
      ),
      'LIVE_DOI_BUILD_MISMATCH',
    );
  manifest(initial);
  manifest(post);
  if (
    !same(initial, post) ||
    initial.source.fingerprint !== expectedSource ||
    (currentReceipt && !same(initial, currentReceipt))
  )
    fail('LIVE_DOI_BUILD_MISMATCH');
  const decoded = [],
    bodies = new Set();
  let total = 0;
  for (let i = 0; i < n.records.length; i++) {
    const x = n.records[i];
    let u;
    try {
      u = new URL(x.origin);
    } catch {
      fail('INVALID_LIVE_DOI_NETWORK_RECORD');
    }
    if (
      x.index !== i + 1 ||
      x.method !== 'GET' ||
      u.protocol !== 'https:' ||
      u.origin !== x.origin ||
      u.username ||
      u.password ||
      u.port ||
      !x.validatedConnectionAddress ||
      isIP(x.validatedConnectionAddress.address) !==
        x.validatedConnectionAddress.family ||
      !isPublicAddress(x.validatedConnectionAddress.address) ||
      (isIP(u.hostname) && !isPublicAddress(u.hostname)) ||
      !Number.isInteger(x.status) ||
      !(
        (x.status >= 200 && x.status < 300) ||
        [301, 302, 303, 307, 308].includes(x.status)
      ) ||
      x.httpResponseReceived !== true ||
      x.wireRequestStatus !== 'confirmed_by_http_response' ||
      x.errorCode !== null ||
      !Number.isSafeInteger(x.receivedBodyBytes) ||
      x.receivedBodyBytes < 0 ||
      !hex(x.sha256)
    )
      fail('INVALID_LIVE_DOI_NETWORK_RECORD');
    if (
      typeof x.bodyFile !== 'string' ||
      !/^http\/[0-9]{4}-response-body\.bin$/.test(x.bodyFile) ||
      bodies.has(x.bodyFile)
    )
      fail('UNSAFE_LIVE_DOI_EVIDENCE_PATH');
    bodies.add(x.bodyFile);
    const bytes = reference(
      root,
      relFolder + '/' + x.bodyFile,
      folder,
      b.maxReceivedBodyBytes,
      'LIVE_DOI_BODY_REQUIRED',
    );
    if (
      bytes.length !== x.receivedBodyBytes ||
      hash(bytes) !== x.sha256 ||
      (x.status < 300 &&
        (x.bodyComplete !== true || x.bodyObservation !== 'complete'))
    )
      fail('LIVE_DOI_BODY_MISMATCH');
    total += bytes.length;
    decoded.push(x.status < 300 ? json(bytes, 'LIVE_DOI_BODY_MISMATCH') : null);
  }
  if (total !== n.receivedBodyBytes) fail('LIVE_DOI_BODY_MISMATCH');
  const snapshots = json(
    regular(
      root,
      join(folder, 'metadata-snapshots.json'),
      2 * 1024 * 1024,
      'LIVE_DOI_RESTART_MISMATCH',
    ),
    'LIVE_DOI_RESTART_MISMATCH',
  );
  if (!Array.isArray(snapshots) || snapshots.length !== r.cases.length)
    fail('LIVE_DOI_RESTART_MISMATCH');
  let next = 1;
  for (let i = 0; i < r.cases.length; i++) {
    const c = r.cases[i],
      s = snapshots[i],
      check = r.restartChecks[i],
      range = c.networkRecordRange;
    if (!s || !s.paper || !s.bibliography || !s.job || s.paper.doi !== c.doi)
      fail('LIVE_DOI_IDENTITY_MISMATCH');
    try {
      if (!validatePaper(s.paper)) fail('LIVE_DOI_RESTART_MISMATCH');
      assertBibliography(s.bibliography);
      assertJob(s.job);
    } catch {
      fail('LIVE_DOI_RESTART_MISMATCH');
    }
    const result = s.job.checkpoint?.result;
    if (
      s.job.status !== 'partial' ||
      s.job.failureCode !== null ||
      s.job.checkpoint?.formatVersion !== 1 ||
      s.job.checkpoint?.phase !== 'import' ||
      !result ||
      result.jobId !== c.jobId ||
      result.paperId !== c.paperId ||
      result.doi !== c.doi ||
      result.status !== 'metadata_only' ||
      result.documentVersionId !== null ||
      result.metadataStatus !== 'fetched' ||
      result.fulltextStatus !== 'not_requested' ||
      result.code !== null
    )
      fail('LIVE_DOI_RESTART_MISMATCH');
    if (
      s.paper.id !== c.paperId ||
      s.paper.bibliographicRecordId !== s.bibliography.id ||
      s.bibliography.paperId !== c.paperId ||
      s.job.id !== c.jobId ||
      s.job.paperId !== c.paperId ||
      s.paper.selectedDocumentVersionId !== null ||
      !same(
        [c.title, c.authors, c.publicationDates, c.firstAffiliationId],
        [
          s.bibliography.title,
          s.bibliography.authors,
          s.bibliography.publicationDates,
          s.bibliography.firstAffiliationId,
        ],
      ) ||
      !check ||
      check.doi !== c.doi ||
      check.paperId !== c.paperId ||
      check.exactPaperBibliographyJobPreserved !== true ||
      check.noAdditionalHttpCalls !== true ||
      !same(check.historyFieldsPreserved, {
        title: s.bibliography.title,
        publicationDates: s.bibliography.publicationDates,
        authors: s.bibliography.authors,
        firstAffiliationId: s.bibliography.firstAffiliationId,
      })
    )
      fail('LIVE_DOI_RESTART_MISMATCH');
    if (
      !range ||
      range.startInclusive !== next ||
      !Number.isInteger(range.endInclusive) ||
      range.endInclusive < next ||
      range.endInclusive > n.records.length
    )
      fail('LIVE_DOI_IDENTITY_MISMATCH');
    const subset = decoded.slice(next - 1, range.endInclusive),
      agency = subset.find((v) => v?.message?.agency),
      metadata = subset.find((v) =>
        c.provider === 'crossref'
          ? v?.message && !v.message.agency
          : v?.data?.attributes,
      );
    if (
      !agency ||
      String(agency.message.DOI).toLowerCase() !== c.doi ||
      agency.message.agency.id !== c.provider ||
      !metadata
    )
      fail('LIVE_DOI_IDENTITY_MISMATCH');
    const found =
      c.provider === 'crossref'
        ? metadata.message.DOI
        : metadata.data.attributes.doi;
    if (
      String(found).toLowerCase() !== c.doi ||
      (c.provider === 'datacite' &&
        metadata.data.id !== undefined &&
        String(metadata.data.id).toLowerCase() !== c.doi)
    )
      fail('LIVE_DOI_IDENTITY_MISMATCH');
    const block = n.records.slice(next - 1, range.endInclusive),
      agencyPath = '/works/' + encodeURIComponent(c.doi) + '/agency',
      metadataOrigin =
        c.provider === 'crossref'
          ? 'https://api.crossref.org'
          : 'https://api.datacite.org',
      metadataPath =
        (c.provider === 'crossref' ? '/works/' : '/dois/') +
        encodeURIComponent(c.doi);
    if (
      !block.some(
        (x) =>
          x.origin === 'https://api.crossref.org' &&
          x.pathWithoutQuery === agencyPath,
      ) ||
      !block.some(
        (x) =>
          x.origin === metadataOrigin && x.pathWithoutQuery === metadataPath,
      ) ||
      ['title', 'authors', 'publicationDates', 'affiliations'].some(
        (field) =>
          s.bibliography.fieldSources[field]?.url !==
            metadataOrigin + metadataPath ||
          s.bibliography.fieldSources[field]?.verified !== false,
      )
    )
      fail('LIVE_DOI_IDENTITY_MISMATCH');
    if (c.provider === 'datacite') {
      const attrs = metadata.data.attributes,
        types = attrs.types ?? {};
      for (const field of ['resourceType', 'resourceTypeGeneral']) {
        const raw = types[field];
        if (
          raw !== null &&
          raw !== undefined &&
          (typeof raw !== 'string' ||
            raw.length > 1000 ||
            /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(raw))
        )
          fail('LIVE_DOI_METADATA_MISMATCH');
        if (
          typeof raw === 'string' &&
          raw.trim() &&
          !s.bibliography.rawLabels.some(
            (label) =>
              label.dimension === 'articleForm' &&
              label.value === raw.trim() &&
              label.source === 'datacite.types.' + field,
          )
        )
          fail('LIVE_DOI_METADATA_MISMATCH');
      }
      const allowedDates = new Set([
        String(attrs.publicationYear).trim(),
        ...(Array.isArray(attrs.dates)
          ? attrs.dates
              .filter((d) => ['Issued', 'Published'].includes(d.dateType))
              .map((d) => (typeof d.date === 'string' ? d.date.trim() : null))
          : []),
      ]);
      if (
        s.bibliography.publicationDates.some(
          (d) => d.kind !== 'other' || !allowedDates.has(d.value),
        )
      )
        fail('LIVE_DOI_METADATA_MISMATCH');
    }
    next = range.endInclusive + 1;
  }
  if (next !== n.records.length + 1) fail('LIVE_DOI_IDENTITY_MISMATCH');
  return {
    acceptanceScope: 'b04_development_public_doi',
    reportKind: r.kind,
    sourceFingerprint: expectedSource,
    cases: r.cases.length,
    publicFulltext: false,
    rawBodyFiles: n.records.length,
    receivedBodyBytes: total,
    reportSha256: hash(reportBytes),
    producerSha256: r.runnerSha256,
    authority:
      'local operator evidence consistency, not a signature or independent review',
  };
}

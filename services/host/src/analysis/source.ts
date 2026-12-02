import type { LibraryDatabase } from '../storage/database.js';
import { historyCard } from '../library/history-query.js';
import { StorageError } from '../storage/safety.js';
import { AnalysisError, type AnalysisSource } from './types.js';
export function snapshotAnalysisSource(
  db: LibraryDatabase,
  documentVersionId: string,
): AnalysisSource {
  const doc = db.getDocumentVersion(documentVersionId);
  if (!doc) throw new StorageError('DOCUMENT_VERSION_NOT_FOUND');
  const paper = db.getPaper(doc.paperId);
  if (!paper) throw new StorageError('PAPER_NOT_FOUND');
  if (db.getLibrarySettings(paper.id).deletedAt)
    throw new StorageError('PAPER_DELETED');
  const artifact = db
    .listParseArtifacts(doc.id)
    .find(
      (a) =>
        ['completed', 'partial'].includes(a.status) &&
        a.pdfSha256 === doc.pdfSha256,
    );
  if (!artifact) throw new AnalysisError('ANALYSIS_PARSE_REQUIRED');
  const blocks = db.listEvidenceBlocks(artifact.id);
  if (!blocks.length) throw new AnalysisError('ANALYSIS_NO_TEXT');
  const card = historyCard(db, paper),
    generated = new Set(db.analysisLabelRecordIds(paper.id));
  const labels: AnalysisSource['labels'] = [];
  for (const b of db.iterateBibliographicRecords(paper.id)) {
    if (generated.has(b.id) && !b.manualRevision) continue;
    for (const l of b.rawLabels)
      labels.push({
        dimension: l.dimension,
        rawValue: l.value,
        source: l.source,
        recordId: b.id,
      });
  }
  return {
    paperId: paper.id,
    documentVersionId: doc.id,
    pdfSha256: doc.pdfSha256,
    artifact: {
      id: artifact.id,
      documentVersionId: artifact.documentVersionId,
      pdfSha256: artifact.pdfSha256,
      parserVersion: artifact.parserVersion,
      configSha256: artifact.configSha256,
      objectSha256: artifact.objectSha256,
      status: artifact.status,
    },
    blocks,
    metadata: {
      title: card.title,
      authors: card.authors,
      publicationDate: card.publicationDate,
      firstAffiliation: card.firstAffiliation,
      manualRevision: card.manualRevision,
      bibliographicRecordId: card.bibliographicRecordId,
    },
    labels,
    overrides: db.getLibrarySettings(paper.id).classificationOverrides,
  };
}

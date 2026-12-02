import type { JobExecution } from '../jobs/state-machine.js';
import type { LibraryWriter } from '../storage/database.js';
import { randomUUID } from 'node:crypto';
import type { LibraryDatabase } from '../storage/database.js';
import {
  assertBibliography,
  validTime,
  type Paper,
  type BibliographicRecord,
} from '../storage/contracts.js';
import { fail, StorageError } from '../storage/safety.js';
import { normalizeDoi } from '../import/doi.js';
import { listHistory, historyCard } from './history-query.js';
import {
  assertLibrarySettings,
  dimensions,
  exactObject,
  metadataFields,
  type MetadataField,
  type ClassificationOverrides,
} from './metadata.js';
export class LibraryService {
  constructor(
    readonly db: LibraryDatabase,
    readonly clock = () => new Date().toISOString(),
    readonly execution?: JobExecution,
  ) {}
  #write<T>(action: (writer: LibraryWriter) => T): T {
    return this.db.transaction((w) => {
      this.execution?.assertActive();
      const value = action(w);
      this.execution?.completeInline(w, value);
      return value;
    });
  }
  #time(): string {
    const time = this.clock();
    if (!validTime(time)) fail('INVALID_TIME');
    return time;
  }
  #paper(id: string, allowDeleted = false): Paper {
    const paper = this.db.getPaper(id);
    if (!paper) return fail('PAPER_NOT_FOUND');
    if (!allowDeleted && this.db.getLibrarySettings(id).deletedAt !== null)
      fail('PAPER_DELETED');
    return paper;
  }
  readonly history = {
    list: (input: unknown = {}) => listHistory(this.db, input),
  };
  readonly classification = {
    listCandidates: (id: string, input: unknown = {}) => {
      this.#paper(id, true);
      return this.db.queryClassificationCandidates(id, input);
    },
  };
  readonly paper = {
    open: async (id: string) =>
      this.db.withOperation(async () => {
        const initial = this.#paper(id),
          initialVersions = this.db.listDocumentVersions(id),
          selected = initialVersions.find(
            (v) => v.id === initial.selectedDocumentVersionId,
          );
        let fileState: 'available' | 'unavailable' | 'metadata_only' =
            initialVersions.length ? 'unavailable' : 'metadata_only',
          failureCode: string | null = initialVersions.length
            ? 'DOCUMENT_NOT_SELECTED'
            : null;
        if (selected) {
          try {
            await this.db.blobs.verify(selected.objectRef, selected.byteLength);
            fileState = 'available';
            failureCode = null;
          } catch (e) {
            fileState = 'unavailable';
            failureCode =
              e instanceof StorageError ? e.code : 'ATTACHMENT_UNAVAILABLE';
          }
        }
        // Verification yields: re-read before the write so an intervening edit/deletion is never overwritten.
        const current = this.#paper(id);
        if (
          current.selectedDocumentVersionId !==
          initial.selectedDocumentVersionId
        ) {
          fileState = 'unavailable';
          failureCode = 'OPEN_DOCUMENT_CHANGED';
        }
        const paper = { ...current, lastOpenedAt: this.#time() };
        return this.#write((tx) => {
          tx.putPaper(paper);
          return {
            paper,
            card: historyCard(this.db, paper),
            bibliographicRecords: this.db.listBibliographicRecords(id),
            metadataRevisions: this.db.listMetadataRevisions(id),
            documentVersions: this.db.listDocumentVersions(id),
            latestJob: this.db.getLatestJob(id),
            fileState,
            failureCode,
          };
        });
      }),
  };
  reviseMetadata(id: string, input: unknown) {
    const patch = exactObject(
        input,
        metadataFields,
        'INVALID_METADATA_REVISION',
      ),
      changedFields = Object.keys(patch) as MetadataField[];
    if (!changedFields.length) fail('INVALID_METADATA_REVISION');
    const paper = this.#paper(id),
      before = paper.bibliographicRecordId
        ? this.db.getBibliographicRecord(paper.bibliographicRecordId)
        : null;
    const base: BibliographicRecord = before
      ? structuredClone(before)
      : {
          id: randomUUID(),
          paperId: id,
          documentVersionId: null,
          title: null,
          authors: [],
          publicationDates: [],
          affiliations: [],
          authorAffiliationLinks: [],
          firstAffiliationId: null,
          rawLabels: [],
          fieldSources: {},
          manualRevision: false,
        };
    let doi = paper.doi;
    if (Object.hasOwn(patch, 'doi')) {
      try {
        if (patch.doi !== null && typeof patch.doi !== 'string')
          fail('INVALID_METADATA_REVISION');
        doi = patch.doi === null ? null : normalizeDoi(patch.doi as string);
      } catch {
        return fail('INVALID_METADATA_REVISION');
      }
    }
    if (
      Object.hasOwn(patch, 'title') &&
      patch.title !== null &&
      (typeof patch.title !== 'string' || !patch.title.trim())
    )
      fail('INVALID_METADATA_REVISION');
    const updates = Object.fromEntries(
      Object.entries(structuredClone(patch)).filter(([key]) => key !== 'doi'),
    );
    const record = {
      ...base,
      ...updates,
      id: randomUUID(),
      paperId: id,
      manualRevision: true,
    };
    for (const key of changedFields)
      record.fieldSources[key] = { source: 'manual', verified: true };
    assertBibliography(record);
    if (
      record.authors.some((a) => !a.name.trim()) ||
      record.affiliations.some((a) => !a.name.trim())
    )
      fail('INVALID_METADATA_REVISION');
    const updated: Paper = {
        ...paper,
        doi,
        normalizedTitle:
          record.title
            ?.normalize('NFKC')
            .trim()
            .replace(/\s+/g, ' ')
            .toLowerCase() || null,
        bibliographicRecordId: record.id,
      },
      createdAt = this.#time();
    return this.#write((tx) => {
      tx.putBibliographicRecord(record);
      tx.putPaper(updated);
      tx.appendMetadataRevision({
        id: randomUUID(),
        paperId: id,
        beforeRecordId: before?.id ?? null,
        afterRecordId: record.id,
        beforeDoi: paper.doi,
        afterDoi: doi,
        changedFields,
        createdAt,
      });
      return historyCard(this.db, updated);
    });
  }
  setClassification(id: string, input: unknown) {
    const patch = exactObject(input, dimensions, 'INVALID_CLASSIFICATION');
    if (!Object.keys(patch).length) fail('INVALID_CLASSIFICATION');
    const paper = this.#paper(id),
      settings = this.db.getLibrarySettings(id),
      overrides: ClassificationOverrides = structuredClone(
        settings.classificationOverrides,
      );
    for (const key of dimensions)
      if (Object.hasOwn(patch, key)) {
        if (patch[key] === null) delete overrides[key];
        else overrides[key] = structuredClone(patch[key]) as string[];
      }
    const updated = { ...settings, classificationOverrides: overrides };
    assertLibrarySettings(updated);
    return this.#write((tx) => {
      tx.putLibrarySettings(updated);
      return historyCard(this.db, paper);
    });
  }
  organize(id: string, input: unknown) {
    const patch = exactObject(
      input,
      ['tags', 'favorite', 'readingState'],
      'INVALID_LIBRARY_UPDATE',
    );
    if (!Object.keys(patch).length) fail('INVALID_LIBRARY_UPDATE');
    const paper = this.#paper(id),
      settings = this.db.getLibrarySettings(id),
      updated = { ...paper };
    if (Object.hasOwn(patch, 'tags')) {
      if (
        !Array.isArray(patch.tags) ||
        patch.tags.some((t) => typeof t !== 'string')
      )
        fail('INVALID_LIBRARY_UPDATE');
      updated.tags = (patch.tags as string[]).map((t) =>
        t.trim().normalize('NFC'),
      );
    }
    if (Object.hasOwn(patch, 'readingState'))
      updated.readingState = patch.readingState as Paper['readingState'];
    if (Object.hasOwn(patch, 'favorite'))
      settings.favorite = patch.favorite as boolean;
    assertLibrarySettings(settings);
    return this.#write((tx) => {
      tx.putPaper(updated);
      tx.putLibrarySettings(settings);
      return historyCard(this.db, updated);
    });
  }
  deletePaper(id: string) {
    return this.#deleted(id, true);
  }
  restorePaper(id: string) {
    return this.#deleted(id, false);
  }
  #deleted(id: string, deleted: boolean) {
    const paper = this.#paper(id, true),
      settings = this.db.getLibrarySettings(id);
    settings.deletedAt = deleted ? (settings.deletedAt ?? this.#time()) : null;
    return this.#write((tx) => {
      tx.putLibrarySettings(settings);
      return historyCard(this.db, paper);
    });
  }
}

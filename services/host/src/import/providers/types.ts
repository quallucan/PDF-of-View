import type { JsonClient } from '../download.js';
export type PublicationDate = {
  value: string;
  precision: 'year' | 'month' | 'day';
  kind: 'online' | 'issue' | 'preprint' | 'other';
};
export type FulltextLocation = {
  url: string;
  license: string | null;
  manuscript: 'submitted' | 'accepted' | 'published' | 'preprint' | 'unknown';
  provider: 'crossref' | 'datacite' | 'unpaywall';
};
export type MetadataCandidate = {
  doi: string;
  provider: 'crossref' | 'datacite';
  title: string | null;
  authors: { name: string; affiliations: string[] }[];
  publicationDates: PublicationDate[];
  labels: {
    dimension:
      'publicationVenue' | 'articleForm' | 'researchNature' | 'subject';
    value: string;
    source: string;
  }[];
  locations: FulltextLocation[];
  sourceUrl: string;
};
export type { JsonClient };

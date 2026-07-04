/** Domain types mirroring the SQLite schema in reference.md §4. Migrate never. */

export type DocType = 'document' | 'receipt' | 'whiteboard' | 'id_card';

export interface Folder {
  id: string;
  name: string;
  created_at: number;
}

export interface Document {
  id: string;
  title: string;
  folder_id: string | null;
  doc_type: DocType;
  created_at: number;
  updated_at: number;
}

export interface Page {
  id: string;
  document_id: string;
  page_index: number;
  original_uri: string;
  processed_uri: string;
  ocr_text: string | null;
}

export interface Receipt {
  document_id: string;
  merchant: string | null;
  total_amount: number | null;
  currency: string;
  txn_date: number | null;
  category: string | null;
}

/** A document plus its ordered pages — the shape the viewer consumes. */
export interface DocumentWithPages extends Document {
  pages: Page[];
}

/** Input for creating a page (uris + text only; ids/index assigned by the repo). */
export interface NewPageInput {
  original_uri: string;
  processed_uri: string;
  ocr_text?: string | null;
}

/** A search hit with a snippet for the Library results list. */
export interface SearchHit {
  document_id: string;
  title: string;
  snippet: string;
}

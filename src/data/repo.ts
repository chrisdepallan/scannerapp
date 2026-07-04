import type { Db } from './db/types';
import { newId } from '../lib/id';
import type {
  DocType,
  Document,
  DocumentWithPages,
  Folder,
  NewPageInput,
  Page,
  Receipt,
  SearchHit,
} from './types';

/**
 * The single write/read path for all persisted data. UI and hooks depend on this, never
 * on SQLite directly (see CLAUDE.md). Constructed once with a `Db` adapter; `deps` are
 * injectable so tests get a deterministic clock and id generator.
 */
export interface RepoDeps {
  now: () => number;
  newId: () => string;
}

const defaultDeps: RepoDeps = { now: () => Date.now(), newId };

export type Repo = ReturnType<typeof createRepo>;

export function createRepo(db: Db, deps: RepoDeps = defaultDeps) {
  const { now, newId: genId } = deps;

  /** Escape a user query into an FTS5 prefix match, treating input as literal terms. */
  function toFtsQuery(raw: string): string | null {
    const terms = raw
      .toLowerCase()
      .split(/\s+/)
      .map((t) => t.replace(/["*]/g, '').trim())
      .filter(Boolean);
    if (terms.length === 0) return null;
    // Quote each term (FTS5 treats a quoted string as a literal) and add prefix match.
    return terms.map((t) => `"${t}"*`).join(' ');
  }

  async function syncSearchIndex(documentId: string): Promise<void> {
    const doc = await db.get<Document>('SELECT * FROM documents WHERE id = ?', [documentId]);
    if (!doc) {
      await db.run('DELETE FROM search_index WHERE document_id = ?', [documentId]);
      return;
    }
    const pages = await db.all<{ ocr_text: string | null }>(
      'SELECT ocr_text FROM pages WHERE document_id = ? ORDER BY page_index',
      [documentId],
    );
    const ocr = pages
      .map((p) => p.ocr_text)
      .filter((t): t is string => !!t)
      .join('\n');
    await db.run('DELETE FROM search_index WHERE document_id = ?', [documentId]);
    await db.run(
      'INSERT INTO search_index (document_id, title, ocr_text) VALUES (?, ?, ?)',
      [documentId, doc.title, ocr],
    );
  }

  return {
    // ---- Folders ------------------------------------------------------------
    async createFolder(name: string): Promise<Folder> {
      const folder: Folder = { id: genId(), name, created_at: now() };
      await db.run('INSERT INTO folders (id, name, created_at) VALUES (?, ?, ?)', [
        folder.id,
        folder.name,
        folder.created_at,
      ]);
      return folder;
    },

    async listFolders(): Promise<Folder[]> {
      return db.all<Folder>('SELECT * FROM folders ORDER BY created_at ASC');
    },

    async deleteFolder(id: string): Promise<void> {
      // Documents keep their rows but detach from the folder (FK is nullable, no cascade).
      await db.transaction(async () => {
        await db.run('UPDATE documents SET folder_id = NULL WHERE folder_id = ?', [id]);
        await db.run('DELETE FROM folders WHERE id = ?', [id]);
      });
    },

    // ---- Documents ----------------------------------------------------------
    /** Create a document with its pages atomically. Page index is assigned by order. */
    async createDocument(input: {
      title?: string;
      docType?: DocType;
      folderId?: string | null;
      pages: NewPageInput[];
    }): Promise<DocumentWithPages> {
      const ts = now();
      const id = genId();
      const title = input.title?.trim() || defaultTitle(ts);
      const docType: DocType = input.docType ?? 'document';
      const folderId = input.folderId ?? null;

      return db.transaction(async () => {
        await db.run(
          `INSERT INTO documents (id, title, folder_id, doc_type, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [id, title, folderId, docType, ts, ts],
        );

        const pages: Page[] = [];
        for (let i = 0; i < input.pages.length; i++) {
          const src = input.pages[i]!;
          const page: Page = {
            id: genId(),
            document_id: id,
            page_index: i,
            original_uri: src.original_uri,
            processed_uri: src.processed_uri,
            ocr_text: src.ocr_text ?? null,
          };
          await db.run(
            `INSERT INTO pages
               (id, document_id, page_index, original_uri, processed_uri, ocr_text)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
              page.id,
              page.document_id,
              page.page_index,
              page.original_uri,
              page.processed_uri,
              page.ocr_text,
            ],
          );
          pages.push(page);
        }

        await syncSearchIndex(id);
        return { id, title, folder_id: folderId, doc_type: docType, created_at: ts, updated_at: ts, pages };
      });
    },

    async getDocument(id: string): Promise<DocumentWithPages | null> {
      const doc = await db.get<Document>('SELECT * FROM documents WHERE id = ?', [id]);
      if (!doc) return null;
      const pages = await db.all<Page>(
        'SELECT * FROM pages WHERE document_id = ? ORDER BY page_index',
        [id],
      );
      return { ...doc, pages };
    },

    /** Documents for the Library grid, newest first, optionally filtered by folder. */
    async listDocuments(folderId?: string | null): Promise<Document[]> {
      if (folderId === undefined) {
        return db.all<Document>('SELECT * FROM documents ORDER BY updated_at DESC');
      }
      if (folderId === null) {
        return db.all<Document>(
          'SELECT * FROM documents WHERE folder_id IS NULL ORDER BY updated_at DESC',
        );
      }
      return db.all<Document>(
        'SELECT * FROM documents WHERE folder_id = ? ORDER BY updated_at DESC',
        [folderId],
      );
    },

    async renameDocument(id: string, title: string): Promise<void> {
      const trimmed = title.trim();
      if (!trimmed) throw new Error('Title cannot be empty');
      await db.run('UPDATE documents SET title = ?, updated_at = ? WHERE id = ?', [
        trimmed,
        now(),
        id,
      ]);
      await syncSearchIndex(id);
    },

    async moveDocument(id: string, folderId: string | null): Promise<void> {
      await db.run('UPDATE documents SET folder_id = ?, updated_at = ? WHERE id = ?', [
        folderId,
        now(),
        id,
      ]);
    },

    async setDocType(id: string, docType: DocType): Promise<void> {
      await db.run('UPDATE documents SET doc_type = ?, updated_at = ? WHERE id = ?', [
        docType,
        now(),
        id,
      ]);
    },

    async deleteDocument(id: string): Promise<void> {
      // pages + receipts cascade via FK; FTS row is UNINDEXED so we clear it explicitly.
      await db.transaction(async () => {
        await db.run('DELETE FROM search_index WHERE document_id = ?', [id]);
        await db.run('DELETE FROM documents WHERE id = ?', [id]);
      });
    },

    // ---- Pages / OCR --------------------------------------------------------
    /** Replace a page's processed image (non-destructive: original_uri is untouched). */
    async setProcessedUri(pageId: string, processedUri: string): Promise<void> {
      await db.run('UPDATE pages SET processed_uri = ? WHERE id = ?', [processedUri, pageId]);
    },

    /** Store OCR text for a page and refresh the document's search index. */
    async setPageOcr(pageId: string, text: string): Promise<void> {
      const page = await db.get<{ document_id: string }>(
        'SELECT document_id FROM pages WHERE id = ?',
        [pageId],
      );
      if (!page) throw new Error(`Page not found: ${pageId}`);
      await db.run('UPDATE pages SET ocr_text = ? WHERE id = ?', [text, pageId]);
      await db.run('UPDATE documents SET updated_at = ? WHERE id = ?', [now(), page.document_id]);
      await syncSearchIndex(page.document_id);
    },

    // ---- Receipts -----------------------------------------------------------
    async upsertReceipt(receipt: Receipt): Promise<void> {
      await db.run(
        `INSERT INTO receipts (document_id, merchant, total_amount, currency, txn_date, category)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(document_id) DO UPDATE SET
           merchant = excluded.merchant,
           total_amount = excluded.total_amount,
           currency = excluded.currency,
           txn_date = excluded.txn_date,
           category = excluded.category`,
        [
          receipt.document_id,
          receipt.merchant,
          receipt.total_amount,
          receipt.currency,
          receipt.txn_date,
          receipt.category,
        ],
      );
    },

    async getReceipt(documentId: string): Promise<Receipt | null> {
      return db.get<Receipt>('SELECT * FROM receipts WHERE document_id = ?', [documentId]);
    },

    async listReceipts(): Promise<Receipt[]> {
      return db.all<Receipt>('SELECT * FROM receipts ORDER BY txn_date DESC');
    },

    // ---- Search -------------------------------------------------------------
    /** Full-text search over titles + OCR text; returns a snippet per hit. */
    async search(query: string, limit = 50): Promise<SearchHit[]> {
      const fts = toFtsQuery(query);
      if (!fts) return [];
      return db.all<SearchHit>(
        `SELECT document_id,
                title,
                snippet(search_index, 2, '[', ']', '…', 8) AS snippet
         FROM search_index
         WHERE search_index MATCH ?
         ORDER BY rank
         LIMIT ?`,
        [fts, limit],
      );
    },
  };
}

/** Default document title, e.g. "Scan 2026-07-04". */
export function defaultTitle(ts: number): string {
  const d = new Date(ts);
  const iso = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  return `Scan ${iso}`;
}

function pad(n: number): string {
  return n.toString().padStart(2, '0');
}

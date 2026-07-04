import { sqliteWasmAdapter, type WasmDB } from '../db/sqliteWasmAdapter';
import { initSchema } from '../db/schema';
import { createRepo, defaultTitle, type Repo } from '../repo';
import type { Db } from '../db/types';
import type { NewPageInput } from '../types';

// The official SQLite WASM build is ESM (this suite runs in Jest's ESM mode). `.default`
// is the async init factory. We initialise the module once, then spin a fresh in-memory
// DB per test (see beforeEach) so cases stay isolated.
type Sqlite3 = { oo1: { DB: new (filename: string) => WasmDB } };
let sqlite3: Sqlite3;

beforeAll(async () => {
  const mod = (await import('@sqlite.org/sqlite-wasm')) as unknown as {
    default: () => Promise<Sqlite3>;
  };
  sqlite3 = await mod.default();
});

/** Deterministic deps: monotonic clock + counter ids so assertions are stable. */
function makeRepo(): { repo: Repo; db: Db; sqlite: WasmDB } {
  const sqlite = new sqlite3.oo1.DB(':memory:');
  const db = sqliteWasmAdapter(sqlite);
  let clock = 1_700_000_000_000;
  let counter = 0;
  const repo = createRepo(db, {
    now: () => clock++,
    newId: () => `id-${++counter}`,
  });
  return { repo, db, sqlite };
}

function pagesOf(n: number): NewPageInput[] {
  return Array.from({ length: n }, (_, i) => ({
    original_uri: `file:///orig/${i}.jpg`,
    processed_uri: `file:///proc/${i}.jpg`,
  }));
}

describe('repo (Phase 1 storage core)', () => {
  let ctx: ReturnType<typeof makeRepo>;

  beforeEach(async () => {
    ctx = makeRepo();
    await initSchema(ctx.db);
  });

  afterEach(() => {
    ctx.sqlite.close();
  });

  it('creates a document with 3 pages, indexed in order', async () => {
    const doc = await ctx.repo.createDocument({ pages: pagesOf(3) });
    expect(doc.pages).toHaveLength(3);
    expect(doc.pages.map((p) => p.page_index)).toEqual([0, 1, 2]);

    const loaded = await ctx.repo.getDocument(doc.id);
    expect(loaded?.pages).toHaveLength(3);
    expect(loaded?.title).toBe(defaultTitle(doc.created_at));
  });

  it('renames a document and reflects it in search', async () => {
    const doc = await ctx.repo.createDocument({ pages: pagesOf(1) });
    await ctx.repo.renameDocument(doc.id, 'Electricity Bill March');

    const loaded = await ctx.repo.getDocument(doc.id);
    expect(loaded?.title).toBe('Electricity Bill March');

    const hits = await ctx.repo.search('electricity');
    expect(hits).toHaveLength(1);
    expect(hits[0]?.document_id).toBe(doc.id);
  });

  it('rejects an empty rename', async () => {
    const doc = await ctx.repo.createDocument({ pages: pagesOf(1) });
    await expect(ctx.repo.renameDocument(doc.id, '   ')).rejects.toThrow();
  });

  it('moves a document into a folder and lists by folder', async () => {
    const folder = await ctx.repo.createFolder('Taxes');
    const doc = await ctx.repo.createDocument({ pages: pagesOf(1) });
    await ctx.repo.moveDocument(doc.id, folder.id);

    const inFolder = await ctx.repo.listDocuments(folder.id);
    expect(inFolder.map((d) => d.id)).toEqual([doc.id]);

    const unfiled = await ctx.repo.listDocuments(null);
    expect(unfiled).toHaveLength(0);
  });

  it('deleting a folder detaches its documents but keeps them', async () => {
    const folder = await ctx.repo.createFolder('Temp');
    const doc = await ctx.repo.createDocument({ folderId: folder.id, pages: pagesOf(1) });

    await ctx.repo.deleteFolder(folder.id);

    const loaded = await ctx.repo.getDocument(doc.id);
    expect(loaded).not.toBeNull();
    expect(loaded?.folder_id).toBeNull();
  });

  it('deleting a document cascades to pages, receipts and search index', async () => {
    const doc = await ctx.repo.createDocument({ docType: 'receipt', pages: pagesOf(2) });
    await ctx.repo.setPageOcr(doc.pages[0]!.id, 'Total 349.00');
    await ctx.repo.upsertReceipt({
      document_id: doc.id,
      merchant: 'Cafe',
      total_amount: 349,
      currency: 'INR',
      txn_date: doc.created_at,
      category: 'Food',
    });

    await ctx.repo.deleteDocument(doc.id);

    expect(await ctx.repo.getDocument(doc.id)).toBeNull();
    const pages = await ctx.db.all('SELECT * FROM pages WHERE document_id = ?', [doc.id]);
    expect(pages).toHaveLength(0);
    expect(await ctx.repo.getReceipt(doc.id)).toBeNull();
    expect(await ctx.repo.search('total')).toHaveLength(0);
  });

  it('FTS search returns documents by title and by OCR text', async () => {
    const a = await ctx.repo.createDocument({ title: 'Rent Agreement', pages: pagesOf(1) });
    const b = await ctx.repo.createDocument({ title: 'Untitled', pages: pagesOf(1) });
    await ctx.repo.setPageOcr(b.pages[0]!.id, 'Warranty valid until December 2027');

    const byTitle = await ctx.repo.search('rent');
    expect(byTitle.map((h) => h.document_id)).toEqual([a.id]);

    const byOcr = await ctx.repo.search('warranty');
    expect(byOcr.map((h) => h.document_id)).toEqual([b.id]);

    // prefix match: "warr" should still find it
    expect(await ctx.repo.search('warr')).toHaveLength(1);
  });

  it('setProcessedUri is non-destructive to the original', async () => {
    const doc = await ctx.repo.createDocument({ pages: pagesOf(1) });
    const page = doc.pages[0]!;
    await ctx.repo.setProcessedUri(page.id, 'file:///proc/edited.jpg');

    const loaded = await ctx.repo.getDocument(doc.id);
    expect(loaded?.pages[0]?.processed_uri).toBe('file:///proc/edited.jpg');
    expect(loaded?.pages[0]?.original_uri).toBe(page.original_uri);
  });

  it('a failed createDocument leaves no orphan rows (transaction rolls back)', async () => {
    // Force a failure mid-insert by making the second page violate a NOT NULL constraint.
    const bad = [
      { original_uri: 'file:///a.jpg', processed_uri: 'file:///a.jpg' },
      { original_uri: null as unknown as string, processed_uri: 'file:///b.jpg' },
    ];
    await expect(ctx.repo.createDocument({ pages: bad })).rejects.toThrow();

    const docs = await ctx.repo.listDocuments();
    expect(docs).toHaveLength(0);
    const pages = await ctx.db.all('SELECT * FROM pages');
    expect(pages).toHaveLength(0);
  });
});

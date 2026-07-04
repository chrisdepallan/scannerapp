import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getRepo } from './index';
import type { DocType, NewPageInput } from './types';

/**
 * TanStack Query hooks over the repository. Components use these — never the repo or
 * SQLite directly. All work is on-device and offline; no network is ever touched here.
 */
export const qk = {
  documents: (folderId?: string | null) => ['documents', folderId ?? 'all'] as const,
  document: (id: string) => ['document', id] as const,
  folders: ['folders'] as const,
  receipts: ['receipts'] as const,
  search: (q: string) => ['search', q] as const,
};

export function useDocuments(folderId?: string | null) {
  return useQuery({
    queryKey: qk.documents(folderId),
    queryFn: async () => (await getRepo()).listDocuments(folderId),
  });
}

export function useDocument(id: string) {
  return useQuery({
    queryKey: qk.document(id),
    queryFn: async () => (await getRepo()).getDocument(id),
  });
}

export function useFolders() {
  return useQuery({
    queryKey: qk.folders,
    queryFn: async () => (await getRepo()).listFolders(),
  });
}

export function useReceipts() {
  return useQuery({
    queryKey: qk.receipts,
    queryFn: async () => (await getRepo()).listReceipts(),
  });
}

/** Debounced search is the caller's job; this fires on whatever query it's given. */
export function useSearch(query: string) {
  return useQuery({
    queryKey: qk.search(query),
    queryFn: async () => (await getRepo()).search(query),
    enabled: query.trim().length > 0,
  });
}

export function useCreateDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      title?: string;
      docType?: DocType;
      folderId?: string | null;
      pages: NewPageInput[];
    }) => (await getRepo()).createDocument(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['documents'] });
    },
  });
}

export function useRenameDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: { id: string; title: string }) =>
      (await getRepo()).renameDocument(args.id, args.title),
    onSuccess: (_data, { id }) => {
      qc.invalidateQueries({ queryKey: qk.document(id) });
      qc.invalidateQueries({ queryKey: ['documents'] });
    },
  });
}

export function useDeleteDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await getRepo()).deleteDocument(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['documents'] });
      qc.invalidateQueries({ queryKey: qk.receipts });
    },
  });
}

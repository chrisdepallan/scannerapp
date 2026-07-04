import { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Link, router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDocuments, useFolders, useSearch } from '@/data/queries';
import type { Document, SearchHit } from '@/data/types';
import { radius, spacing, useTheme } from '@/theme';

export default function LibraryScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [folderId, setFolderId] = useState<string | undefined>(undefined);

  const folders = useFolders();
  const documents = useDocuments(folderId);
  const search = useSearch(query);
  const searching = query.trim().length > 0;

  const rows: (Document | SearchHit)[] = useMemo(() => {
    if (searching) return search.data ?? [];
    return documents.data ?? [];
  }, [searching, search.data, documents.data]);

  const empty = !searching && (documents.data?.length ?? 0) === 0;

  return (
    <View style={[styles.flex, { backgroundColor: theme.bg }]}>
      <Stack.Screen
        options={{
          title: 'Library',
          headerRight: () => (
            <Link href="/settings" asChild>
              <Pressable hitSlop={12}>
                <Text style={{ fontSize: 20 }}>⚙️</Text>
              </Pressable>
            </Link>
          ),
        }}
      />

      <View style={styles.searchWrap}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search titles and text"
          placeholderTextColor={theme.textMuted}
          style={[
            styles.search,
            { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border },
          ]}
          returnKeyType="search"
          autoCorrect={false}
        />
      </View>

      {!searching && folders.data && folders.data.length > 0 && (
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={[{ id: undefined, name: 'All' }, ...folders.data]}
          keyExtractor={(f) => f.id ?? 'all'}
          contentContainerStyle={styles.chipRow}
          renderItem={({ item }) => {
            const active = folderId === item.id;
            return (
              <Pressable
                onPress={() => setFolderId(item.id as string | undefined)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? theme.accent : theme.surface,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Text style={{ color: active ? theme.accentText : theme.text }}>{item.name}</Text>
              </Pressable>
            );
          }}
        />
      )}

      {empty ? (
        <View style={styles.emptyWrap}>
          <Text style={[styles.emptyLine, { color: theme.textMuted }]}>
            Nothing here yet. Tap scan to capture your first document.
          </Text>
        </View>
      ) : (
        <FlatList
          data={rows}
          key="grid-2col"
          numColumns={2}
          keyExtractor={(item) => ('document_id' in item ? item.document_id : item.id)}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={styles.gridContent}
          renderItem={({ item }) => <DocCard item={item} />}
        />
      )}

      <Pressable
        accessibilityLabel="Scan a document"
        onPress={() => router.push('/scan')}
        style={[styles.fab, { backgroundColor: theme.accent, bottom: insets.bottom + spacing.lg }]}
      >
        <Text style={[styles.fabText, { color: theme.accentText }]}>＋ Scan</Text>
      </Pressable>
    </View>
  );
}

function DocCard({ item }: { item: Document | SearchHit }) {
  const theme = useTheme();
  const id = 'document_id' in item ? item.document_id : item.id;
  const snippet = 'snippet' in item ? item.snippet : null;
  return (
    <Link href={{ pathname: '/document/[id]', params: { id } }} asChild>
      <Pressable style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={[styles.thumb, { backgroundColor: theme.surface }]}>
          <Text style={{ fontSize: 28 }}>📄</Text>
        </View>
        <Text numberOfLines={1} style={[styles.cardTitle, { color: theme.text }]}>
          {item.title}
        </Text>
        {snippet ? (
          <Text numberOfLines={2} style={[styles.snippet, { color: theme.textMuted }]}>
            {snippet}
          </Text>
        ) : null}
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  searchWrap: { paddingHorizontal: spacing.md, paddingTop: spacing.sm },
  search: {
    height: 44,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md,
    fontSize: 16,
  },
  chipRow: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  emptyLine: { fontSize: 16, textAlign: 'center', lineHeight: 24 },
  gridContent: { padding: spacing.md, paddingBottom: 120, gap: spacing.md },
  gridRow: { gap: spacing.md },
  card: {
    flex: 1,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.sm,
  },
  thumb: {
    height: 140,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  cardTitle: { fontSize: 15, fontWeight: '600' },
  snippet: { fontSize: 13, marginTop: 2 },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  fabText: { fontSize: 16, fontWeight: '700' },
});

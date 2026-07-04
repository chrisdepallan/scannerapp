import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useDeleteDocument, useDocument, useRenameDocument } from '@/data/queries';
import { prefs } from '@/data';
import { radius, spacing, useTheme } from '@/theme';

const { width } = Dimensions.get('window');

/**
 * Viewer (Phase 3+): page swiper, rename, and the export/share bar. Filters, re-crop and
 * PDF export are wired here as they land; OCR "Extract text" is gated behind Pro.
 */
export default function DocumentScreen() {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const doc = useDocument(id);
  const rename = useRenameDocument();
  const del = useDeleteDocument();
  const [index, setIndex] = useState(0);

  if (doc.isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.bg }]}>
        <ActivityIndicator color={theme.accent} />
      </View>
    );
  }

  if (!doc.data) {
    return (
      <View style={[styles.center, { backgroundColor: theme.bg }]}>
        <Text style={{ color: theme.textMuted }}>Document not found.</Text>
      </View>
    );
  }

  const document = doc.data;

  const promptRename = () => {
    Alert.prompt?.(
      'Rename',
      undefined,
      (text) => {
        if (text?.trim()) rename.mutate({ id, title: text.trim() });
      },
      undefined,
      document.title,
    );
  };

  const confirmDelete = () => {
    Alert.alert('Delete document?', 'This removes all its pages. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => del.mutate(id, { onSuccess: () => router.back() }),
      },
    ]);
  };

  const onExtractText = () => {
    if (!prefs.getIsPro()) {
      router.push('/paywall');
      return;
    }
    // Phase 4: run ML Kit OCR per page here, then store via repo.setPageOcr.
    Alert.alert('OCR', 'Text extraction runs here (Phase 4).');
  };

  return (
    <View style={[styles.flex, { backgroundColor: theme.bg }]}>
      <Stack.Screen
        options={{
          title: document.title,
          headerRight: () => (
            <Pressable onPress={promptRename} hitSlop={12}>
              <Text style={{ color: theme.accent, fontSize: 16 }}>Rename</Text>
            </Pressable>
          ),
        }}
      />

      <FlatList
        data={document.pages}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(p) => p.id}
        onMomentumScrollEnd={(e) =>
          setIndex(Math.round(e.nativeEvent.contentOffset.x / width))
        }
        renderItem={({ item }) => (
          <Image source={{ uri: item.processed_uri }} style={styles.page} contentFit="contain" />
        )}
      />

      <Text style={[styles.counter, { color: theme.textMuted }]}>
        Page {Math.min(index + 1, document.pages.length)} of {document.pages.length}
      </Text>

      <View style={[styles.bar, { borderTopColor: theme.border }]}>
        <BarBtn label="Export PDF" onPress={() => Alert.alert('Export', 'PDF export (Phase 3).')} theme={theme} />
        <BarBtn label="Extract text" onPress={onExtractText} theme={theme} />
        <BarBtn label="Delete" onPress={confirmDelete} theme={theme} danger />
      </View>
    </View>
  );
}

function BarBtn({
  label,
  onPress,
  theme,
  danger,
}: {
  label: string;
  onPress: () => void;
  theme: ReturnType<typeof useTheme>;
  danger?: boolean;
}) {
  return (
    <Pressable onPress={onPress} style={styles.barBtn}>
      <Text style={{ color: danger ? theme.danger : theme.accent, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  page: { width, height: '100%' },
  counter: { textAlign: 'center', paddingVertical: spacing.sm, fontSize: 13 },
  bar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  barBtn: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.sm },
});

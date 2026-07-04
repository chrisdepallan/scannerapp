import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import DocumentScanner from 'react-native-document-scanner-plugin';
import { useCreateDocument } from '@/data/queries';
import type { NewPageInput } from '@/data/types';
import { radius, spacing, useTheme } from '@/theme';

type Phase = 'idle' | 'scanning' | 'review' | 'saving';

/**
 * Capture flow (Phase 2). Launches the ML Kit / VisionKit scanner via the plugin, then a
 * review step (delete / reorder pages). Nothing is persisted until the user taps Save, so
 * a cancelled session leaves no orphan rows.
 */
export default function ScanScreen() {
  const theme = useTheme();
  const [phase, setPhase] = useState<Phase>('idle');
  const [pages, setPages] = useState<string[]>([]);
  const create = useCreateDocument();

  const launch = useCallback(async () => {
    try {
      setPhase('scanning');
      const { scannedImages } = await DocumentScanner.scanDocument({
        maxNumDocuments: 30,
      });
      if (!scannedImages || scannedImages.length === 0) {
        // Cancelled with nothing captured — back out cleanly.
        router.back();
        return;
      }
      setPages(scannedImages);
      setPhase('review');
    } catch (err) {
      console.warn('scan failed', err);
      Alert.alert('Scan failed', 'Could not start the scanner. Please try again.');
      router.back();
    }
  }, []);

  useEffect(() => {
    launch();
  }, [launch]);

  const removePage = (index: number) =>
    setPages((prev) => prev.filter((_, i) => i !== index));

  const movePage = (index: number, dir: -1 | 1) =>
    setPages((prev) => {
      const next = [...prev];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target]!, next[index]!];
      return next;
    });

  const save = async () => {
    if (pages.length === 0) return;
    setPhase('saving');
    // Phase 2: plugin output is already perspective-corrected. We store it as both the
    // original and processed uri; Phase 3 filters will write a new processed uri and keep
    // the original untouched. Thumbnail generation is a Phase 2 follow-up.
    const input: NewPageInput[] = pages.map((uri) => ({
      original_uri: uri,
      processed_uri: uri,
    }));
    try {
      await create.mutateAsync({ pages: input });
      router.back();
    } catch (err) {
      console.warn('save failed', err);
      // Likely low storage — surface it rather than silently dropping the scan.
      Alert.alert('Could not save', 'There may not be enough storage on the device.');
      setPhase('review');
    }
  };

  if (phase === 'idle' || phase === 'scanning' || phase === 'saving') {
    return (
      <View style={[styles.center, { backgroundColor: theme.bg }]}>
        <ActivityIndicator color={theme.accent} />
        <Text style={[styles.hint, { color: theme.textMuted }]}>
          {phase === 'saving' ? 'Saving…' : 'Opening scanner…'}
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.flex, { backgroundColor: theme.bg }]}>
      <FlatList
        data={pages}
        keyExtractor={(uri, i) => `${uri}-${i}`}
        contentContainerStyle={styles.list}
        renderItem={({ item, index }) => (
          <View style={[styles.pageRow, { borderColor: theme.border }]}>
            <Image source={{ uri: item }} style={styles.pageThumb} contentFit="cover" />
            <View style={styles.pageMeta}>
              <Text style={[styles.pageLabel, { color: theme.text }]}>Page {index + 1}</Text>
              <View style={styles.pageActions}>
                <SmallBtn label="↑" onPress={() => movePage(index, -1)} theme={theme} />
                <SmallBtn label="↓" onPress={() => movePage(index, 1)} theme={theme} />
                <SmallBtn
                  label="Delete"
                  onPress={() => removePage(index)}
                  theme={theme}
                  danger
                />
              </View>
            </View>
          </View>
        )}
      />
      <View style={[styles.footer, { borderTopColor: theme.border }]}>
        <SmallBtn label="Add pages" onPress={launch} theme={theme} />
        <Pressable
          onPress={save}
          disabled={pages.length === 0}
          style={[styles.saveBtn, { backgroundColor: theme.accent, opacity: pages.length ? 1 : 0.5 }]}
        >
          <Text style={[styles.saveText, { color: theme.accentText }]}>
            Save {pages.length} {pages.length === 1 ? 'page' : 'pages'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function SmallBtn({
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
    <Pressable
      onPress={onPress}
      style={[styles.smallBtn, { borderColor: danger ? theme.danger : theme.border }]}
    >
      <Text style={{ color: danger ? theme.danger : theme.text }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  hint: { fontSize: 15 },
  list: { padding: spacing.md, gap: spacing.md },
  pageRow: {
    flexDirection: 'row',
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: spacing.sm,
    gap: spacing.md,
  },
  pageThumb: { width: 72, height: 96, borderRadius: radius.sm },
  pageMeta: { flex: 1, justifyContent: 'space-between' },
  pageLabel: { fontSize: 15, fontWeight: '600' },
  pageActions: { flexDirection: 'row', gap: spacing.sm },
  smallBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  saveBtn: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderRadius: radius.md },
  saveText: { fontSize: 16, fontWeight: '700' },
});

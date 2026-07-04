import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import { prefs, type FilterId, type PdfQuality } from '@/data';
import { radius, spacing, useTheme } from '@/theme';

const FILTERS: { id: FilterId; label: string }[] = [
  { id: 'original', label: 'Original' },
  { id: 'bw', label: 'B&W Document' },
  { id: 'grayscale', label: 'Grayscale' },
  { id: 'contrast', label: 'High-contrast' },
];

const QUALITIES: { id: PdfQuality; label: string }[] = [
  { id: 'high', label: 'High' },
  { id: 'balanced', label: 'Balanced' },
  { id: 'compact', label: 'Compact' },
];

export default function SettingsScreen() {
  const theme = useTheme();
  const [filter, setFilter] = useState<FilterId>(prefs.getDefaultFilter());
  const [quality, setQuality] = useState<PdfQuality>(prefs.getPdfQuality());
  const [crash, setCrash] = useState(prefs.getCrashReporting());

  const chooseFilter = (id: FilterId) => {
    setFilter(id);
    prefs.setDefaultFilter(id);
  };
  const chooseQuality = (id: PdfQuality) => {
    setQuality(id);
    prefs.setPdfQuality(id);
  };
  const toggleCrash = (v: boolean) => {
    setCrash(v);
    prefs.setCrashReporting(v);
  };

  const deleteAll = () => {
    Alert.alert(
      'Delete everything?',
      'This permanently removes every document and receipt on this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete all',
          style: 'destructive',
          onPress: () => Alert.alert('Done', 'Delete-all is wired in Phase 7.'),
        },
      ],
    );
  };

  return (
    <ScrollView style={{ backgroundColor: theme.bg }} contentContainerStyle={styles.content}>
      <Group title="Default filter" theme={theme}>
        {FILTERS.map((f) => (
          <SelectRow
            key={f.id}
            label={f.label}
            selected={filter === f.id}
            onPress={() => chooseFilter(f.id)}
            theme={theme}
          />
        ))}
      </Group>

      <Group title="PDF quality" theme={theme}>
        {QUALITIES.map((q) => (
          <SelectRow
            key={q.id}
            label={q.label}
            selected={quality === q.id}
            onPress={() => chooseQuality(q.id)}
            theme={theme}
          />
        ))}
      </Group>

      <Group title="Privacy" theme={theme}>
        <View style={styles.switchRow}>
          <View style={styles.flex}>
            <Text style={[styles.rowLabel, { color: theme.text }]}>Crash reporting</Text>
            <Text style={[styles.rowSub, { color: theme.textMuted }]}>
              Off by default. Never includes scan content.
            </Text>
          </View>
          <Switch value={crash} onValueChange={toggleCrash} />
        </View>
        <LinkRow label="Privacy policy" onPress={() => router.push('/privacy')} theme={theme} />
        <LinkRow label="Open-source licenses" onPress={() => router.push('/licenses')} theme={theme} />
      </Group>

      <Group title="Danger zone" theme={theme}>
        <Pressable onPress={deleteAll} style={styles.destructive}>
          <Text style={{ color: theme.danger, fontWeight: '600' }}>Delete all documents</Text>
        </Pressable>
      </Group>

      <Text style={[styles.version, { color: theme.textMuted }]}>PaperKit 0.1.0 · Works offline</Text>
    </ScrollView>
  );
}

function Group({
  title,
  theme,
  children,
}: {
  title: string;
  theme: ReturnType<typeof useTheme>;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.group}>
      <Text style={[styles.groupTitle, { color: theme.textMuted }]}>{title}</Text>
      <View style={[styles.groupBody, { backgroundColor: theme.card, borderColor: theme.border }]}>
        {children}
      </View>
    </View>
  );
}

function SelectRow({
  label,
  selected,
  onPress,
  theme,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  theme: ReturnType<typeof useTheme>;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.row, { borderBottomColor: theme.border }]}>
      <Text style={[styles.rowLabel, { color: theme.text }]}>{label}</Text>
      {selected ? <Text style={{ color: theme.accent, fontSize: 16 }}>✓</Text> : null}
    </Pressable>
  );
}

function LinkRow({
  label,
  onPress,
  theme,
}: {
  label: string;
  onPress: () => void;
  theme: ReturnType<typeof useTheme>;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.row, { borderBottomColor: theme.border }]}>
      <Text style={[styles.rowLabel, { color: theme.text }]}>{label}</Text>
      <Text style={{ color: theme.textMuted }}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.md, gap: spacing.lg, paddingBottom: spacing.xl },
  group: { gap: spacing.sm },
  groupTitle: { fontSize: 13, textTransform: 'uppercase', letterSpacing: 0.5, paddingHorizontal: spacing.sm },
  groupBody: { borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  rowLabel: { fontSize: 16 },
  rowSub: { fontSize: 13, marginTop: 2 },
  destructive: { paddingHorizontal: spacing.md, paddingVertical: spacing.md },
  version: { textAlign: 'center', fontSize: 13, marginTop: spacing.md },
});

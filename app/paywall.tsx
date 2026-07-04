import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { prefs } from '@/data';
import { radius, spacing, useTheme } from '@/theme';

/**
 * Pro unlock (Phase 7). One-time purchase, single non-consumable `paperkit_pro`.
 * The "One-time purchase. Not a subscription." line is required verbatim by the plan.
 * Real Play Billing via react-native-iap is wired in Phase 7; the handlers below are the
 * seams for it (they flip the cached MMKV flag on success).
 */
const FREE = [
  'Unlimited scanning, cropping and filters',
  'Multi-page PDF export — no watermark, ever',
  'Up to 3 folders',
];

const PRO = [
  'OCR text extraction + full-text search',
  'Receipt mode with total/date/merchant capture',
  'Unlimited folders',
  'Batch export',
];

export default function PaywallScreen() {
  const theme = useTheme();
  const [busy, setBusy] = useState(false);

  const purchase = async () => {
    setBusy(true);
    try {
      // Phase 7: request the `paperkit_pro` product via react-native-iap, then on a
      // verified purchase cache it. For now this is the success seam.
      prefs.setIsPro(true);
      Alert.alert('Thanks!', 'PaperKit Pro is unlocked on this device.');
      router.back();
    } finally {
      setBusy(false);
    }
  };

  const restore = async () => {
    setBusy(true);
    try {
      // Phase 7: query past purchases and restore `paperkit_pro` if present.
      Alert.alert('Restore', 'Looking for previous purchases… (wired in Phase 7)');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: theme.bg }}
      contentContainerStyle={styles.content}
    >
      <Text style={[styles.title, { color: theme.text }]}>PaperKit Pro</Text>
      <Text style={[styles.subtitle, { color: theme.textMuted }]}>
        One-time purchase. Not a subscription.
      </Text>

      <Section title="Always free" items={FREE} theme={theme} muted />
      <Section title="Unlocks with Pro" items={PRO} theme={theme} />

      <Pressable
        onPress={purchase}
        disabled={busy}
        style={[styles.buy, { backgroundColor: theme.accent, opacity: busy ? 0.6 : 1 }]}
      >
        <Text style={[styles.buyText, { color: theme.accentText }]}>Unlock Pro</Text>
      </Pressable>

      <Pressable onPress={restore} disabled={busy} style={styles.restore}>
        <Text style={{ color: theme.accent, fontWeight: '600' }}>Restore purchases</Text>
      </Pressable>

      <Text style={[styles.fine, { color: theme.textMuted }]}>
        No account needed. Everything stays on your device.
      </Text>
    </ScrollView>
  );
}

function Section({
  title,
  items,
  theme,
  muted,
}: {
  title: string;
  items: string[];
  theme: ReturnType<typeof useTheme>;
  muted?: boolean;
}) {
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: muted ? theme.textMuted : theme.text }]}>
        {title}
      </Text>
      {items.map((it) => (
        <View key={it} style={styles.item}>
          <Text style={{ color: theme.accent, fontSize: 16 }}>✓</Text>
          <Text style={[styles.itemText, { color: theme.text }]}>{it}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md },
  title: { fontSize: 28, fontWeight: '800' },
  subtitle: { fontSize: 16, fontWeight: '600' },
  section: { marginTop: spacing.md, gap: spacing.sm },
  sectionTitle: { fontSize: 14, textTransform: 'uppercase', letterSpacing: 0.5 },
  item: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  itemText: { fontSize: 16, flex: 1, lineHeight: 22 },
  buy: { marginTop: spacing.lg, paddingVertical: spacing.md, borderRadius: radius.md, alignItems: 'center' },
  buyText: { fontSize: 18, fontWeight: '700' },
  restore: { alignItems: 'center', paddingVertical: spacing.md },
  fine: { fontSize: 13, textAlign: 'center' },
});

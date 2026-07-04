import { ScrollView, StyleSheet, Text } from 'react-native';
import { Stack } from 'expo-router';
import { spacing, useTheme } from '@/theme';

/**
 * Static privacy policy — shipped in-app (and mirrored at the hosted URL for the Play
 * listing). Kept deliberately short because the honest answer is short: nothing leaves
 * the device. Must stay consistent with the data-safety form (Phase 8).
 */
export default function PrivacyScreen() {
  const theme = useTheme();
  return (
    <ScrollView style={{ backgroundColor: theme.bg }} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Privacy' }} />
      <Text style={[styles.h1, { color: theme.text }]}>Privacy Policy</Text>
      <Text style={[styles.p, { color: theme.textMuted }]}>
        PaperKit does not collect any personal data. There are no accounts, no logins, and
        no analytics.
      </Text>
      <Text style={[styles.h2, { color: theme.text }]}>Where your documents live</Text>
      <Text style={[styles.p, { color: theme.textMuted }]}>
        Every scan, the extracted text, and all metadata are stored only on this device.
        Nothing is uploaded to any server. The app works fully in airplane mode.
      </Text>
      <Text style={[styles.h2, { color: theme.text }]}>Camera</Text>
      <Text style={[styles.p, { color: theme.textMuted }]}>
        The camera is used solely to capture documents you choose to scan. Images are never
        transmitted off the device.
      </Text>
      <Text style={[styles.h2, { color: theme.text }]}>Network use</Text>
      <Text style={[styles.p, { color: theme.textMuted }]}>
        The only network activity is the app store's purchase verification (for the
        one-time Pro unlock) and any share action you explicitly start. Optional crash
        reports, off by default, never include the content of your scans.
      </Text>
      <Text style={[styles.p, { color: theme.textMuted }]}>Last updated: 2026-07-04</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md },
  h1: { fontSize: 26, fontWeight: '800' },
  h2: { fontSize: 18, fontWeight: '700', marginTop: spacing.sm },
  p: { fontSize: 15, lineHeight: 22 },
});

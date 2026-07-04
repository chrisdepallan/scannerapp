import { ScrollView, StyleSheet, Text } from 'react-native';
import { Stack } from 'expo-router';
import { spacing, useTheme } from '@/theme';

/**
 * Open-source licenses. For release (Phase 8) this list is generated from the dependency
 * tree; for now it names the core libraries so the screen exists and links resolve.
 */
const LIBS = [
  'expo & expo-router — MIT',
  'react-native — MIT',
  'react-native-document-scanner-plugin — MIT',
  '@react-native-ml-kit/text-recognition — MIT',
  '@shopify/react-native-skia — MIT',
  'pdf-lib — MIT',
  'expo-sqlite — MIT',
  'react-native-mmkv — MIT',
  '@tanstack/react-query — MIT',
  'react-native-iap — MIT',
];

export default function LicensesScreen() {
  const theme = useTheme();
  return (
    <ScrollView style={{ backgroundColor: theme.bg }} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Licenses' }} />
      <Text style={[styles.p, { color: theme.textMuted }]}>
        PaperKit is built on open-source software:
      </Text>
      {LIBS.map((l) => (
        <Text key={l} style={[styles.lib, { color: theme.text }]}>
          • {l}
        </Text>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.xs },
  p: { fontSize: 15, marginBottom: spacing.sm },
  lib: { fontSize: 15, lineHeight: 22 },
});

import { useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, router } from 'expo-router';
import { useReceipts } from '@/data/queries';
import { prefs } from '@/data';
import type { Receipt } from '@/data/types';
import { radius, spacing, useTheme } from '@/theme';

/**
 * Receipts tab (Phase 5, Pro). Monthly total header + list. Gated: non-Pro users see the
 * upsell rather than a silent failure.
 */
export default function ReceiptsScreen() {
  const theme = useTheme();
  const isPro = prefs.getIsPro();
  const receipts = useReceipts();

  const monthlyTotal = useMemo(() => {
    const now = new Date();
    return (receipts.data ?? [])
      .filter((r) => inMonth(r.txn_date, now))
      .reduce((sum, r) => sum + (r.total_amount ?? 0), 0);
  }, [receipts.data]);

  if (!isPro) {
    return (
      <View style={[styles.center, { backgroundColor: theme.bg }]}>
        <Text style={[styles.upsellTitle, { color: theme.text }]}>Receipt tracking is Pro</Text>
        <Text style={[styles.upsellBody, { color: theme.textMuted }]}>
          Scan receipts, auto-extract totals, and see monthly spend.
        </Text>
        <Pressable
          onPress={() => router.push('/paywall')}
          style={[styles.cta, { backgroundColor: theme.accent }]}
        >
          <Text style={{ color: theme.accentText, fontWeight: '700' }}>See PaperKit Pro</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.flex, { backgroundColor: theme.bg }]}>
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <Text style={[styles.headerLabel, { color: theme.textMuted }]}>This month</Text>
        <Text style={[styles.headerTotal, { color: theme.text }]}>
          ₹{monthlyTotal.toFixed(2)}
        </Text>
      </View>
      <FlatList
        data={receipts.data ?? []}
        keyExtractor={(r) => r.document_id}
        ListEmptyComponent={
          <Text style={[styles.empty, { color: theme.textMuted }]}>
            No receipts yet. Scan one with the Receipt type.
          </Text>
        }
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <ReceiptRow receipt={item} theme={theme} />}
      />
    </View>
  );
}

function ReceiptRow({ receipt, theme }: { receipt: Receipt; theme: ReturnType<typeof useTheme> }) {
  return (
    <Link href={{ pathname: '/document/[id]', params: { id: receipt.document_id } }} asChild>
      <Pressable style={[styles.row, { borderColor: theme.border }]}>
        <View style={styles.flex}>
          <Text style={[styles.merchant, { color: theme.text }]}>
            {receipt.merchant ?? 'Unknown merchant'}
          </Text>
          <Text style={[styles.meta, { color: theme.textMuted }]}>
            {receipt.category ?? 'Uncategorized'}
            {receipt.txn_date ? ` · ${new Date(receipt.txn_date).toLocaleDateString()}` : ''}
          </Text>
        </View>
        <Text style={[styles.amount, { color: theme.text }]}>
          {receipt.currency} {(receipt.total_amount ?? 0).toFixed(2)}
        </Text>
      </Pressable>
    </Link>
  );
}

function inMonth(ts: number | null, ref: Date): boolean {
  if (!ts) return false;
  const d = new Date(ts);
  return d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth();
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.md },
  upsellTitle: { fontSize: 20, fontWeight: '700' },
  upsellBody: { fontSize: 15, textAlign: 'center', lineHeight: 22 },
  cta: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderRadius: radius.md, marginTop: spacing.sm },
  header: { padding: spacing.lg, borderBottomWidth: StyleSheet.hairlineWidth },
  headerLabel: { fontSize: 13, textTransform: 'uppercase', letterSpacing: 0.5 },
  headerTotal: { fontSize: 32, fontWeight: '800', marginTop: spacing.xs },
  list: { padding: spacing.md, gap: spacing.sm },
  empty: { textAlign: 'center', padding: spacing.xl },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
  },
  merchant: { fontSize: 16, fontWeight: '600' },
  meta: { fontSize: 13, marginTop: 2 },
  amount: { fontSize: 16, fontWeight: '700' },
});

import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';

import { TransactionRow } from '@/components/rows';
import { Icon } from '@/components/icons';
import {
  AppText,
  Button,
  Card,
  Chip,
  EmptyState,
  IconButton,
  Meter,
  Pill,
  Screen,
} from '@/components/ui';
import { copy } from '@/copy/id';
import { useStore } from '@/store/useStore';
import { fonts, radius, space, useTheme } from '@/theme';
import { formatDayShort, formatMonthLong, monthKeyOf, todayKey } from '@/lib/dates';
import { formatRupiah, formatTypingDigits, parseDigits } from '@/lib/money';
import { cardUsed, statementPreview } from '@/lib/finance';

export default function CardDetailScreen() {
  const theme = useTheme();
  const params = useLocalSearchParams<{ id?: string }>();
  const snapshot = useStore((state) => state.snapshot);
  const payCard = useStore((state) => state.payCard);
  const showToast = useStore((state) => state.showToast);

  const account = useMemo(
    () => snapshot.accounts.find((item) => item.id === params.id),
    [params.id, snapshot.accounts],
  );

  const today = todayKey();
  const month = monthKeyOf(today);
  const statement = useMemo(
    () => (account ? statementPreview(account, snapshot.transactions, month) : null),
    [account, month, snapshot.transactions],
  );

  const used = account ? cardUsed(account, snapshot.transactions) : 0;
  const sourceAccounts = snapshot.accounts.filter(
    (item) => item.archived === 0 && item.type !== 'credit' && item.id !== account?.id,
  );
  const [fromId, setFromId] = useState<string | null>(sourceAccounts[0]?.id ?? null);
  const [amountText, setAmountText] = useState('');
  const [paying, setPaying] = useState(false);

  const cardTransactions = useMemo(
    () =>
      snapshot.transactions
        .filter((tx) => tx.accountId === account?.id || tx.toAccountId === account?.id)
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 5),
    [account?.id, snapshot.transactions],
  );

  const categoryById = useMemo(
    () => new Map(snapshot.categories.map((category) => [category.id, category])),
    [snapshot.categories],
  );

  if (!account) {
    return (
      <Screen>
        <View style={{ padding: space.lg }}>
          <IconButton icon="close" onPress={() => router.back()} label={copy.common.close} />
          <EmptyState title="Kartu tidak ditemukan" body="Kartu ini sudah dihapus." />
        </View>
      </Screen>
    );
  }

  const limit = account.creditLimit ?? 0;
  const percentUsed = limit > 0 ? Math.round((used / limit) * 100) : 0;
  const payAmount = parseDigits(amountText) || statement?.amountDue || 0;

  return (
    <Screen>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: space.sm,
          paddingVertical: space.xs,
        }}
      >
        <IconButton icon="chevron-left" onPress={() => router.back()} label={copy.common.back} />
        <AppText variant="heading" numberOfLines={1} style={{ flex: 1, textAlign: 'center' }}>
          {account.name}
        </AppText>
        <IconButton
          icon="pencil"
          onPress={() => router.push({ pathname: '/dompet-form', params: { id: account.id } })}
          label="Ubah kartu"
        />
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: 140, gap: space.lg }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{
            borderRadius: 18,
            padding: 18,
            backgroundColor: account.color,
            minHeight: 150,
            justifyContent: 'space-between',
          }}
          accessibilityLabel={`Kartu ${account.name}`}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Icon name="card" size={26} color="#FFFFFF" />
            <AppText variant="caption" style={{ color: '#FFFFFFCC' }}>
              {copy.wallet.credit}
            </AppText>
          </View>
          <View>
            <AppText variant="caption" style={{ color: '#FFFFFFCC' }}>
              {formatMonthLong(month)}
            </AppText>
            <AppText variant="title" style={{ color: '#FFFFFF' }}>
              {account.name}
            </AppText>
          </View>
        </View>

        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <AppText variant="label" color={theme.textMuted}>
              {copy.wallet.remainingLimit}
            </AppText>
            <Pill label={`${percentUsed}% terpakai`} tone={percentUsed > 80 ? 'danger' : 'neutral'} />
          </View>
          <AppText variant="display" tabular style={{ marginTop: 4 }}>
            {formatRupiah(Math.max(0, limit - used))}
          </AppText>
          <View style={{ marginTop: 12 }}>
            <Meter
              value={used}
              max={limit || used || 1}
              color={percentUsed > 80 ? theme.danger : account.color}
              height={10}
              accessibilityLabel={`Pemakaian ${percentUsed} persen`}
            />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
            <AppText variant="caption" color={theme.textMuted}>
              {copy.wallet.used} {formatRupiah(used)}
            </AppText>
            <AppText variant="caption" color={theme.textMuted}>
              {copy.wallet.of} {formatRupiah(limit)}
            </AppText>
          </View>
        </Card>

        {statement ? (
          <Card>
            <AppText variant="label" color={theme.textMuted}>
              {copy.wallet.statement}
            </AppText>
            <AppText variant="title" tabular style={{ marginTop: 2 }}>
              {formatRupiah(statement.amountDue)}
            </AppText>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
              <AppText variant="caption" color={theme.textMuted}>
                Cetak {formatDayShort(statement.statementDate)}
              </AppText>
              <AppText variant="caption" color={theme.textMuted}>
                {copy.wallet.dueDate} {formatDayShort(statement.dueDate)}
              </AppText>
            </View>
            {statement.paid ? (
              <View style={{ marginTop: 10 }}>
                <Pill label="Tidak ada tagihan" tone="success" />
              </View>
            ) : null}
          </Card>
        ) : null}

        <Card>
          <AppText variant="heading" style={{ marginBottom: space.sm }}>
            {copy.wallet.pay}
          </AppText>
          <AppText variant="label" color={theme.textMuted} style={{ marginBottom: 6 }}>
            {copy.wallet.payAmount}
          </AppText>
          <TextInput
            value={amountText}
            onChangeText={(text) => setAmountText(formatTypingDigits(text))}
            placeholder={statement ? formatRupiah(statement.amountDue) : '0'}
            placeholderTextColor={theme.textMuted}
            keyboardType="number-pad"
            accessibilityLabel={copy.wallet.payAmount}
            style={{
              minHeight: 48,
              borderRadius: radius.control,
              borderWidth: 1,
              borderColor: theme.border,
              backgroundColor: theme.bg,
              paddingHorizontal: space.md,
              color: theme.text,
              fontFamily: fonts.semibold,
              fontSize: 17,
              marginBottom: space.md,
            }}
          />
          <AppText variant="label" color={theme.textMuted} style={{ marginBottom: 8 }}>
            {copy.wallet.payFrom}
          </AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {sourceAccounts.map((source) => (
              <Chip
                key={source.id}
                label={source.name}
                color={source.color}
                selected={fromId === source.id}
                onPress={() => setFromId(source.id)}
              />
            ))}
          </ScrollView>
          <Button
            label={copy.wallet.pay}
            onPress={() => {
              if (!fromId || payAmount <= 0) return;
              setPaying(true);
              void payCard(account.id, fromId, payAmount, today).then((ok) => {
                setPaying(false);
                if (ok) {
                  setAmountText('');
                  showToast({ message: copy.wallet.paidToast });
                }
              });
            }}
            loading={paying}
            disabled={!fromId || payAmount <= 0}
            style={{ marginTop: space.lg }}
          />
          <AppText variant="caption" color={theme.textMuted} style={{ marginTop: 8 }}>
            Pembayaran kartu dicatat sebagai transfer, bukan pengeluaran baru.
          </AppText>
        </Card>

        <View>
          <AppText variant="heading" style={{ marginBottom: space.sm }}>
            Transaksi kartu
          </AppText>
          {cardTransactions.length === 0 ? (
            <Card>
              <AppText variant="body" color={theme.textMuted}>
                {copy.wallet.noTx}
              </AppText>
            </Card>
          ) : (
            <Card style={{ paddingVertical: 4, paddingHorizontal: 4 }}>
              {cardTransactions.map((tx) => (
                <TransactionRow
                  key={tx.id}
                  tx={tx}
                  category={tx.categoryId ? categoryById.get(tx.categoryId) : undefined}
                  showDate
                  onPress={() => router.push({ pathname: '/transaksi-form', params: { id: tx.id } })}
                />
              ))}
            </Card>
          )}
        </View>

      </ScrollView>
    </Screen>
  );
}

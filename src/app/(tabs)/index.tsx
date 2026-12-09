import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { BillRow, TransactionRow } from '@/components/rows';
import { Icon } from '@/components/icons';
import {
  AppText,
  Button,
  Card,
  EmptyState,
  IconButton,
  Meter,
  Pill,
  Screen,
  ScreenTitle,
  SectionHeader,
  Sheet,
} from '@/components/ui';
import { copy, fill } from '@/copy/id';
import { useStore } from '@/store/useStore';
import { space, useTheme } from '@/theme';
import { daysLeftInMonth, formatDayLong, formatMonthLong, monthKeyOf, todayKey } from '@/lib/dates';
import { formatRupiah } from '@/lib/money';
import {
  computeSafeToSpend,
  discretionaryExpenses,
  monthTotals,
  reservedBillTotal,
  upcomingBills,
} from '@/lib/finance';

export default function TodayScreen() {
  const theme = useTheme();
  const snapshot = useStore((state) => state.snapshot);
  const status = useStore((state) => state.status);
  const [showWhy, setShowWhy] = useState(false);

  const today = todayKey();
  const month = monthKeyOf(today);
  const budget = snapshot.budgets.find((item) => item.month === month)?.amount ?? null;

  const safe = useMemo(
    () =>
      computeSafeToSpend({
        budget,
        transactions: snapshot.transactions,
        occurrences: snapshot.occurrences,
        bills: snapshot.bills,
        today,
      }),
    [budget, snapshot.bills, snapshot.occurrences, snapshot.transactions, today],
  );

  const totals = useMemo(
    () => monthTotals(snapshot.transactions, month, snapshot.occurrences, today),
    [month, snapshot.occurrences, snapshot.transactions, today],
  );

  const reserved = useMemo(
    () => reservedBillTotal(snapshot.occurrences, snapshot.bills, today),
    [snapshot.bills, snapshot.occurrences, today],
  );

  const bills = useMemo(
    () => upcomingBills(snapshot.bills, snapshot.occurrences, today, 3),
    [snapshot.bills, snapshot.occurrences, today],
  );

  const recent = useMemo(
    () =>
      [...snapshot.transactions]
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
        .slice(0, 5),
    [snapshot.transactions],
  );

  const categoryById = useMemo(
    () => new Map(snapshot.categories.map((category) => [category.id, category])),
    [snapshot.categories],
  );
  const accountById = useMemo(
    () => new Map(snapshot.accounts.map((account) => [account.id, account])),
    [snapshot.accounts],
  );

  const budgetUsed = budget ? Math.min(totals.expense, budget) : totals.expense;
  const monthLeft = budget ? Math.max(0, budget - totals.expense - reserved) : 0;

  const discretionary = useMemo(
    () =>
      discretionaryExpenses(
        snapshot.transactions.filter((tx) => tx.date.startsWith(month)),
        snapshot.occurrences,
        today,
      ),
    [month, snapshot.occurrences, snapshot.transactions, today],
  );
  const spentToday = discretionary
    .filter((tx) => tx.date === today)
    .reduce((total, tx) => total + tx.amount, 0);
  const spentBefore = discretionary
    .filter((tx) => tx.date < today)
    .reduce((total, tx) => total + tx.amount, 0);

  if (status === 'loading') {
    return (
      <Screen>
        <View style={styles.center}>
          <AppText variant="body" color={theme.textMuted}>
            {copy.common.loading}
          </AppText>
        </View>
      </Screen>
    );
  }

  if (status === 'error') {
    return (
      <Screen>
        <View style={styles.center}>
          <EmptyState
            icon="alert"
            title={copy.errors.loadTitle}
            body={copy.errors.loadBody}
            actionLabel={copy.common.retry}
            onAction={() => void useStore.getState().init()}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenTitle
        title={copy.today.title}
        subtitle={formatDayLong(today)}
        right={
          <View style={{ flexDirection: 'row', gap: 4 }}>
            <IconButton
              icon="settings"
              onPress={() => router.push('/pengaturan')}
              label="Pengaturan"
              filled
              size={44}
            />
          </View>
        }
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: 140, gap: space.lg }}
      >
        <Card style={{ padding: 20 }}>
          <AppText variant="label" color={theme.textMuted}>
            {copy.today.safeToSpend}
          </AppText>

          {budget === null || budget === 0 ? (
            <>
              <AppText variant="display" color={theme.textMuted} style={{ marginTop: 6 }}>
                {copy.today.noBudget}
              </AppText>
              <AppText variant="body" color={theme.textMuted} style={{ marginTop: 6 }}>
                {copy.today.noBudgetHint}
              </AppText>
              <Button
                label={copy.today.setBudget}
                onPress={() => router.push('/pengaturan')}
                style={{ marginTop: space.lg }}
              />
            </>
          ) : (
            <>
              <AppText
                variant="hero"
                tabular
                color={safe.isOver ? theme.danger : theme.text}
                style={{ marginTop: 4 }}
              >
                {formatRupiah(safe.amount)}
              </AppText>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
                <Pill
                  label={safe.isOver ? 'Lewat jatah' : `Jatah ${formatRupiah(safe.perDay)}`}
                  tone={safe.isOver ? 'danger' : 'success'}
                />
                <AppText variant="caption" color={theme.textMuted}>
                  hari ini
                </AppText>
              </View>

              {safe.isOver ? (
                <AppText variant="body" color={theme.danger} style={{ marginTop: 8 }}>
                  {fill(copy.today.overBudget, { amount: formatRupiah(Math.abs(safe.amount)) })}
                </AppText>
              ) : null}

              <Pressable
                onPress={() => setShowWhy(true)}
                accessibilityRole="button"
                accessibilityLabel={copy.today.why}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 14 }}
              >
                <AppText variant="label" color={theme.primary}>
                  {copy.today.why}
                </AppText>
                <Icon name="chevron-right" size={15} color={theme.primary} />
              </Pressable>
            </>
          )}
        </Card>

        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <AppText variant="label" color={theme.textMuted}>
              {copy.today.budgetUsed} · {formatMonthLong(month)}
            </AppText>
            <AppText variant="caption" color={theme.textMuted}>
              {budget ? `${Math.round((budgetUsed / budget) * 100)}%` : '—'}
            </AppText>
          </View>
          <AppText variant="title" tabular style={{ marginTop: 4 }}>
            {formatRupiah(totals.expense)}
          </AppText>
          <View style={{ marginTop: 12 }}>
            <Meter
              value={budgetUsed}
              max={budget ?? Math.max(totals.expense, 1)}
              color={budget && budgetUsed / budget > 0.9 ? theme.danger : theme.primary}
              height={10}
              accessibilityLabel={`Terpakai ${formatRupiah(totals.expense)} dari anggaran ${formatRupiah(budget ?? 0)}`}
            />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
            <AppText variant="caption" color={theme.textMuted}>
              Anggaran {formatRupiah(budget ?? 0)}
            </AppText>
            <AppText variant="caption" color={theme.textMuted}>
              Sisa {formatRupiah(monthLeft)}
            </AppText>
          </View>

          {reserved > 0 ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 }}>
              <Icon name="calendar" size={16} color={theme.textMuted} />
              <AppText variant="caption" color={theme.textMuted} style={{ flex: 1 }}>
                {formatRupiah(reserved)} disiapkan untuk tagihan
              </AppText>
            </View>
          ) : null}
        </Card>

        <View>
          <SectionHeader
            title={copy.today.upcomingBills}
            actionLabel={copy.common.seeAll}
            onAction={() => router.push('/tagihan')}
          />
          {bills.length === 0 ? (
            <Card>
              <AppText variant="body" color={theme.textMuted}>
                {copy.today.noBills}
              </AppText>
            </Card>
          ) : (
            <View>
              {bills.map((item) => (
                <BillRow
                  key={item.occurrence.id}
                  item={item}
                  onPress={() => router.push({ pathname: '/tagihan-form', params: { billId: item.bill.id } })}
                  onTogglePaid={() => {
                    void useStore
                      .getState()
                      .payBill(item.occurrence.id)
                      .then((ok) => {
                        if (ok) {
                          useStore.getState().showToast({
                            message: fill(copy.bills.paidToast, { name: item.bill.name }),
                            actionLabel: copy.common.undo,
                            onAction: () => {
                              void useStore.getState().unpayBill(item.occurrence.id);
                            },
                          });
                        }
                      });
                  }}
                />
              ))}
            </View>
          )}
        </View>

        <View>
          <SectionHeader
            title={copy.today.recent}
            actionLabel={copy.common.seeAll}
            onAction={() => router.push('/transaksi')}
          />
          <Card style={{ paddingVertical: 4, paddingHorizontal: 4 }}>
            {recent.length === 0 ? (
              <EmptyState
                title={copy.today.noTransactions}
                body={copy.tx.emptyBody}
                actionLabel={copy.today.addFirst}
                onAction={() => router.push('/transaksi-form')}
              />
            ) : (
              recent.map((tx, index) => (
                <View key={tx.id}>
                  {index > 0 ? <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: theme.border, marginLeft: 64 }} /> : null}
                  <TransactionRow
                    tx={tx}
                    category={tx.categoryId ? categoryById.get(tx.categoryId) : undefined}
                    account={accountById.get(tx.accountId)}
                    showDate
                    onPress={() => router.push({ pathname: '/transaksi-form', params: { id: tx.id } })}
                  />
                </View>
              ))
            )}
          </Card>
        </View>

        <AppText variant="caption" color={theme.textMuted} style={{ textAlign: 'center', marginTop: space.sm }}>
          Data disimpan di HP kamu. Tidak ada server.
        </AppText>
      </ScrollView>

      <Sheet visible={showWhy} onClose={() => setShowWhy(false)} title={copy.today.breakdownTitle}>
        <View style={{ gap: 2 }}>
          <WhyRow label="Anggaran bulan ini" value={formatRupiah(budget ?? 0)} />
          <WhyRow label="Terpakai sebelum hari ini" value={`− ${formatRupiah(spentBefore)}`} />
          <WhyRow label="Tagihan belum dibayar" value={`− ${formatRupiah(reserved)}`} />
          <WhyRow label="Hari tersisa" value={`${daysLeftInMonth(today)} hari`} />
          <View style={{ height: 1, backgroundColor: theme.border, marginVertical: 10 }} />
          <WhyRow label="Jatah per hari" value={formatRupiah(safe.perDay)} />
          <WhyRow label="Terpakai hari ini" value={`− ${formatRupiah(spentToday)}`} />
          <View style={{ height: 1, backgroundColor: theme.border, marginVertical: 10 }} />
          <WhyRow label={copy.today.safeToSpend} value={formatRupiah(safe.amount)} strong highlight={safe.isOver ? theme.danger : theme.primary} />
          <AppText variant="caption" color={theme.textMuted} style={{ marginTop: space.lg }}>
            {copy.today.formula}
          </AppText>
        </View>
      </Sheet>
    </Screen>
  );
}

function WhyRow({
  label,
  value,
  strong,
  highlight,
}: {
  label: string;
  value: string;
  strong?: boolean;
  highlight?: string;
}) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, gap: 12 }}>
      <AppText variant={strong ? 'heading' : 'body'} color={strong ? theme.text : theme.textMuted}>
        {label}
      </AppText>
      <AppText variant={strong ? 'heading' : 'amount'} tabular color={highlight ?? theme.text}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});

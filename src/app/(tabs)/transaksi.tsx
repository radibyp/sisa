import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, SectionList, StyleSheet, TextInput, View } from 'react-native';

import { CategoryBadge, TransactionRow } from '@/components/rows';
import { Icon } from '@/components/icons';
import {
  AppText,
  Card,
  Chip,
  EmptyState,
  IconButton,
  Meter,
  Pill,
  Screen,
  ScreenTitle,
  Sheet,
} from '@/components/ui';
import { copy, fill } from '@/copy/id';
import { useStore } from '@/store/useStore';
import { fonts, radius, space, useTheme } from '@/theme';
import { addMonths, formatDayShort, formatMonthLong, monthKeyOf, todayKey } from '@/lib/dates';
import { formatRupiah } from '@/lib/money';
import { categoryTotals, monthTotals } from '@/lib/finance';
import type { TransactionType } from '@/db/types';

type TypeFilter = 'all' | TransactionType;
type ViewMode = 'list' | 'stats';

export default function TransactionsScreen() {
  const theme = useTheme();
  const snapshot = useStore((state) => state.snapshot);
  const [month, setMonth] = useState(() => monthKeyOf(todayKey()));
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [accountId, setAccountId] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [view, setView] = useState<ViewMode>('list');
  const [filterOpen, setFilterOpen] = useState(false);

  const categoryById = useMemo(
    () => new Map(snapshot.categories.map((category) => [category.id, category])),
    [snapshot.categories],
  );
  const accountById = useMemo(
    () => new Map(snapshot.accounts.map((account) => [account.id, account])),
    [snapshot.accounts],
  );

  const monthTransactions = useMemo(
    () => snapshot.transactions.filter((tx) => tx.date.startsWith(month)),
    [month, snapshot.transactions],
  );

  const totals = useMemo(() => monthTotals(monthTransactions, month), [month, monthTransactions]);

  const previousTotals = useMemo(
    () => monthTotals(snapshot.transactions, addMonths(month, -1)),
    [month, snapshot.transactions],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return monthTransactions
      .filter((tx) => (typeFilter === 'all' ? true : tx.type === typeFilter))
      .filter((tx) => (accountId ? tx.accountId === accountId || tx.toAccountId === accountId : true))
      .filter((tx) => (categoryId ? tx.categoryId === categoryId : true))
      .filter((tx) => {
        if (!needle) return true;
        const category = tx.categoryId ? categoryById.get(tx.categoryId)?.name ?? '' : '';
        return `${tx.note} ${category}`.toLowerCase().includes(needle);
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [accountId, categoryById, categoryId, monthTransactions, query, typeFilter]);

  const sections = useMemo(() => {
    const groups = new Map<string, { total: number; data: typeof filtered }>();
    for (const tx of filtered) {
      const group = groups.get(tx.date) ?? { total: 0, data: [] };
      group.total += tx.type === 'expense' ? -tx.amount : tx.type === 'income' ? tx.amount : 0;
      group.data.push(tx);
      groups.set(tx.date, group);
    }
    return [...groups.entries()].map(([date, value]) => ({
      title: date,
      total: value.total,
      data: value.data,
    }));
  }, [filtered]);

  const stats = useMemo(() => {
    const totals_ = categoryTotals(monthTransactions, 'expense');
    const max = totals_[0]?.total ?? 0;
    return totals_.map((item) => ({
      ...item,
      category: item.categoryId ? categoryById.get(item.categoryId) : undefined,
      ratio: max > 0 ? item.total / max : 0,
    }));
  }, [categoryById, monthTransactions]);

  const filterCount = (accountId ? 1 : 0) + (categoryId ? 1 : 0);
  const difference =
    previousTotals.expense > 0
      ? Math.round(((totals.expense - previousTotals.expense) / previousTotals.expense) * 100)
      : 0;

  const header = (
    <View>
      <ScreenTitle
        title={copy.tx.title}
        subtitle={formatMonthLong(month)}
        right={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            <IconButton icon="chevron-left" onPress={() => setMonth(addMonths(month, -1))} label="Bulan sebelumnya" />
            <IconButton icon="chevron-right" onPress={() => setMonth(addMonths(month, 1))} label="Bulan berikutnya" />
          </View>
        }
      />

      <View style={{ paddingHorizontal: space.lg, gap: space.md, paddingBottom: space.md }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: theme.surface,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: theme.border,
            borderRadius: radius.control,
            paddingHorizontal: space.md,
            minHeight: 48,
            gap: 8,
          }}
        >
          <Icon name="search" size={18} color={theme.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={copy.tx.searchPlaceholder}
            placeholderTextColor={theme.textMuted}
            accessibilityLabel={copy.tx.searchPlaceholder}
            style={{ flex: 1, color: theme.text, fontFamily: fonts.medium, fontSize: 15, paddingVertical: 10 }}
          />
          {query.length > 0 ? (
            <Pressable onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel="Hapus pencarian" hitSlop={8}>
              <Icon name="close" size={17} color={theme.textMuted} />
            </Pressable>
          ) : null}
        </View>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip label={copy.common.all} selected={typeFilter === 'all'} onPress={() => setTypeFilter('all')} />
          <Chip label={copy.tx.expense} selected={typeFilter === 'expense'} onPress={() => setTypeFilter('expense')} />
          <Chip label={copy.tx.income} selected={typeFilter === 'income'} onPress={() => setTypeFilter('income')} />
          <Chip label={copy.tx.transfer} selected={typeFilter === 'transfer'} onPress={() => setTypeFilter('transfer')} />
        </View>

        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          {(['list', 'stats'] as ViewMode[]).map((mode) => (
            <Pressable
              key={mode}
              onPress={() => setView(mode)}
              accessibilityRole="tab"
              accessibilityState={{ selected: view === mode }}
              style={{
                flex: 1,
                minHeight: 40,
                borderRadius: radius.control,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: view === mode ? theme.primarySoft : 'transparent',
                borderWidth: 1,
                borderColor: view === mode ? theme.primary : theme.border,
              }}
            >
              <AppText variant="label" color={view === mode ? theme.primary : theme.textMuted}>
                {mode === 'list' ? copy.tx.list : copy.tx.stats}
              </AppText>
            </Pressable>
          ))}
          <Pressable
            onPress={() => setFilterOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Filter"
            style={{
              width: 44,
              height: 40,
              borderRadius: radius.control,
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 1,
              borderColor: filterCount > 0 ? theme.primary : theme.border,
              backgroundColor: filterCount > 0 ? theme.primarySoft : 'transparent',
              flexDirection: 'row',
              gap: 4,
            }}
          >
            <Icon name="filter" size={17} color={filterCount > 0 ? theme.primary : theme.text} />
            {filterCount > 0 ? (
              <AppText variant="caption" color={theme.primary}>
                {filterCount}
              </AppText>
            ) : null}
          </Pressable>
        </View>

        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <SummaryTile label="Masuk" value={formatRupiah(totals.income)} color={theme.success} />
          <SummaryTile label="Keluar" value={formatRupiah(totals.expense)} color={theme.text} />
        </View>
      </View>
    </View>
  );

  return (
    <Screen>
      <SectionList
        sections={view === 'list' ? sections : []}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <View>
            {header}
            {view === 'stats' ? (
              <View style={{ paddingHorizontal: space.lg, gap: space.md }}>
                <Card>
                  <AppText variant="label" color={theme.textMuted}>
                    {copy.tx.perCategory}
                  </AppText>
                  <AppText variant="title" tabular style={{ marginTop: 2 }}>
                    {formatRupiah(totals.expense)}
                  </AppText>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 }}>
                    <Pill
                      label={`${difference > 0 ? '↑' : difference < 0 ? '↓' : '='} ${Math.abs(difference)}%`}
                      tone={difference > 0 ? 'danger' : difference < 0 ? 'success' : 'neutral'}
                    />
                    <AppText variant="caption" color={theme.textMuted}>
                      {copy.tx.compare}
                    </AppText>
                  </View>
                </Card>

                {stats.length === 0 ? (
                  <Card>
                    <AppText variant="body" color={theme.textMuted}>
                      {copy.tx.noStats}
                    </AppText>
                  </Card>
                ) : (
                  stats.map((item) => (
                    <Pressable
                      key={item.categoryId ?? 'none'}
                      onPress={() => {
                        setCategoryId(item.categoryId);
                        setView('list');
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`${item.category?.name ?? 'Tanpa kategori'}, ${formatRupiah(item.total)}`}
                      style={{ gap: 6 }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        <CategoryBadge category={item.category} size={30} />
                        <AppText variant="heading" style={{ flex: 1, fontSize: 15 }} numberOfLines={1}>
                          {item.category?.name ?? 'Tanpa kategori'}
                        </AppText>
                        <AppText variant="amount" tabular>
                          {formatRupiah(item.total)}
                        </AppText>
                      </View>
                      <Meter
                        value={item.ratio * 100}
                        max={100}
                        color={item.category?.color ?? theme.primary}
                        height={8}
                        accessibilityLabel={`${item.category?.name ?? 'Tanpa kategori'} ${Math.round(item.ratio * 100)} persen`}
                      />
                      <AppText variant="caption" color={theme.textMuted}>
                        {totals.expense > 0 ? Math.round((item.total / totals.expense) * 100) : 0}% dari pengeluaran · {item.count} transaksi
                      </AppText>
                    </Pressable>
                  ))
                )}
              </View>
            ) : null}
          </View>
        }
        renderSectionHeader={({ section }) =>
          view === 'list' ? (
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                paddingHorizontal: space.lg,
                paddingTop: space.md,
                paddingBottom: space.sm,
                backgroundColor: theme.bg,
              }}
            >
              <AppText variant="label" color={theme.textMuted}>
                {formatDayShort(section.title)}
              </AppText>
              <AppText variant="label" tabular color={theme.textMuted}>
                {section.total === 0 ? '—' : `${section.total > 0 ? '+' : '−'}${formatRupiah(Math.abs(section.total))}`}
              </AppText>
            </View>
          ) : undefined
        }
        renderItem={({ item }) => (
          <View style={{ paddingHorizontal: space.lg }}>
            <TransactionRow
              tx={item}
              category={item.categoryId ? categoryById.get(item.categoryId) : undefined}
              account={accountById.get(item.accountId)}
              onPress={() => router.push({ pathname: '/transaksi-form', params: { id: item.id } })}
            />
          </View>
        )}
        ItemSeparatorComponent={() => (
          <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: theme.border, marginLeft: space.lg + 56 }} />
        )}
        ListEmptyComponent={
          view === 'list' ? (
            <View style={{ paddingHorizontal: space.lg }}>
              {monthTransactions.length === 0 ? (
                <EmptyState
                  icon="receipt"
                  title={copy.tx.emptyTitle}
                  body={copy.tx.emptyBody}
                  actionLabel={copy.tx.newTitle}
                  onAction={() => router.push('/transaksi-form')}
                />
              ) : (
                <EmptyState
                  icon="search"
                  title={copy.tx.noResult}
                  body={copy.tx.noResultBody}
                  actionLabel={copy.tx.reset}
                  onAction={() => {
                    setQuery('');
                    setTypeFilter('all');
                    setAccountId(null);
                    setCategoryId(null);
                  }}
                />
              )}
            </View>
          ) : undefined
        }
        contentContainerStyle={{ paddingBottom: 140 }}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
      />

      <Sheet
        visible={filterOpen}
        onClose={() => setFilterOpen(false)}
        title="Filter"
        footer={
          <Pressable
            onPress={() => {
              setAccountId(null);
              setCategoryId(null);
              setFilterOpen(false);
            }}
            accessibilityRole="button"
            style={{ paddingVertical: 14, alignItems: 'center' }}
          >
            <AppText variant="label" color={theme.primary}>
              {copy.tx.reset}
            </AppText>
          </Pressable>
        }
      >
        <AppText variant="label" color={theme.textMuted} style={{ marginBottom: 8 }}>
          {copy.tx.filterAccount}
        </AppText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 16 }}>
          <Chip label={copy.common.all} selected={!accountId} onPress={() => setAccountId(null)} />
          {snapshot.accounts
            .filter((account) => account.archived === 0)
            .map((account) => (
              <Chip
                key={account.id}
                label={account.name}
                selected={accountId === account.id}
                onPress={() => setAccountId(account.id)}
              />
            ))}
        </ScrollView>

        <AppText variant="label" color={theme.textMuted} style={{ marginBottom: 8 }}>
          {copy.tx.filterCategory}
        </AppText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          <Chip label={copy.common.all} selected={!categoryId} onPress={() => setCategoryId(null)} />
          {snapshot.categories
            .filter((category) => category.archived === 0 && category.kind === 'expense')
            .map((category) => (
              <Chip
                key={category.id}
                label={category.name}
                selected={categoryId === category.id}
                color={category.color}
                onPress={() => setCategoryId(category.id)}
              />
            ))}
        </ScrollView>
      </Sheet>
    </Screen>
  );
}

function SummaryTile({ label, value, color }: { label: string; value: string; color: string }) {
  const theme = useTheme();
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: theme.surface,
        borderRadius: radius.control,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: theme.border,
        padding: 12,
      }}
    >
      <AppText variant="caption" color={theme.textMuted}>
        {label}
      </AppText>
      <AppText variant="amount" tabular color={color} numberOfLines={1}>
        {value}
      </AppText>
    </View>
  );
}

export { fill };

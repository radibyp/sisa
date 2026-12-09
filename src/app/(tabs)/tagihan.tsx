import { router } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, View } from 'react-native';

import { BillRow } from '@/components/rows';
import {
  AppText,
  Card,
  EmptyState,
  IconButton,
  Meter,
  Pill,
  Screen,
  ScreenTitle,
} from '@/components/ui';
import { copy, fill } from '@/copy/id';
import { useStore } from '@/store/useStore';
import { space, useTheme } from '@/theme';
import { formatMonthLong, monthKeyOf, todayKey } from '@/lib/dates';
import { formatRupiah } from '@/lib/money';
import { BILL_GROUPS, billStatus, groupBills, type UpcomingBill } from '@/lib/finance';

export default function BillsScreen() {
  const theme = useTheme();
  const snapshot = useStore((state) => state.snapshot);
  const today = todayKey();
  const month = monthKeyOf(today);

  const items = useMemo<UpcomingBill[]>(() => {
    const billById = new Map(snapshot.bills.map((bill) => [bill.id, bill]));
    return snapshot.occurrences
      .filter((occurrence) => occurrence.month === month)
      .map((occurrence) => {
        const bill = billById.get(occurrence.billId);
        return bill ? { bill, occurrence, status: billStatus(occurrence, today) } : null;
      })
      .filter((item): item is UpcomingBill => item !== null)
      .sort((a, b) => a.occurrence.dueDate.localeCompare(b.occurrence.dueDate));
  }, [month, snapshot.bills, snapshot.occurrences, today]);

  const grouped = useMemo(() => groupBills(items), [items]);
  const total = items.reduce((sum, item) => sum + item.bill.amount, 0);
  const paid = grouped.paid.reduce((sum, item) => sum + item.bill.amount, 0);
  const left = total - paid;
  const percentPaid = total > 0 ? Math.round((paid / total) * 100) : 0;

  const toggle = (item: UpcomingBill) => {
    const store = useStore.getState();
    if (item.occurrence.paidAt) {
      void store.unpayBill(item.occurrence.id).then((ok) => {
        if (ok) store.showToast({ message: fill(copy.bills.unpaidToast, { name: item.bill.name }) });
      });
      return;
    }
    void store.payBill(item.occurrence.id).then((ok) => {
      if (!ok) return;
      store.showToast({
        message: fill(copy.bills.paidToast, { name: item.bill.name }),
        actionLabel: copy.common.undo,
        onAction: () => {
          void useStore.getState().unpayBill(item.occurrence.id);
        },
      });
    });
  };

  return (
    <Screen>
      <ScreenTitle
        title={copy.bills.title}
        subtitle={formatMonthLong(month)}
        right={<IconButton icon="plus" onPress={() => router.push('/tagihan-form')} label={copy.bills.add} filled />}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: 140, gap: space.lg }}
      >
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <AppText variant="label" color={theme.textMuted}>
              {copy.bills.leftToPay}
            </AppText>
            <Pill label={fill(copy.bills.percentPaid, { percent: percentPaid })} tone={percentPaid === 100 ? 'success' : 'neutral'} />
          </View>
          <AppText variant="display" tabular style={{ marginTop: 4 }}>
            {formatRupiah(left)}
          </AppText>
          <View style={{ marginTop: 12 }}>
            <Meter value={paid} max={total || 1} color={theme.success} height={10} accessibilityLabel={`${percentPaid} persen tagihan lunas`} />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
            <AppText variant="caption" color={theme.textMuted}>
              {copy.bills.total} {formatRupiah(total)}
            </AppText>
            <AppText variant="caption" color={theme.textMuted}>
              {copy.bills.paid} {formatRupiah(paid)}
            </AppText>
          </View>
        </Card>

        {items.length === 0 ? (
          <EmptyState
            icon="calendar"
            title={copy.bills.empty}
            body={copy.bills.emptyBody}
            actionLabel={copy.bills.add}
            onAction={() => router.push('/tagihan-form')}
          />
        ) : (
          BILL_GROUPS.map((group) => {
            const list = grouped[group.key];
            if (list.length === 0) return null;
            return (
              <View key={group.key}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: space.sm }}>
                  <AppText variant="heading">{group.title}</AppText>
                  <AppText variant="caption" color={theme.textMuted}>
                    {list.length}
                  </AppText>
                </View>
                {list.map((item) => (
                  <BillRow
                    key={item.occurrence.id}
                    item={item}
                    onPress={() => router.push({ pathname: '/tagihan-form', params: { billId: item.bill.id } })}
                    onTogglePaid={() => toggle(item)}
                  />
                ))}
              </View>
            );
          })
        )}

        {snapshot.bills.some((bill) => bill.active === 0) ? (
          <AppText variant="caption" color={theme.textMuted}>
            {snapshot.bills.filter((bill) => bill.active === 0).length} tagihan sedang dijeda.
          </AppText>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

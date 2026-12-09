import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Meter, Pill } from '@/components/ui';
import { Icon, type IconName } from '@/components/icons';
import { useTheme } from '@/theme';
import { formatRupiah } from '@/lib/money';
import { dueLabel, formatDayShort } from '@/lib/dates';
import { cardUsed, type UpcomingBill } from '@/lib/finance';
import type { Account, BillOccurrence, Category, Transaction } from '@/db/types';

export function CategoryBadge({ category, size = 40 }: { category?: Category; size?: number }) {
  const theme = useTheme();
  const label = (category?.name ?? 'Lain').slice(0, 1).toUpperCase();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: category?.color ?? theme.surfaceAlt,
        alignItems: 'center',
        justifyContent: 'center',
      }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <AppText
        variant="heading"
        style={{ color: '#FFFFFF', fontSize: size * 0.4 }}
      >
        {label}
      </AppText>
    </View>
  );
}

export function TransactionRow({
  tx,
  category,
  account,
  showDate,
  onPress,
}: {
  tx: Transaction;
  category?: Category;
  account?: Account;
  showDate?: boolean;
  onPress?: () => void;
}) {
  const theme = useTheme();
  const title =
    tx.note.trim().length > 0
      ? tx.note
      : tx.type === 'transfer'
        ? 'Transfer'
        : (category?.name ?? 'Tanpa kategori');
  const subtitle =
    tx.type === 'transfer' ? account?.name ?? '' : [category?.name, showDate ? formatDayShort(tx.date) : null].filter(Boolean).join(' · ');
  const sign = tx.type === 'expense' ? '−' : tx.type === 'income' ? '+' : '';
  const color =
    tx.type === 'income' ? theme.success : tx.type === 'transfer' ? theme.textMuted : theme.text;

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${title}, ${formatRupiah(tx.amount)}`}
      style={({ pressed }) => [
        styles.row,
        pressed && onPress ? { backgroundColor: theme.surfaceAlt } : null,
      ]}
    >
      <CategoryBadge category={category} />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <AppText variant="heading" numberOfLines={1} style={{ fontSize: 15 }}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" color={theme.textMuted} numberOfLines={1} style={{ marginTop: 2 }}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      <AppText variant="amount" tabular color={color}>
        {sign}
        {formatRupiah(tx.amount)}
      </AppText>
    </Pressable>
  );
}

export function BillRow({
  item,
  onPress,
  onTogglePaid,
}: {
  item: UpcomingBill;
  onPress: () => void;
  onTogglePaid: () => void;
}) {
  const theme = useTheme();
  const { bill, occurrence, status } = item;
  const paid = status === 'paid';
  const late = status === 'overdue';
  const iconName: IconName = paid ? 'check' : late ? 'alert' : 'clock';
  const tone = paid ? 'success' : late ? 'danger' : status === 'soon' ? 'accent' : 'neutral';
  const statusColor = paid
    ? theme.success
    : late
      ? theme.danger
      : status === 'soon'
        ? theme.mode === 'light'
          ? '#8A6500'
          : theme.accent
        : theme.textMuted;

  return (
    <View
      style={[
        styles.row,
        {
          backgroundColor: theme.surface,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: theme.border,
          borderRadius: 14,
          marginBottom: 8,
          opacity: paid ? 0.75 : 1,
        },
      ]}
    >
      <Pressable
        onPress={onTogglePaid}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: paid }}
        accessibilityLabel={paid ? `Batalkan lunas ${bill.name}` : `Tandai lunas ${bill.name}`}
        hitSlop={6}
        style={({ pressed }) => ({
          width: 40,
          height: 40,
          borderRadius: 12,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: paid ? theme.successSoft : theme.surfaceAlt,
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <Icon name={iconName} size={19} color={paid ? theme.success : statusColor} />
      </Pressable>

      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${bill.name}, ${formatRupiah(bill.amount)}, ${paid ? 'lunas' : dueLabel(occurrence.dueDate, todayIso())}`}
        style={{ flex: 1, marginLeft: 12, paddingVertical: 4 }}
      >
        <AppText variant="heading" numberOfLines={1} style={{ fontSize: 15 }}>
          {bill.name}
        </AppText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
          <Pill label={paid ? 'Lunas' : dueLabel(occurrence.dueDate, todayIso())} tone={tone} />
          <AppText variant="caption" color={theme.textMuted}>
            {formatDayShort(occurrence.dueDate)}
          </AppText>
        </View>
      </Pressable>

      <AppText variant="amount" tabular color={paid ? theme.textMuted : theme.text}>
        {formatRupiah(bill.amount)}
      </AppText>
    </View>
  );
}

function todayIso(): string {
  const now = new Date();
  const pad = (value: number) => (value < 10 ? `0${value}` : String(value));
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function AccountRow({
  account,
  balance,
  onPress,
}: {
  account: Account;
  balance: number;
  onPress: () => void;
}) {
  const theme = useTheme();
  const icons: Record<Account['type'], IconName> = {
    cash: 'coins',
    bank: 'bank',
    ewallet: 'phone',
    credit: 'card',
  };
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${account.name}, ${formatRupiah(balance)}`}
      style={({ pressed }) => [styles.row, pressed ? { backgroundColor: theme.surfaceAlt } : null]}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 12,
          backgroundColor: `${account.color}22`,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name={icons[account.type]} size={20} color={account.color} />
      </View>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <AppText variant="heading" numberOfLines={1} style={{ fontSize: 15 }}>
          {account.name}
        </AppText>
        <AppText variant="caption" color={theme.textMuted} style={{ marginTop: 2 }}>
          {account.type === 'credit' ? 'Kartu kredit' : account.type === 'bank' ? 'Bank' : account.type === 'cash' ? 'Tunai' : 'E-wallet'}
          {account.archived === 1 ? ' · Diarsipkan' : ''}
        </AppText>
      </View>
      <AppText variant="amount" tabular color={account.type === 'credit' ? theme.danger : theme.text}>
        {formatRupiah(balance)}
      </AppText>
    </Pressable>
  );
}

export function CreditCardRow({
  account,
  used,
  onPress,
}: {
  account: Account;
  used: number;
  onPress: () => void;
}) {
  const theme = useTheme();
  const limit = account.creditLimit ?? 0;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${account.name}, terpakai ${formatRupiah(used)} dari limit ${formatRupiah(limit)}`}
      style={({ pressed }) => ({
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        backgroundColor: theme.surface,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: theme.border,
        opacity: pressed ? 0.9 : 1,
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 }}>
        <Icon name="card" size={20} color={account.color} />
        <AppText variant="heading" style={{ flex: 1 }} numberOfLines={1}>
          {account.name}
        </AppText>
        <AppText variant="caption" color={theme.textMuted}>
          {limit > 0 ? `${Math.round((used / limit) * 100)}% limit` : 'Tanpa limit'}
        </AppText>
      </View>
      <Meter
        value={used}
        max={limit || used || 1}
        color={used / (limit || 1) > 0.8 ? theme.danger : account.color}
        accessibilityLabel="Pemakaian limit kartu"
      />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
        <AppText variant="caption" color={theme.textMuted}>
          Terpakai {formatRupiah(used)}
        </AppText>
        <AppText variant="caption" color={theme.textMuted}>
          Sisa {formatRupiah(Math.max(0, limit - used))}
        </AppText>
      </View>
    </Pressable>
  );
}

export { cardUsed };

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
});

export type { BillOccurrence, Transaction };

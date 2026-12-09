import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { CategoryBadge } from '@/components/rows';
import {
  AppText,
  Button,
  Chip,
  ConfirmSheet,
  IconButton,
  NumberPad,
  Screen,
} from '@/components/ui';
import { copy } from '@/copy/id';
import { useStore } from '@/store/useStore';
import { fonts, radius, space, useTheme } from '@/theme';
import { addDays, formatDayLong, todayKey } from '@/lib/dates';
import { formatRupiah, parseDigits } from '@/lib/money';
import { transactionSchema, type TransactionFormValues } from '@/lib/forms';
import type { TransactionType } from '@/db/types';

export default function TransactionFormScreen() {
  const theme = useTheme();
  const params = useLocalSearchParams<{ id?: string; type?: string }>();
  const snapshot = useStore((state) => state.snapshot);
  const addTransaction = useStore((state) => state.addTransaction);
  const updateTransaction = useStore((state) => state.updateTransaction);
  const deleteTransaction = useStore((state) => state.deleteTransaction);
  const showToast = useStore((state) => state.showToast);

  const editing = useMemo(
    () => snapshot.transactions.find((tx) => tx.id === params.id),
    [params.id, snapshot.transactions],
  );

  const activeAccounts = useMemo(
    () => snapshot.accounts.filter((account) => account.archived === 0),
    [snapshot.accounts],
  );

  const defaultAccount =
    editing?.accountId ?? snapshot.settings.lastAccountId ?? activeAccounts[0]?.id ?? '';
  const defaultType: TransactionType =
    editing?.type ?? (params.type === 'income' ? 'income' : params.type === 'transfer' ? 'transfer' : 'expense');
  const defaultCategory =
    editing?.categoryId ??
    (snapshot.settings.lastCategoryId && snapshot.categories.some((c) => c.id === snapshot.settings.lastCategoryId)
      ? snapshot.settings.lastCategoryId
      : null);

  const { control, handleSubmit, setValue, watch, formState } = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      type: defaultType,
      amount: editing?.amount ?? 0,
      date: editing?.date ?? todayKey(),
      accountId: defaultAccount,
      toAccountId: editing?.toAccountId ?? null,
      categoryId: defaultCategory,
      note: editing?.note ?? '',
    },
  });

  const [digits, setDigits] = useState(editing ? String(editing.amount) : '');
  const [showDelete, setShowDelete] = useState(false);
  const [saving, setSaving] = useState(false);

  const type = watch('type');
  const accountId = watch('accountId');
  const toAccountId = watch('toAccountId');
  const categoryId = watch('categoryId');
  const date = watch('date');

  const categories = useMemo(
    () =>
      snapshot.categories.filter(
        (category) => category.kind === (type === 'income' ? 'income' : 'expense') && category.archived === 0,
      ),
    [snapshot.categories, type],
  );

  // The sheet can open before the store has loaded, so fill the defaults late.
  useEffect(() => {
    if (!accountId && activeAccounts[0]) setValue('accountId', activeAccounts[0].id);
  }, [accountId, activeAccounts, setValue]);

  useEffect(() => {
    if (type === 'transfer') return;
    if (categoryId && categories.some((category) => category.id === categoryId)) return;
    if (categories[0]) setValue('categoryId', categories[0].id);
  }, [categories, categoryId, setValue, type]);

  const pushDigit = (digit: string) => {
    const next = `${digits}${digit}`.slice(0, 12);
    setDigits(next);
    setValue('amount', parseDigits(next), { shouldValidate: false });
  };

  const backspace = () => {
    const next = digits.slice(0, -1);
    setDigits(next);
    setValue('amount', parseDigits(next), { shouldValidate: false });
  };

  const submit = handleSubmit(async (values) => {
    setSaving(true);
    if (editing) {
      const ok = await updateTransaction(editing.id, {
        type: values.type,
        amount: values.amount,
        date: values.date,
        accountId: values.accountId,
        toAccountId: values.toAccountId,
        categoryId: values.categoryId,
        note: values.note,
      });
      setSaving(false);
      if (ok) {
        showToast({ message: copy.toast.txSaved });
        router.back();
      }
      return;
    }
    const id = await addTransaction({
      type: values.type,
      amount: values.amount,
      date: values.date,
      accountId: values.accountId,
      toAccountId: values.toAccountId,
      categoryId: values.categoryId,
      note: values.note,
    });
    setSaving(false);
    if (id) {
      showToast({ message: copy.toast.txSaved });
      router.back();
    }
  });

  const amountValue = parseDigits(digits);
  const amountError = formState.errors.amount?.message;

  return (
    <Screen>
      <View style={styles.topBar}>
        <IconButton icon="close" onPress={() => router.back()} label={copy.common.cancel} />
        <AppText variant="heading">{editing ? copy.tx.editTitle : copy.tx.newTitle}</AppText>
        <Pressable onPress={() => void submit()} accessibilityRole="button" accessibilityLabel={copy.tx.save} hitSlop={8}>
          <AppText variant="heading" color={theme.primary}>
            {copy.tx.save}
          </AppText>
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={8}
      >
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: 160, gap: space.lg }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(['expense', 'income', 'transfer'] as TransactionType[]).map((option) => (
              <Pressable
                key={option}
                onPress={() => {
                  setValue('type', option, { shouldValidate: false });
                  if (option === 'transfer') setValue('categoryId', null);
                }}
                accessibilityRole="tab"
                accessibilityState={{ selected: type === option }}
                style={{
                  flex: 1,
                  minHeight: 40,
                  borderRadius: radius.pill,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: type === option ? theme.primary : theme.surface,
                  borderWidth: 1,
                  borderColor: type === option ? theme.primary : theme.border,
                }}
              >
                <AppText variant="label" color={type === option ? theme.onPrimary : theme.text}>
                  {option === 'expense' ? copy.tx.expense : option === 'income' ? copy.tx.income : copy.tx.transfer}
                </AppText>
              </Pressable>
            ))}
          </View>

          <View style={{ alignItems: 'center', paddingVertical: space.sm }}>
            <AppText variant="caption" color={theme.textMuted}>
              {copy.tx.amount}
            </AppText>
            <AppText
              variant="hero"
              tabular
              color={amountValue > 0 ? theme.text : theme.textMuted}
              style={{ fontSize: 38 }}
            >
              {amountValue > 0 ? formatRupiah(amountValue) : 'Rp0'}
            </AppText>
            {amountError ? (
              <AppText variant="caption" color={theme.danger}>
                {amountError}
              </AppText>
            ) : null}
          </View>

          <NumberPad onDigit={pushDigit} onBackspace={backspace} onClear={() => {
            setDigits('');
            setValue('amount', 0);
          }} />

          {type !== 'transfer' ? (
            <View>
              <AppText variant="label" color={theme.textMuted} style={{ marginBottom: 8 }}>
                {copy.tx.category}
              </AppText>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {categories.map((category) => (
                  <Pressable
                    key={category.id}
                    onPress={() => setValue('categoryId', category.id, { shouldValidate: false })}
                    accessibilityRole="button"
                    accessibilityState={{ selected: categoryId === category.id }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                      minHeight: 40,
                      paddingHorizontal: 12,
                      borderRadius: radius.pill,
                      borderWidth: 1,
                      borderColor: categoryId === category.id ? category.color : theme.border,
                      backgroundColor: categoryId === category.id ? `${category.color}22` : theme.surface,
                    }}
                  >
                    <CategoryBadge category={category} size={20} />
                    <AppText variant="label">{category.name}</AppText>
                  </Pressable>
                ))}
              </ScrollView>
              {formState.errors.categoryId?.message ? (
                <AppText variant="caption" color={theme.danger} style={{ marginTop: 6 }}>
                  {formState.errors.categoryId.message}
                </AppText>
              ) : null}
            </View>
          ) : null}

          <View>
            <AppText variant="label" color={theme.textMuted} style={{ marginBottom: 8 }}>
              {type === 'transfer' ? copy.tx.account : copy.tx.account}
            </AppText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {activeAccounts.map((account) => (
                <Chip
                  key={account.id}
                  label={account.name}
                  selected={accountId === account.id}
                  color={account.color}
                  onPress={() => setValue('accountId', account.id, { shouldValidate: false })}
                />
              ))}
            </ScrollView>
            {formState.errors.accountId?.message ? (
              <AppText variant="caption" color={theme.danger} style={{ marginTop: 6 }}>
                {formState.errors.accountId.message}
              </AppText>
            ) : null}
          </View>

          {type === 'transfer' ? (
            <View>
              <AppText variant="label" color={theme.textMuted} style={{ marginBottom: 8 }}>
                {copy.tx.toAccount}
              </AppText>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {activeAccounts.map((account) => (
                  <Chip
                    key={account.id}
                    label={account.name}
                    selected={toAccountId === account.id}
                    color={account.color}
                    onPress={() => setValue('toAccountId', account.id, { shouldValidate: false })}
                  />
                ))}
              </ScrollView>
              {formState.errors.toAccountId?.message ? (
                <AppText variant="caption" color={theme.danger} style={{ marginTop: 6 }}>
                  {formState.errors.toAccountId.message}
                </AppText>
              ) : null}
            </View>
          ) : null}

          <View>
            <AppText variant="label" color={theme.textMuted} style={{ marginBottom: 8 }}>
              {copy.tx.date}
            </AppText>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: theme.surface,
                borderRadius: radius.control,
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: theme.border,
                paddingHorizontal: 4,
              }}
            >
              <IconButton
                icon="chevron-left"
                onPress={() => setValue('date', addDays(date, -1))}
                label="Hari sebelumnya"
              />
              <AppText variant="heading" style={{ flex: 1, textAlign: 'center' }}>
                {formatDayLong(date)}
              </AppText>
              <IconButton icon="chevron-right" onPress={() => setValue('date', addDays(date, 1))} label="Hari berikutnya" />
            </View>
          </View>

          <View>
            <AppText variant="label" color={theme.textMuted} style={{ marginBottom: 8 }}>
              {copy.tx.note}
            </AppText>
            <Controller
              control={control}
              name="note"
              render={({ field }) => (
                <TextInput
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  placeholder={copy.tx.notePlaceholder}
                  placeholderTextColor={theme.textMuted}
                  accessibilityLabel={copy.tx.note}
                  style={{
                    minHeight: 48,
                    borderRadius: radius.control,
                    borderWidth: 1,
                    borderColor: theme.border,
                    backgroundColor: theme.surface,
                    paddingHorizontal: space.md,
                    color: theme.text,
                    fontFamily: fonts.medium,
                    fontSize: 15,
                  }}
                />
              )}
            />
          </View>

          <Button label={copy.tx.save} onPress={() => void submit()} loading={saving} />

          {editing ? (
            <Button label={copy.common.delete} variant="danger" onPress={() => setShowDelete(true)} />
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>

      {activeAccounts.length === 0 ? (
        <View style={{ paddingHorizontal: space.lg }}>
          <AppText variant="caption" color={theme.danger}>
            {copy.bills.noAccount}
          </AppText>
        </View>
      ) : null}

      <ConfirmSheet
        visible={showDelete}
        title={copy.tx.deleteTitle}
        body={copy.tx.deleteBody}
        confirmLabel={copy.common.delete}
        destructive
        onClose={() => setShowDelete(false)}
        onConfirm={() => {
          setShowDelete(false);
          if (!editing) return;
          void deleteTransaction(editing.id).then((ok) => {
            if (!ok) return;
            showToast({ message: copy.toast.txDeleted });
            router.back();
          });
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
  },
});

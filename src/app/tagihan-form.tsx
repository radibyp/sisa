import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { AppText, Button, Chip, ConfirmSheet, IconButton, Screen } from '@/components/ui';
import { copy } from '@/copy/id';
import { useStore } from '@/store/useStore';
import { fonts, radius, space, useTheme } from '@/theme';
import { formatRupiah, formatTypingDigits, parseDigits } from '@/lib/money';
import { billSchema, type BillFormValues } from '@/lib/forms';

export default function BillFormScreen() {
  const theme = useTheme();
  const params = useLocalSearchParams<{ billId?: string }>();
  const snapshot = useStore((state) => state.snapshot);
  const addBill = useStore((state) => state.addBill);
  const updateBill = useStore((state) => state.updateBill);
  const deleteBill = useStore((state) => state.deleteBill);
  const toggleBillActive = useStore((state) => state.toggleBillActive);
  const showToast = useStore((state) => state.showToast);

  const editing = useMemo(
    () => snapshot.bills.find((bill) => bill.id === params.billId),
    [params.billId, snapshot.bills],
  );

  const accounts = snapshot.accounts.filter((account) => account.archived === 0);
  const categories = snapshot.categories.filter((category) => category.kind === 'expense' && category.archived === 0);

  const { control, handleSubmit, setValue, watch, formState } = useForm<BillFormValues>({
    resolver: zodResolver(billSchema),
    defaultValues: {
      name: editing?.name ?? '',
      amount: editing?.amount ?? 0,
      dueDay: editing?.dueDay ?? 1,
      categoryId: editing?.categoryId ?? snapshot.categories.find((c) => c.id === 'cat-tagihan')?.id ?? categories[0]?.id ?? '',
      accountId: editing?.accountId ?? snapshot.settings.lastAccountId ?? accounts[0]?.id ?? '',
    },
  });

  const [amountText, setAmountText] = useState(editing ? formatTypingDigits(String(editing.amount)) : '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, setSaving] = useState(false);

  const amount = watch('amount');
  const dueDay = watch('dueDay');
  const categoryId = watch('categoryId');
  const accountId = watch('accountId');

  useEffect(() => {
    if (editing) setAmountText(formatTypingDigits(String(editing.amount)));
  }, [editing]);

  // The screen can mount before the store finishes loading.
  useEffect(() => {
    if (!accountId && accounts[0]) setValue('accountId', accounts[0].id);
  }, [accountId, accounts, setValue]);

  useEffect(() => {
    if (!categoryId && categories[0]) setValue('categoryId', categories[0].id);
  }, [categories, categoryId, setValue]);

  const submit = handleSubmit(async (values) => {
    setSaving(true);
    const ok = editing ? await updateBill(editing.id, values) : await addBill(values);
    setSaving(false);
    if (ok) {
      showToast({ message: copy.toast.billSaved });
      router.back();
    }
  });

  return (
    <Screen>
      <View style={styles.topBar}>
        <IconButton icon="close" onPress={() => router.back()} label={copy.common.cancel} />
        <AppText variant="heading">{editing ? copy.bills.editTitle : copy.bills.newTitle}</AppText>
        <Pressable onPress={() => void submit()} accessibilityRole="button" accessibilityLabel={copy.common.save} hitSlop={8}>
          <AppText variant="heading" color={theme.primary}>
            {copy.common.save}
          </AppText>
        </Pressable>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={{ padding: space.lg, paddingBottom: 160, gap: space.lg }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={{ alignItems: 'center', paddingVertical: space.sm }}>
            <AppText variant="caption" color={theme.textMuted}>
              {copy.tx.amount}
            </AppText>
            <AppText variant="hero" tabular style={{ fontSize: 34 }}>
              {formatRupiah(amount)}
            </AppText>
            {formState.errors.amount?.message ? (
              <AppText variant="caption" color={theme.danger}>
                {formState.errors.amount.message}
              </AppText>
            ) : null}
          </View>

          <View>
            <AppText variant="label" color={theme.textMuted} style={{ marginBottom: 6 }}>
              {copy.bills.name}
            </AppText>
            <Controller
              control={control}
              name="name"
              render={({ field }) => (
                <TextInput
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  placeholder={copy.bills.namePlaceholder}
                  placeholderTextColor={theme.textMuted}
                  accessibilityLabel={copy.bills.name}
                  style={{
                    minHeight: 48,
                    borderRadius: radius.control,
                    borderWidth: 1,
                    borderColor: formState.errors.name ? theme.danger : theme.border,
                    backgroundColor: theme.surface,
                    paddingHorizontal: space.md,
                    color: theme.text,
                    fontFamily: fonts.medium,
                    fontSize: 15,
                  }}
                />
              )}
            />
            {formState.errors.name?.message ? (
              <AppText variant="caption" color={theme.danger} style={{ marginTop: 4 }}>
                {formState.errors.name.message}
              </AppText>
            ) : null}
          </View>

          <View>
            <AppText variant="label" color={theme.textMuted} style={{ marginBottom: 6 }}>
              {copy.tx.amount}
            </AppText>
            <TextInput
              value={amountText}
              onChangeText={(text) => {
                setAmountText(formatTypingDigits(text));
                setValue('amount', parseDigits(text), { shouldValidate: false });
              }}
              keyboardType="number-pad"
              placeholder="0"
              placeholderTextColor={theme.textMuted}
              accessibilityLabel={copy.tx.amount}
              style={{
                minHeight: 48,
                borderRadius: radius.control,
                borderWidth: 1,
                borderColor: formState.errors.amount ? theme.danger : theme.border,
                backgroundColor: theme.surface,
                paddingHorizontal: space.md,
                color: theme.text,
                fontFamily: fonts.semibold,
                fontSize: 18,
              }}
            />
          </View>

          <View>
            <AppText variant="label" color={theme.textMuted} style={{ marginBottom: 8 }}>
              {copy.bills.dueDay}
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
              <IconButton icon="chevron-left" onPress={() => setValue('dueDay', Math.max(1, dueDay - 1))} label="Kurangi tanggal" />
              <AppText variant="heading" style={{ flex: 1, textAlign: 'center' }} tabular>
                Tanggal {dueDay}
              </AppText>
              <IconButton icon="chevron-right" onPress={() => setValue('dueDay', Math.min(31, dueDay + 1))} label="Tambah tanggal" />
            </View>
            <AppText variant="caption" color={theme.textMuted} style={{ marginTop: 6 }}>
              Kalau bulannya lebih pendek, tagihan jatuh di hari terakhir.
            </AppText>
          </View>

          <View>
            <AppText variant="label" color={theme.textMuted} style={{ marginBottom: 8 }}>
              {copy.tx.category}
            </AppText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {categories.map((category) => (
                <Chip
                  key={category.id}
                  label={category.name}
                  color={category.color}
                  selected={categoryId === category.id}
                  onPress={() => setValue('categoryId', category.id, { shouldValidate: false })}
                />
              ))}
            </ScrollView>
          </View>

          <View>
            <AppText variant="label" color={theme.textMuted} style={{ marginBottom: 8 }}>
              {copy.tx.account}
            </AppText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {accounts.map((account) => (
                <Chip
                  key={account.id}
                  label={account.name}
                  color={account.color}
                  selected={accountId === account.id}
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

          <Button label={copy.common.save} onPress={() => void submit()} loading={saving} />

          {editing ? (
            <>
              <Button
                label={editing.active === 1 ? copy.bills.pause : copy.bills.resume}
                variant="secondary"
                onPress={() => {
                  void toggleBillActive(editing.id).then(() => router.back());
                }}
              />
              <Button label={copy.common.delete} variant="danger" onPress={() => setConfirmDelete(true)} />
            </>
          ) : null}

          <AppText variant="caption" color={theme.textMuted} style={{ textAlign: 'center' }}>
            Tagihan berulang tiap bulan. Tanggal {Math.min(dueDay, 28)} dipakai untuk pengingat.
          </AppText>
        </ScrollView>
      </KeyboardAvoidingView>

      <ConfirmSheet
        visible={confirmDelete}
        title={copy.bills.deleteTitle}
        body={copy.bills.deleteBody}
        confirmLabel={copy.common.delete}
        destructive
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          if (!editing) return;
          void deleteBill(editing.id).then((ok) => {
            if (!ok) return;
            showToast({ message: copy.toast.billDeleted });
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

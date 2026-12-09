import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { AppText, Button, Chip, ConfirmSheet, IconButton, Screen } from '@/components/ui';
import { copy } from '@/copy/id';
import { useStore } from '@/store/useStore';
import { fonts, radius, space, useTheme } from '@/theme';
import { formatRupiah, formatTypingDigits, parseDigits } from '@/lib/money';
import { accountSchema, type AccountFormValues } from '@/lib/forms';
import type { AccountType } from '@/db/types';

const TYPE_LABEL: Record<AccountType, string> = {
  cash: copy.wallet.cash,
  bank: copy.wallet.bank,
  ewallet: copy.wallet.ewallet,
  credit: copy.wallet.credit,
};

export default function AccountFormScreen() {
  const theme = useTheme();
  const params = useLocalSearchParams<{ id?: string }>();
  const snapshot = useStore((state) => state.snapshot);
  const addAccount = useStore((state) => state.addAccount);
  const updateAccount = useStore((state) => state.updateAccount);
  const deleteAccount = useStore((state) => state.deleteAccount);
  const showToast = useStore((state) => state.showToast);

  const editing = useMemo(
    () => snapshot.accounts.find((account) => account.id === params.id),
    [params.id, snapshot.accounts],
  );

  const { control, handleSubmit, setValue, watch, formState } = useForm<AccountFormValues>({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      name: editing?.name ?? '',
      type: editing?.type ?? 'bank',
      initialBalance: editing?.initialBalance ?? 0,
      creditLimit: editing?.creditLimit ?? 0,
      statementDay: editing?.statementDay ?? 25,
      dueDay: editing?.dueDay ?? 22,
    },
  });

  const [balanceText, setBalanceText] = useState(
    editing && editing.initialBalance !== 0 ? formatTypingDigits(String(editing.initialBalance)) : '',
  );
  const [limitText, setLimitText] = useState(
    editing?.creditLimit ? formatTypingDigits(String(editing.creditLimit)) : '',
  );
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, setSaving] = useState(false);

  const type = watch('type');
  const initialBalance = watch('initialBalance');
  const statementDay = watch('statementDay');
  const dueDay = watch('dueDay');

  const submit = handleSubmit(async (values) => {
    setSaving(true);
    const ok = editing ? await updateAccount(editing.id, values) : Boolean(await addAccount(values));
    setSaving(false);
    if (ok) {
      showToast({ message: copy.toast.accountSaved });
      router.back();
    }
  });

  return (
    <Screen>
      <View style={styles.topBar}>
        <IconButton icon="close" onPress={() => router.back()} label={copy.common.cancel} />
        <AppText variant="heading">{editing ? copy.wallet.editTitle : copy.wallet.newTitle}</AppText>
        <Pressable onPress={() => void submit()} accessibilityRole="button" accessibilityLabel={copy.common.save} hitSlop={8}>
          <AppText variant="heading" color={theme.primary}>
            {copy.common.save}
          </AppText>
        </Pressable>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={{ padding: space.lg, paddingBottom: 140, gap: space.lg }}
          keyboardShouldPersistTaps="handled"
        >
          <View>
            <AppText variant="label" color={theme.textMuted} style={{ marginBottom: 6 }}>
              {copy.wallet.name}
            </AppText>
            <Controller
              control={control}
              name="name"
              render={({ field }) => (
                <TextInput
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  placeholder={copy.wallet.namePlaceholder}
                  placeholderTextColor={theme.textMuted}
                  accessibilityLabel={copy.wallet.name}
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
            <AppText variant="label" color={theme.textMuted} style={{ marginBottom: 8 }}>
              {copy.wallet.type}
            </AppText>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {(['cash', 'bank', 'ewallet', 'credit'] as AccountType[]).map((option) => (
                <Chip
                  key={option}
                  label={TYPE_LABEL[option]}
                  selected={type === option}
                  onPress={() => setValue('type', option, { shouldValidate: false })}
                />
              ))}
            </View>
          </View>

          <View>
            <AppText variant="label" color={theme.textMuted} style={{ marginBottom: 6 }}>
              {copy.wallet.initial}
            </AppText>
            <TextInput
              value={balanceText}
              onChangeText={(text) => {
                setBalanceText(formatTypingDigits(text));
                setValue('initialBalance', parseDigits(text), { shouldValidate: false });
              }}
              keyboardType="number-pad"
              placeholder="0"
              placeholderTextColor={theme.textMuted}
              accessibilityLabel={copy.wallet.initial}
              style={styles.input(theme, false)}
            />
            <AppText variant="caption" color={theme.textMuted} style={{ marginTop: 4 }}>
              {formatRupiah(initialBalance)}
            </AppText>
          </View>

          {type === 'credit' ? (
            <>
              <View>
                <AppText variant="label" color={theme.textMuted} style={{ marginBottom: 6 }}>
                  {copy.wallet.limit}
                </AppText>
                <TextInput
                  value={limitText}
                  onChangeText={(text) => {
                    setLimitText(formatTypingDigits(text));
                    setValue('creditLimit', parseDigits(text), { shouldValidate: false });
                  }}
                  keyboardType="number-pad"
                  placeholder="0"
                  placeholderTextColor={theme.textMuted}
                  accessibilityLabel={copy.wallet.limit}
                  style={styles.input(theme, Boolean(formState.errors.creditLimit))}
                />
                {formState.errors.creditLimit?.message ? (
                  <AppText variant="caption" color={theme.danger} style={{ marginTop: 4 }}>
                    {formState.errors.creditLimit.message}
                  </AppText>
                ) : null}
              </View>

              <View>
                <AppText variant="label" color={theme.textMuted} style={{ marginBottom: 8 }}>
                  {copy.wallet.statementDay}
                </AppText>
                <View style={styles.stepper(theme)}>
                  <IconButton
                    icon="chevron-left"
                    onPress={() => setValue('statementDay', Math.max(1, statementDay - 1))}
                    label="Kurangi tanggal cetak"
                  />
                  <AppText variant="heading" tabular style={{ flex: 1, textAlign: 'center' }}>
                    Tanggal {statementDay}
                  </AppText>
                  <IconButton
                    icon="chevron-right"
                    onPress={() => setValue('statementDay', Math.min(31, statementDay + 1))}
                    label="Tambah tanggal cetak"
                  />
                </View>
              </View>

              <View>
                <AppText variant="label" color={theme.textMuted} style={{ marginBottom: 8 }}>
                  {copy.wallet.dueDay}
                </AppText>
                <View style={styles.stepper(theme)}>
                  <IconButton
                    icon="chevron-left"
                    onPress={() => setValue('dueDay', Math.max(1, dueDay - 1))}
                    label="Kurangi jatuh tempo"
                  />
                  <AppText variant="heading" tabular style={{ flex: 1, textAlign: 'center' }}>
                    Tanggal {dueDay}
                  </AppText>
                  <IconButton
                    icon="chevron-right"
                    onPress={() => setValue('dueDay', Math.min(31, dueDay + 1))}
                    label="Tambah jatuh tempo"
                  />
                </View>
              </View>

              <AppText variant="caption" color={theme.textMuted}>
                Sisa hanya butuh limit dan tanggal. Jangan masukkan nomor kartu, CVV, atau PIN.
              </AppText>
            </>
          ) : null}

          <Button label={copy.common.save} onPress={() => void submit()} loading={saving} />

          {editing ? (
            <Button label={copy.common.delete} variant="danger" onPress={() => setConfirmDelete(true)} />
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>

      <ConfirmSheet
        visible={confirmDelete}
        title={copy.wallet.deleteTitle}
        body={copy.wallet.deleteBody}
        confirmLabel={copy.common.delete}
        destructive
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          if (!editing) return;
          void deleteAccount(editing.id).then((ok) => {
            if (ok) router.back();
          });
        }}
      />
    </Screen>
  );
}

const styles = {
  topBar: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
  },
  input: (theme: ReturnType<typeof useTheme>, hasError: boolean) => ({
    minHeight: 48,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: hasError ? theme.danger : theme.border,
    backgroundColor: theme.surface,
    paddingHorizontal: space.md,
    color: theme.text,
    fontFamily: fonts.semibold,
    fontSize: 17,
  }),
  stepper: (theme: ReturnType<typeof useTheme>) => ({
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: theme.surface,
    borderRadius: radius.control,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.border,
    paddingHorizontal: 4,
  }),
};

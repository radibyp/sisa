import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';

import { Icon, type IconName } from '@/components/icons';
import {
  AppText,
  Button,
  Card,
  Chip,
  ConfirmSheet,
  IconButton,
  Screen,
  SectionHeader,
} from '@/components/ui';
import { copy, fill } from '@/copy/id';
import { useStore } from '@/store/useStore';
import { fonts, radius, space, useTheme } from '@/theme';
import { formatMonthLong, monthKeyOf, todayKey } from '@/lib/dates';
import { formatRupiah, formatTypingDigits, parseDigits } from '@/lib/money';
import { buildTransactionsCsv, csvFileName } from '@/lib/csv';
import { buildBackup, parseBackup } from '@/db/repository';
import { pickTextFile, shareTextFile } from '@/lib/files';
import type { ThemeMode } from '@/db/types';

export default function SettingsScreen() {
  const theme = useTheme();
  const snapshot = useStore((state) => state.snapshot);
  const setBudget = useStore((state) => state.setBudget);
  const setTheme = useStore((state) => state.setTheme);
  const setReminders = useStore((state) => state.setReminders);
  const restore = useStore((state) => state.restore);
  const deleteAll = useStore((state) => state.deleteAll);
  const showToast = useStore((state) => state.showToast);

  const month = monthKeyOf(todayKey());
  const currentBudget = snapshot.budgets.find((budget) => budget.month === month)?.amount ?? 0;
  // null means "show the saved value", so a late load still fills the field.
  const [budgetDraft, setBudgetDraft] = useState<string | null>(null);
  const budgetText =
    budgetDraft ?? (currentBudget > 0 ? formatTypingDigits(String(currentBudget)) : '');
  const setBudgetText = setBudgetDraft;
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pendingRestore, setPendingRestore] = useState<null | ReturnType<typeof parseBackup>>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const themeOptions: { value: ThemeMode; label: string }[] = [
    { value: 'light', label: copy.settings.light },
    { value: 'dark', label: copy.settings.dark },
    { value: 'system', label: copy.settings.system },
  ];

  const exportCsv = async () => {
    setBusy('csv');
    const csv = buildTransactionsCsv(snapshot.transactions, snapshot.accounts, snapshot.categories);
    const result = await shareTextFile(csvFileName(todayKey()), csv, 'text/csv');
    setBusy(null);
    showToast({ message: result.ok ? copy.toast.exported : (result.message ?? copy.toast.exportFailed) });
  };

  const backup = async () => {
    setBusy('backup');
    const json = JSON.stringify(buildBackup(snapshot), null, 2);
    const result = await shareTextFile(`sisa-backup-${todayKey()}.json`, json, 'application/json');
    setBusy(null);
    showToast({ message: result.ok ? copy.toast.exported : (result.message ?? copy.toast.exportFailed) });
  };

  const chooseRestore = async () => {
    setBusy('restore');
    try {
      const picked = await pickTextFile();
      if (!picked) {
        setBusy(null);
        return;
      }
      setPendingRestore(parseBackup(picked.content));
    } catch {
      showToast({ message: copy.settings.restoreInvalid });
    }
    setBusy(null);
  };

  return (
    <Screen>
      <View style={styles.topBar}>
        <IconButton icon="chevron-left" onPress={() => router.back()} label={copy.common.back} />
        <AppText variant="heading">{copy.settings.title}</AppText>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: space.lg, paddingBottom: 140, gap: space.lg }}
        showsVerticalScrollIndicator={false}
      >
        <Card>
          <SectionHeader title={copy.settings.budget} subtitle={formatMonthLong(month)} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <TextInput
              value={budgetText}
              onChangeText={(text) => setBudgetText(formatTypingDigits(text))}
              placeholder="0"
              placeholderTextColor={theme.textMuted}
              keyboardType="number-pad"
              accessibilityLabel={copy.settings.budget}
              style={{
                flex: 1,
                minHeight: 48,
                borderRadius: radius.control,
                borderWidth: 1,
                borderColor: theme.border,
                backgroundColor: theme.bg,
                paddingHorizontal: space.md,
                color: theme.text,
                fontFamily: fonts.semibold,
                fontSize: 18,
              }}
            />
            <Button
              label={copy.common.save}
              onPress={() => {
                void setBudget(month, parseDigits(budgetText)).then((ok) => {
                  if (!ok) return;
                  setBudgetDraft(null);
                  showToast({ message: copy.settings.budgetSaved });
                });
              }}
            />
          </View>
          <AppText variant="caption" color={theme.textMuted} style={{ marginTop: 8 }}>
            {currentBudget > 0 ? `Sekarang ${formatRupiah(currentBudget)} · ${copy.settings.budgetHint}` : copy.settings.budgetHint}
          </AppText>
        </Card>

        <Card>
          <SectionHeader title={copy.settings.theme} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {themeOptions.map((option) => (
              <Chip
                key={option.value}
                label={option.label}
                selected={snapshot.settings.theme === option.value}
                onPress={() => void setTheme(option.value)}
              />
            ))}
          </View>
        </Card>

        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <View style={{ flex: 1 }}>
              <AppText variant="heading">{copy.settings.reminders}</AppText>
              <AppText variant="caption" color={theme.textMuted} style={{ marginTop: 2 }}>
                {copy.settings.remindersHint}
              </AppText>
            </View>
            <Switch
              value={snapshot.settings.remindersEnabled}
              onValueChange={(value) => void setReminders(value)}
              trackColor={{ false: theme.surfaceAlt, true: theme.primary }}
              thumbColor={snapshot.settings.remindersEnabled ? theme.onPrimary : theme.surface}
              accessibilityLabel={copy.settings.reminders}
            />
          </View>
        </Card>

        <Card style={{ paddingVertical: 6, paddingHorizontal: 4 }}>
          <SettingRow
            icon="receipt"
            title={copy.settings.categories}
            subtitle={`${snapshot.categories.filter((category) => category.archived === 0).length} kategori`}
            onPress={() => router.push('/kategori')}
          />
        </Card>

        <View>
          <SectionHeader title={copy.settings.data} />
          <Card style={{ paddingVertical: 6, paddingHorizontal: 4 }}>
            <SettingRow
              icon="download"
              title={copy.settings.exportCsv}
              subtitle={busy === 'csv' ? 'Menyiapkan…' : `${snapshot.transactions.length} transaksi`}
              onPress={() => void exportCsv()}
            />
            <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: theme.border, marginLeft: 56 }} />
            <SettingRow
              icon="upload"
              title={copy.settings.backup}
              subtitle={busy === 'backup' ? 'Menyiapkan…' : 'Semua data dalam satu file'}
              onPress={() => void backup()}
            />
            <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: theme.border, marginLeft: 56 }} />
            <SettingRow
              icon="download"
              title={copy.settings.restore}
              subtitle={busy === 'restore' ? 'Menunggu file…' : 'Pilih file backup'}
              onPress={() => void chooseRestore()}
            />
            <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: theme.border, marginLeft: 56 }} />
            <SettingRow
              icon="trash"
              title={copy.settings.deleteAll}
              subtitle={copy.settings.deleteAllConfirmBody}
              danger
              onPress={() => setConfirmDelete(true)}
            />
          </Card>
        </View>

        <Card>
          <SectionHeader title={copy.settings.about} />
          <AppText variant="body" color={theme.textMuted}>
            {copy.settings.aboutBody}
          </AppText>
          <AppText variant="caption" color={theme.textMuted} style={{ marginTop: 8 }}>
            {copy.settings.version} {Constants.expoConfig?.version ?? '1.0.0'}
          </AppText>
        </Card>
      </ScrollView>

      <ConfirmSheet
        visible={confirmDelete}
        title={copy.settings.deleteAllConfirm}
        body={copy.settings.deleteAllConfirmBody}
        confirmLabel={copy.common.delete}
        destructive
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          void deleteAll().then(() => {
            showToast({ message: copy.settings.deleted });
            router.replace('/(tabs)');
          });
        }}
      />

      <ConfirmSheet
        visible={pendingRestore !== null}
        title={copy.settings.restoreConfirm}
        body={
          pendingRestore && !pendingRestore.ok
            ? `${copy.settings.restoreInvalid}. ${pendingRestore.error}`
            : copy.settings.restoreConfirmBody
        }
        confirmLabel={pendingRestore && pendingRestore.ok ? copy.settings.restore : copy.common.close}
        destructive={Boolean(pendingRestore && pendingRestore.ok)}
        onClose={() => setPendingRestore(null)}
        onConfirm={() => {
          if (!pendingRestore || !pendingRestore.ok) {
            setPendingRestore(null);
            return;
          }
          const parsed = pendingRestore;
          setPendingRestore(null);
          void restore(parsed.snapshot).then((ok) => {
            if (ok) {
              showToast({ message: fill(copy.settings.restoreDone, {}) });
              router.replace('/(tabs)');
            } else {
              showToast({ message: copy.settings.restoreInvalid });
            }
          });
        }}
      />
    </Screen>
  );
}

function SettingRow({
  icon,
  title,
  subtitle,
  onPress,
  danger,
}: {
  icon: IconName;
  title: string;
  subtitle?: string;
  onPress: () => void;
  danger?: boolean;
}) {
  const theme = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 12,
        paddingHorizontal: 12,
      }}
    >
      <Icon name={icon} size={20} color={danger ? theme.danger : theme.text} />
      <View style={{ flex: 1 }}>
        <AppText variant="heading" style={{ fontSize: 15 }} color={danger ? theme.danger : undefined}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" color={theme.textMuted} numberOfLines={2} style={{ marginTop: 2 }}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      <IconButton icon="chevron-right" onPress={onPress} label={title} size={38} />
    </View>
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

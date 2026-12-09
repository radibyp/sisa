import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Switch, TextInput, View } from 'react-native';

import { Icon, type IconName } from '@/components/icons';
import { AppText, Button, Chip, Screen } from '@/components/ui';
import { copy } from '@/copy/id';
import { useStore } from '@/store/useStore';
import { fonts, radius, space, useTheme } from '@/theme';
import { monthKeyOf, todayKey } from '@/lib/dates';
import { formatRupiah, formatTypingDigits, parseDigits } from '@/lib/money';
import type { AccountType } from '@/db/types';

const STEPS = 3;

export default function OnboardingScreen() {
  const theme = useTheme();
  const addAccount = useStore((state) => state.addAccount);
  const setBudget = useStore((state) => state.setBudget);
  const setReminders = useStore((state) => state.setReminders);
  const setOnboardingDone = useStore((state) => state.setOnboardingDone);

  const [step, setStep] = useState(0);
  const [name, setName] = useState('Dompet utama');
  const [accountType, setAccountType] = useState<AccountType>('bank');
  const [balance, setBalance] = useState('');
  const [budget, setBudgetText] = useState('');
  const [reminders, setRemindersValue] = useState(true);
  const [saving, setSaving] = useState(false);

  const finish = async (withReminders: boolean) => {
    setSaving(true);
    if (reminders !== withReminders) {
      await setReminders(withReminders);
    }
    await setOnboardingDone();
    setSaving(false);
    router.replace('/(tabs)');
  };

  const skip = () => {
    void setOnboardingDone().then(() => router.replace('/(tabs)'));
  };

  const next = async () => {
    if (step === 0) {
      setStep(1);
      return;
    }
    if (step === 1) {
      if (!name.trim()) return;
      setSaving(true);
      await addAccount({
        name,
        type: accountType,
        initialBalance: parseDigits(balance),
        creditLimit: 0,
      });
      setSaving(false);
      setStep(2);
      return;
    }
    if (step === 2) {
      const amount = parseDigits(budget);
      if (amount > 0) await setBudget(monthKeyOf(todayKey()), amount);
      setStep(3);
    }
  };

  if (step === 3) {
    return (
      <Screen>
        <ScrollView contentContainerStyle={{ padding: space.xl, gap: space.lg, flexGrow: 1, justifyContent: 'center' }}>
          <View style={{ alignItems: 'center', gap: space.md }}>
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: 32,
                backgroundColor: theme.primarySoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name="bell" size={26} color={theme.primary} />
            </View>
            <AppText variant="title" style={{ textAlign: 'center' }}>
              {copy.onboarding.reminderTitle}
            </AppText>
            <AppText variant="body" color={theme.textMuted} style={{ textAlign: 'center' }}>
              {copy.onboarding.reminderBody}
            </AppText>
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.md,
              backgroundColor: theme.surface,
              padding: space.lg,
              borderRadius: radius.card,
              borderWidth: 1,
              borderColor: theme.border,
            }}
          >
            <AppText variant="body" style={{ flex: 1 }}>
              {copy.settings.reminders}
            </AppText>
            <Switch
              value={reminders}
              onValueChange={setRemindersValue}
              trackColor={{ false: theme.surfaceAlt, true: theme.primary }}
              thumbColor={reminders ? theme.onPrimary : theme.surface}
              accessibilityLabel={copy.settings.reminders}
            />
          </View>

          <View style={{ gap: space.sm }}>
            <Button label={copy.onboarding.start} onPress={() => void finish(reminders)} loading={saving} />
            <Button label={copy.onboarding.later} variant="ghost" onPress={() => void finish(false)} />
          </View>
        </ScrollView>
      </Screen>
    );
  }

  const steps: { icon: IconName; title: string; body: string }[] = [
    {
      icon: 'coins',
      title: copy.onboarding.welcomeTitle,
      body: copy.onboarding.welcomeBody,
    },
    {
      icon: 'wallet',
      title: copy.onboarding.accountTitle,
      body: copy.onboarding.accountBody,
    },
    {
      icon: 'chart',
      title: copy.onboarding.budgetTitle,
      body: copy.onboarding.budgetBody,
    },
  ];
  const content = steps[step] ?? steps[0]!;

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: space.lg }}>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {Array.from({ length: STEPS }, (_, index) => (
            <View
              key={index}
              style={{
                width: index === step ? 22 : 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: index <= step ? theme.primary : theme.border,
              }}
            />
          ))}
        </View>
        <Button label={copy.common.skip} variant="ghost" onPress={skip} style={{ minHeight: 40 }} />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: space.xl, gap: space.lg, flexGrow: 1 }}>
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 20,
              backgroundColor: theme.primarySoft,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: space.sm,
            }}
          >
            <Icon name={content.icon} size={28} color={theme.primary} />
          </View>
          <AppText variant="display">{content.title}</AppText>
          <AppText variant="body" color={theme.textMuted}>
            {content.body}
          </AppText>

          {step === 1 ? (
            <View style={{ gap: space.md, marginTop: space.md }}>
              <View>
                <AppText variant="label" color={theme.textMuted} style={{ marginBottom: 6 }}>
                  {copy.onboarding.accountName}
                </AppText>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  accessibilityLabel={copy.onboarding.accountName}
                  style={inputStyle(theme)}
                />
              </View>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                {(['bank', 'cash', 'ewallet'] as AccountType[]).map((option) => (
                  <Chip
                    key={option}
                    label={option === 'bank' ? copy.wallet.bank : option === 'cash' ? copy.wallet.cash : copy.wallet.ewallet}
                    selected={accountType === option}
                    onPress={() => setAccountType(option)}
                  />
                ))}
              </View>
              <View>
                <AppText variant="label" color={theme.textMuted} style={{ marginBottom: 6 }}>
                  {copy.onboarding.accountInitial}
                </AppText>
                <TextInput
                  value={balance}
                  onChangeText={(text) => setBalance(formatTypingDigits(text))}
                  keyboardType="number-pad"
                  placeholder="0"
                  placeholderTextColor={theme.textMuted}
                  accessibilityLabel={copy.onboarding.accountInitial}
                  style={inputStyle(theme)}
                />
              </View>
            </View>
          ) : null}

          {step === 2 ? (
            <View style={{ gap: space.md, marginTop: space.md }}>
              <AppText variant="label" color={theme.textMuted}>
                {copy.onboarding.budgetAmount}
              </AppText>
              <TextInput
                value={budget}
                onChangeText={(text) => setBudgetText(formatTypingDigits(text))}
                keyboardType="number-pad"
                placeholder="0"
                placeholderTextColor={theme.textMuted}
                accessibilityLabel={copy.onboarding.budgetAmount}
                style={inputStyle(theme)}
              />
              <AppText variant="caption" color={theme.textMuted}>
                {formatRupiah(parseDigits(budget))} per bulan
              </AppText>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                {[3_000_000, 5_000_000, 8_000_000].map((preset) => (
                  <Chip
                    key={preset}
                    label={formatRupiah(preset)}
                    selected={parseDigits(budget) === preset}
                    onPress={() => setBudgetText(formatTypingDigits(String(preset)))}
                  />
                ))}
              </View>
            </View>
          ) : null}
        </ScrollView>

        <View style={{ padding: space.lg, gap: space.sm }}>
          <Button
            label={step === 0 ? copy.common.next : copy.common.next}
            onPress={() => void next()}
            loading={saving}
          />
          {step > 0 ? (
            <Button label={copy.common.back} variant="ghost" onPress={() => setStep(step - 1)} />
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function inputStyle(theme: ReturnType<typeof useTheme>) {
  return {
    minHeight: 48,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.surface,
    paddingHorizontal: space.md,
    color: theme.text,
    fontFamily: fonts.medium,
    fontSize: 15,
  };
}

import { router } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, View } from 'react-native';

import { AccountRow, CreditCardRow } from '@/components/rows';
import { AppText, Card, EmptyState, IconButton, Screen, ScreenTitle } from '@/components/ui';
import { copy } from '@/copy/id';
import { useStore } from '@/store/useStore';
import { space, useTheme } from '@/theme';
import { formatRupiah } from '@/lib/money';
import { accountBalance, cardUsed, netWorth } from '@/lib/finance';

export default function WalletScreen() {
  const theme = useTheme();
  const snapshot = useStore((state) => state.snapshot);

  const active = useMemo(() => snapshot.accounts.filter((account) => account.archived === 0), [snapshot.accounts]);
  const assets = useMemo(
    () => active.filter((account) => account.type !== 'credit'),
    [active],
  );
  const cards = useMemo(() => active.filter((account) => account.type === 'credit'), [active]);
  const total = useMemo(() => netWorth(active, snapshot.transactions), [active, snapshot.transactions]);
  const debt = useMemo(
    () => cards.reduce((sum, card) => sum + cardUsed(card, snapshot.transactions), 0),
    [cards, snapshot.transactions],
  );

  const groups: { title: string; accounts: typeof assets }[] = [
    { title: 'Tunai', accounts: assets.filter((account) => account.type === 'cash') },
    { title: 'Bank', accounts: assets.filter((account) => account.type === 'bank') },
    { title: 'E-wallet', accounts: assets.filter((account) => account.type === 'ewallet') },
  ];

  return (
    <Screen>
      <ScreenTitle
        title={copy.wallet.title}
        subtitle={`${active.length} dompet aktif`}
        right={<IconButton icon="plus" onPress={() => router.push('/dompet-form')} label={copy.wallet.add} filled />}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: 140, gap: space.lg }}
      >
        <Card style={{ padding: 20 }}>
          <AppText variant="label" color={theme.textMuted}>
            {copy.wallet.netWorth}
          </AppText>
          <AppText variant="display" tabular color={total < 0 ? theme.danger : theme.text} style={{ marginTop: 4 }}>
            {formatRupiah(total)}
          </AppText>
          {debt > 0 ? (
            <AppText variant="caption" color={theme.textMuted} style={{ marginTop: 6 }}>
              Setelah dipotong utang kartu {formatRupiah(debt)}
            </AppText>
          ) : null}
        </Card>

        {active.length === 0 ? (
          <EmptyState
            icon="wallet"
            title={copy.wallet.empty}
            body={copy.wallet.emptyBody}
            actionLabel={copy.wallet.add}
            onAction={() => router.push('/dompet-form')}
          />
        ) : (
          <>
            {groups.map((group) =>
              group.accounts.length === 0 ? null : (
                <View key={group.title}>
                  <AppText variant="label" color={theme.textMuted} style={{ marginBottom: 6 }}>
                    {group.title}
                  </AppText>
                  <Card style={{ paddingVertical: 4, paddingHorizontal: 4 }}>
                    {group.accounts.map((account) => (
                      <AccountRow
                        key={account.id}
                        account={account}
                        balance={accountBalance(account, snapshot.transactions)}
                        onPress={() => router.push({ pathname: '/dompet-form', params: { id: account.id } })}
                      />
                    ))}
                  </Card>
                </View>
              ),
            )}

            {cards.length > 0 ? (
              <View>
                <AppText variant="label" color={theme.textMuted} style={{ marginBottom: 6 }}>
                  {copy.wallet.credit}
                </AppText>
                {cards.map((card) => (
                  <CreditCardRow
                    key={card.id}
                    account={card}
                    used={cardUsed(card, snapshot.transactions)}
                    onPress={() => router.push({ pathname: '/kartu', params: { id: card.id } })}
                  />
                ))}
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

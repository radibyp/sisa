import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/build/layouts/Tabs';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/icons';
import { AppText } from '@/components/ui';
import { copy } from '@/copy/id';
import { space, useTheme } from '@/theme';

const TABS: Record<string, { label: string; icon: IconName }> = {
  index: { label: copy.tabs.today, icon: 'home' },
  transaksi: { label: copy.tabs.transactions, icon: 'receipt' },
  tagihan: { label: copy.tabs.bills, icon: 'calendar' },
  dompet: { label: copy.tabs.wallet, icon: 'wallet' },
};

export function SisaTabBar({ state, navigateToTab, insets }: BottomTabBarProps) {
  const theme = useTheme();
  const bottom = Math.max(insets.bottom, Platform.OS === 'web' ? 12 : 8);

  const routes = state.routes.filter((route) => TABS[route.name]);
  const left = routes.slice(0, 2);
  const right = routes.slice(2);

  const renderItem = (routeKey: string, routeName: string) => {
    const meta = TABS[routeName];
    if (!meta) return null;
    const focused = state.routes[state.index]?.key === routeKey;
    return (
      <Pressable
        key={routeKey}
        onPress={() => navigateToTab(routeKey)}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={meta.label}
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, paddingVertical: 6 }}
      >
        <Icon
          name={meta.icon}
          size={22}
          color={focused ? theme.primary : theme.textMuted}
          strokeWidth={focused ? 2.2 : 1.7}
        />
        <AppText variant="caption" color={focused ? theme.primary : theme.textMuted} style={{ fontSize: 11 }}>
          {meta.label}
        </AppText>
      </Pressable>
    );
  };

  return (
    <View
      style={{
        position: 'absolute',
        left: space.md,
        right: space.md,
        bottom,
        height: 68,
        borderRadius: 22,
        backgroundColor: theme.surface,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: theme.border,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 6,
        shadowColor: '#000',
        shadowOpacity: theme.mode === 'light' ? 0.08 : 0.3,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 6,
      }}
    >
      {left.map((route) => renderItem(route.key, route.name))}

      <View style={{ width: 72, alignItems: 'center', justifyContent: 'center' }}>
        <Pressable
          onPress={() => router.push('/transaksi-form')}
          accessibilityRole="button"
          accessibilityLabel="Catat transaksi"
          style={({ pressed }) => ({
            width: 54,
            height: 54,
            borderRadius: 27,
            backgroundColor: theme.primary,
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: -22,
            borderWidth: 3,
            borderColor: theme.bg,
            transform: [{ scale: pressed ? 0.95 : 1 }],
          })}
        >
          <Icon name="plus" size={26} color={theme.onPrimary} strokeWidth={2.4} />
        </Pressable>
      </View>

      {right.map((route) => renderItem(route.key, route.name))}
    </View>
  );
}

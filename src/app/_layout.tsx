import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { Stack, router, useRootNavigationState } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ToastBar } from '@/components/ui';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const [loaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  const theme = useTheme();
  const init = useStore((state) => state.init);
  const status = useStore((state) => state.status);
  const onboardingDone = useStore((state) => state.snapshot.settings.onboardingDone);
  const toast = useStore((state) => state.toast);
  const hideToast = useStore((state) => state.hideToast);
  const started = useRef(false);
  const navState = useRootNavigationState();

  useEffect(() => {
    if (!loaded && !fontError) return;
    void SplashScreen.hideAsync().catch(() => undefined);
    if (started.current) return;
    started.current = true;
    void init();
  }, [fontError, init, loaded]);

  useEffect(() => {
    if (status !== 'ready' || !navState?.key || onboardingDone) return;
    router.replace('/onboarding');
  }, [navState?.key, onboardingDone, status]);

  if (!loaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
      <View style={{ flex: 1, backgroundColor: theme.bg }}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: theme.bg },
            animation: 'slide_from_right',
          }}
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
          <Stack.Screen name="pengaturan" />
          <Stack.Screen name="kategori" />
          <Stack.Screen name="transaksi-form" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="tagihan-form" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="dompet-form" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="kartu" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        </Stack>
        {toast ? (
          <ToastBar
            message={toast.message}
            actionLabel={toast.actionLabel}
            onAction={() => {
              toast.onAction?.();
              hideToast();
            }}
            onDismiss={hideToast}
          />
        ) : null}
      </View>
    </SafeAreaProvider>
  );
}

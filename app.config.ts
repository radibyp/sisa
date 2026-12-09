import type { ExpoConfig } from 'expo/config';

/**
 * The dev server only accepts asset requests from the origin it serves, unless
 * that origin is listed here. The hosted preview sits behind a proxy, so set
 * SISA_ROUTER_ORIGIN to its URL when you start `expo start --web`.
 */
const routerOrigin = process.env.SISA_ROUTER_ORIGIN;

const config: ExpoConfig = {
  name: 'Sisa',
  slug: 'sisa',
  scheme: 'sisa',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'app.sisa.finance',
  },
  android: {
    package: 'app.sisa.finance',
    adaptiveIcon: {
      backgroundColor: '#1F5C45',
      foregroundImage: './assets/android-icon-foreground.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    favicon: './assets/favicon.png',
    bundler: 'metro',
  },
  plugins: ['expo-router', 'expo-notifications', 'expo-font'],
  experiments: {
    typedRoutes: true,
  },
  extra: routerOrigin ? { router: { origin: routerOrigin } } : undefined,
};

export default config;

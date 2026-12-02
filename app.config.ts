import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Uygulama yapılandırması (PLAN 2.1). Development build zorunludur; Expo Go KULLANILMAZ
 * (expo-widgets Expo Go'da çalışmaz).
 *
 * Native config değiştiğinde: `npx expo prebuild --clean` + yeni dev build gerekir.
 */

const BUNDLE_ID = 'com.dailume.app';
const APP_GROUP = `group.${BUNDLE_ID}`;

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Dailume',
  slug: 'dailume',
  owner: 'cansebastian',
  // EAS Update (PLAN 8.3: JS düzeltmeleri OTA; native değişiklikler mağaza üzerinden)
  updates: {
    url: 'https://u.expo.dev/8acb6609-5032-44af-8480-b444b9eb47e7',
  },
  runtimeVersion: {
    policy: 'appVersion',
  },
  scheme: 'dailume',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  ios: {
    bundleIdentifier: BUNDLE_ID,
    supportsTablet: false,
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
    },
    entitlements: {
      'com.apple.security.application-groups': [APP_GROUP],
    },
  },
  android: {
    package: BUNDLE_ID,
    adaptiveIcon: {
      backgroundColor: '#1565B8',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: true,
    permissions: ['android.permission.POST_NOTIFICATIONS', 'android.permission.RECEIVE_BOOT_COMPLETED'],
    blockedPermissions: ['android.permission.RECORD_AUDIO'],
  },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        // Görseller: npm run assets:icons (scripts/generate-icons.mjs)
        image: './assets/splash-icon.png',
        imageWidth: 200,
        resizeMode: 'contain',
        backgroundColor: '#1565B8',
        dark: { image: './assets/splash-icon.png', backgroundColor: '#0B4F93' },
      },
    ],
    'expo-localization',
    ['expo-sqlite', { enableFTS: false }],
    [
      'expo-audio',
      {
        // v1'de konuşma pratiği yok (PLAN 1.4): mikrofon izni istenmez.
        microphonePermission: false,
        recordAudioAndroid: false,
        enableBackgroundPlayback: false,
      },
    ],
    [
      'expo-notifications',
      {
        color: '#0B63B6',
        enableBackgroundRemoteNotifications: false,
      },
    ],
    'expo-background-task',
    [
      'expo-widgets',
      {
        groupIdentifier: APP_GROUP,
        enableAndroid: true,
        widgets: [
          {
            name: 'DailyWord',
            displayName: 'Günün Kelimesi',
            description: 'Gün boyunca değişen İngilizce kelime kartları',
            ios: {
              supportedFamilies: ['systemSmall', 'systemMedium', 'systemLarge', 'accessoryRectangular'],
              initialLayout: './widgets/DailyWordWidget.ios.tsx',
            },
            android: {
              minWidth: 110,
              minHeight: 110,
              targetCellWidth: 2,
              targetCellHeight: 2,
              resizeMode: 'both',
              initialLayout: './widgets/DailyWordWidget.android.tsx',
            },
          },
        ],
      },
    ],
    [
      'expo-build-properties',
      {
        ios: { deploymentTarget: '16.4' },
        android: { minSdkVersion: 26 },
      },
    ],
    'expo-status-bar',
    'expo-system-ui',
    // Sentry kaynak haritası yüklemesi için SENTRY_ORG / SENTRY_PROJECT / SENTRY_AUTH_TOKEN (EAS secret) gerekir.
    ...(process.env.SENTRY_ORG
      ? [['@sentry/react-native/expo', { organization: process.env.SENTRY_ORG, project: process.env.SENTRY_PROJECT }] as [string, object]]
      : []),
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    appGroup: APP_GROUP,
    eas: {
      projectId: '8acb6609-5032-44af-8480-b444b9eb47e7',
    },
  },
});

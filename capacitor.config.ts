import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Paymigo Pay (merchant app). The UI is bundled (www/), not loaded from a server.
 * Payments go to paymigo-pay-api (keys live server-side only); Tap to Pay goes through the
 * native PaymigoTapToPay plugin (ios/App/App/PaymigoTapToPayPlugin.swift, android .../PaymigoTapToPayPlugin.kt).
 * No secrets live in this repo.
 */
const config: CapacitorConfig = {
  appId: 'com.getpaymigo.pay',
  appName: 'Paymigo',
  webDir: 'www',
  appendUserAgent: 'PaymigoPayApp/1.0',
  backgroundColor: '#ffffff',
  ios: { contentInset: 'never', scheme: 'Paymigo', preferredContentMode: 'mobile', backgroundColor: '#ffffff' },
  android: { backgroundColor: '#ffffff', allowMixedContent: false, captureInput: true },
  plugins: {
    SplashScreen: { launchShowDuration: 700, launchAutoHide: true, backgroundColor: '#ffffff', showSpinner: false, androidScaleType: 'CENTER_INSIDE' },
    SystemBars: { insetsHandling: 'css', initialViewportFitValueHint: 'cover', style: 'LIGHT' },
  },
};
export default config;

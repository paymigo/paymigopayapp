# Paymigo Pay (merchant app), test build

One Paymigo app for merchants: Tap to Pay, payment links and QR, invoices, keyed card, card on file, ACH, refunds and voids, deposits, receipts.
Status, mocks and blockers: **docs/STATUS.md**.

```
www/                  merchant UI (vanilla JS), js/providers.js = PaymentsProvider + TapToPayProvider
ios/ android/         Capacitor 9 app com.getpaymigo.pay with the PaymigoTapToPay plugin (Swift / Kotlin, mock engine)
worker/               paymigo-pay-api draft (Cloudflare Worker, NOT deployed), test/smoke.mjs
native-tests/ios/     swiftc test of the Swift Tap to Pay engine
tools/                screens.py (iPhone 14 screenshots + WebKit/Chromium checks), patch_xcodeproj.py, make_brand_assets.py
proof/screens/        screenshots (00-contact-sheet.png first)
artifacts/            PaymigoPay-debug.apk
.github/workflows/    android.yml, ios.yml (xcode-27), checks.yml
```

Local:
```
npm ci && npx cap sync && python3 tools/patch_xcodeproj.py
export JAVA_HOME=/home/box/toolchains/jdk21 ANDROID_HOME=/home/box/toolchains/android-sdk
cd android && ./gradlew --no-daemon assembleDebug
node worker/test/smoke.mjs
npm run serve & python3 tools/screens.py
```

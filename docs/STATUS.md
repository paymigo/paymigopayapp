# Paymigo Pay: status (Dec 6, 2026, test build)

Internal doc. Processor and SDK vendor names appear here only, never in merchant-facing code (`www/`).

## What's built
| Part | Where | State |
|---|---|---|
| Merchant UI (13 screens) | `www/` | Working in test mode with ZZ TEST data. Screens in `proof/screens/` |
| Provider interfaces | `www/js/providers.js` | `PaymentsProvider` (Mock, PaymigoApi draft), `TapToPayProvider` (Mock, Native) |
| Capacitor app `com.getpaymigo.pay` | `ios/`, `android/`, `capacitor.config.ts` | Bundled UI, Paymigo icon + splash, Face ID string, NFC permission |
| Tap to Pay plugin, iOS | `ios/App/App/PaymigoTapToPayPlugin.swift`, `TapToPayEngine.swift`, `MainViewController.swift` | Mock engine works; `SdkTapToPayEngine` fails closed (`NOT_CONFIGURED`) |
| Tap to Pay plugin, Android | `android/app/src/main/java/com/getpaymigo/pay/PaymigoTapToPayPlugin.kt`, `TapToPayEngine.kt` | Same API and mock; SDK engine fails closed |
| Backend draft `paymigo-pay-api` | `worker/` | Not deployed. Mock platform by default. `node worker/test/smoke.mjs` passes |
| Android debug APK | `artifacts/PaymigoPay-debug.apk` | Built on the box (assembleDebug OK, log `proof/gradle-assembleDebug.log`) |
| CI | `.github/workflows/{android,ios,checks}.yml` | Android on ubuntu-latest's preinstalled SDK; iOS simulator build on `xcode-27`; TestFlight job manual + opt-in upload |

## What's mocked
- **All payments data**: `MockPaymentsProvider` (app) and `platform.js` mock mode (Worker). No network calls, no charges.
- **Tap to Pay**: `MockTapToPayEngine` (Swift + Kotlin) and the web mock approve after ~1.8 s as Visa •••• 4242; amounts ending in .13 decline.
- **Sign-in**: the UI accepts any 6-digit code in test mode. The Worker's real code flow exists but `MESSAGES_MODE = "off"`, so no code is ever emailed.
- **Receipts by text/email**: buttons only; the Worker returns `queued: false` while messages are off.
- **Keyed entry**: placeholder fields. Real build uses the platform's hosted fields (card data never touches the app or Worker; the Worker rejects PAN/bank-looking input with 422).
- **Deposits**: fake history.
- Upstream paths marked `VERIFY` in `worker/src/platform.js` (invoices, refunds, void, payouts, saved cards) need checking against the One API docs.

## Blockers and what each unlocks
| Blocker | Unlocks |
|---|---|
| GETTRX `pk_` key (+ secret key set as a Worker secret at go-live) | Hosted fields for keyed entry and card on file; switch `PLATFORM_MODE` to live for payment links, invoices, charges, refunds/voids, transactions, deposits |
| Dejavoo iPOSgo SDK access (iOS framework + Android AAR, sandbox creds) and the second VAR sheet on the merchant's TSYS MID | Replace `SdkTapToPayEngine` stubs; `/v1/tap/session` reader tokens; tap sales landing on the same MID / same deposit |
| Apple Tap to Pay on iPhone entitlement | Rename `App.entitlements.pending` → `App.entitlements` and set `CODE_SIGN_ENTITLEMENTS`; real taps on iPhone XS+ |
| D-U-N-S + Apple Developer enrollment (org) | Signing, App Store Connect record `com.getpaymigo.pay`, TestFlight, and the entitlement request itself |
| Google Play developer account (LLC) | Play internal testing for the Android build |
| Ira's OK to go live | `wrangler deploy` of `paymigo-pay-api`, KV namespace, secrets, `LIVE_UNLOCKED = "yes"`, `MESSAGES_MODE = "live"` |

## Rules kept
No deploys, no real keys, no charges, no emails or texts. Merchant-facing copy uses "Tap to Pay on iPhone" (Apple's wording) and never names a processor; `checks.yml` enforces the name scan on `www/`.

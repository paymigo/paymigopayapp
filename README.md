# Paymigo Pay (merchant app) v1, test mode

Phase 1: mobile UI in `www/` (vanilla JS, Capacitor-ready), mock providers with ZZ TEST data.
- `www/js/providers.js`: `PaymentsProvider` (Mock + PaymigoApi draft) and `TapToPayProvider` (Mock + Native plugin `PaymigoTapToPay`).
- `www/js/config.js`: `mode: 'test'`. No keys in the app, ever.
- Run: `python3 -m http.server 8765 --directory www`, then `python3 tools/screens.py` (iPhone 14 390x844 @3x screenshots + WebKit/Chromium mount and Tap to Pay flow check).
- Proof: `proof/screens/` (00-contact-sheet.png first).

Phase 2 (not started yet): Capacitor iOS/Android (com.getpaymigo.pay), native Tap to Pay plugin stubs, paymigo-pay-api Worker draft, CI, docs/STATUS.md.

/*
 * Paymigo Pay: provider interfaces.
 * The UI only talks to these two interfaces. Swap the mock for the real implementation once the blockers clear
 * (see docs/STATUS.md). No processor names, keys or rates live in the app.
 *
 * PaymentsProvider   -> Paymigo platform via paymigo-pay-api (server holds keys; app holds only a merchant session)
 * TapToPayProvider   -> native Tap to Pay SDK through the Capacitor plugin "PaymigoTapToPay"
 */
(function (g) {
  'use strict';
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const money = (c) => (c / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
  const id = (p) => p + '_' + Math.random().toString(36).slice(2, 10);

  /** @interface PaymentsProvider
   * signInStart(email) / signInVerify(email, code) -> {merchant}
   * getSummary() -> {todayCents, count, avgCents, nextDeposit}
   * listTransactions({filter}) / getTransaction(id)
   * createPaymentLink({amountCents, memo}) -> {url}
   * createInvoice({...}) -> {id, url}
   * chargeKeyed({amountCents, hostedFieldsToken}) / chargeCardOnFile(...)
   * refund(id, amountCents) / void(id)
   * listDeposits() / sendReceipt(id, {sms|email})
   */

  // ---------- fake ZZ TEST data ----------
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const at = (dayOffset, h, m) => { const d = new Date(today); d.setDate(d.getDate() - dayOffset); d.setHours(h, m); return d.toISOString(); };
  const TX = [
    { id: 'tx_1001', amount: 248500, tip: 0, surcharge: 7455, method: 'tap', brand: 'Visa', last4: '4242', customer: 'ZZ TEST Jordan Reyes', memo: 'Down payment · 2021 Tacoma', status: 'approved', at: at(0, 18, 42) },
    { id: 'tx_1002', amount: 18900, tip: 0, surcharge: 567, method: 'link', brand: 'Mastercard', last4: '4444', customer: 'ZZ TEST Ana Patel', memo: 'Service: brakes', status: 'approved', at: at(0, 16, 5) },
    { id: 'tx_1003', amount: 6450, tip: 968, surcharge: 0, method: 'tap', brand: 'Amex', last4: '0005', customer: 'ZZ TEST Walk-in', memo: 'Detail package', status: 'approved', at: at(0, 14, 20) },
    { id: 'tx_1004', amount: 52000, tip: 0, surcharge: 0, method: 'ach', brand: 'Bank', last4: '6789', customer: 'ZZ TEST Marcus Lee', memo: 'Invoice #1042', status: 'pending', at: at(0, 11, 2) },
    { id: 'tx_1005', amount: 32500, tip: 0, surcharge: 975, method: 'keyed', brand: 'Visa', last4: '1881', customer: 'ZZ TEST Chris Gomez', memo: 'Parts order', status: 'approved', at: at(0, 9, 37) },
    { id: 'tx_0998', amount: 12000, tip: 0, surcharge: 0, method: 'tap', brand: 'Visa', last4: '4242', customer: 'ZZ TEST Sam Ortiz', memo: 'Oil change', status: 'refunded', at: at(1, 17, 12) },
    { id: 'tx_0997', amount: 195000, tip: 0, surcharge: 5850, method: 'link', brand: 'Discover', last4: '1117', customer: 'ZZ TEST Kim Nguyen', memo: 'Down payment · 2019 Civic', status: 'approved', at: at(1, 13, 40) },
    { id: 'tx_0996', amount: 8900, tip: 1335, surcharge: 0, method: 'tap', brand: 'Mastercard', last4: '4444', customer: 'ZZ TEST Walk-in', memo: 'Wash + wax', status: 'approved', at: at(1, 10, 15) },
    { id: 'tx_0995', amount: 41000, tip: 0, surcharge: 0, method: 'card_on_file', brand: 'Visa', last4: '0077', customer: 'ZZ TEST Fleet Co', memo: 'Monthly fleet service', status: 'approved', at: at(2, 8, 30) },
  ];
  const DEPOSITS = [
    { id: 'dp_31', amountCents: 312655, status: 'scheduled', arrives: at(-1, 9, 0), count: 5, bankLast4: '0000' },
    { id: 'dp_30', amountCents: 214235, status: 'paid', arrives: at(0, 9, 0), count: 3, bankLast4: '0000' },
    { id: 'dp_29', amountCents: 41000, status: 'paid', arrives: at(1, 9, 0), count: 1, bankLast4: '0000' },
    { id: 'dp_28', amountCents: 588120, status: 'paid', arrives: at(4, 9, 0), count: 9, bankLast4: '0000' },
    { id: 'dp_27', amountCents: 276400, status: 'paid', arrives: at(5, 9, 0), count: 6, bankLast4: '0000' },
  ];
  const MERCHANT = { name: 'ZZ TEST Motors', dba: 'ZZ TEST Motors', owner: 'Ira', email: 'ira@getpaymigo.com', city: 'Peoria, AZ',
    settings: { surcharge: { enabled: true, pct: 3.0, mode: 'surcharge' }, tipping: { enabled: true, presets: [15, 18, 20] }, testMode: true } };

  class MockPaymentsProvider {
    constructor() { this.mode = 'test'; this.tx = TX.slice(); }
    async signInStart(email) { await wait(200); return { sent: true, email }; }
    async signInVerify(email, code) { await wait(200); if (!/^\d{6}$/.test(code)) throw new Error('Enter the 6-digit code from your email.'); return { merchant: MERCHANT }; }
    async getMerchant() { return MERCHANT; }
    async getSummary() {
      const t = this.tx.filter((x) => new Date(x.at) >= today && x.status !== 'refunded');
      const total = t.reduce((s, x) => s + x.amount + x.tip + x.surcharge, 0);
      return { todayCents: total, count: t.length, avgCents: t.length ? Math.round(total / t.length) : 0, nextDeposit: DEPOSITS[0],
        hourly: [12, 30, 18, 46, 40, 64, 38, 52, 70, 44, 58, 100, 34] };
    }
    async listTransactions({ filter } = {}) {
      const map = { card: ['keyed', 'card_on_file', 'link'], tap: ['tap'], link: ['link'], ach: ['ach'], refunds: null };
      return this.tx.filter((x) => !filter || filter === 'all' ? true : filter === 'refunds' ? x.status === 'refunded' : map[filter].includes(x.method));
    }
    async getTransaction(txId) { return this.tx.find((x) => x.id === txId); }
    async createPaymentLink({ amountCents, memo }) { await wait(150); const lid = id('lnk'); return { id: lid, url: 'https://pay.getpaymigo.com/l/' + lid.slice(4), amountCents, memo }; }
    async createInvoice(inv) { await wait(150); return { id: 'inv_1043', number: 1043, url: 'https://pay.getpaymigo.com/i/demo1043', ...inv }; }
    async chargeKeyed({ amountCents }) { await wait(600); return this._approve(amountCents, 'keyed', 'Visa', '1881'); }
    async chargeCardOnFile({ amountCents }) { await wait(600); return this._approve(amountCents, 'card_on_file', 'Visa', '0077'); }
    async recordTapResult(r) { return this._approve(r.amountCents, 'tap', r.brand, r.last4, r.tipCents, r.surchargeCents); }
    _approve(amount, method, brand, last4, tip = 0, surcharge = 0) {
      const t = { id: id('tx'), amount, tip, surcharge, method, brand, last4, customer: 'ZZ TEST Walk-in', memo: '', status: 'approved', at: new Date().toISOString() };
      this.tx.unshift(t); return t;
    }
    async refund(txId) { await wait(300); const t = await this.getTransaction(txId); t.status = 'refunded'; return t; }
    async void(txId) { await wait(300); const t = await this.getTransaction(txId); t.status = 'voided'; return t; }
    async listDeposits() { return DEPOSITS; }
    async sendReceipt(txId, to) { await wait(200); return { queued: true, mock: true, to }; } // mock: nothing is sent
  }

  /** Real implementation (draft). Talks only to paymigo-pay-api, which holds the platform keys server-side. */
  class PaymigoApiPaymentsProvider {
    constructor(base, getSession) { this.base = base; this.getSession = getSession; }
    async _f(path, opts = {}) {
      const r = await fetch(this.base + path, { ...opts, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + (await this.getSession()), ...(opts.headers || {}) } });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.message || 'Something went wrong. Nothing was charged.');
      return j;
    }
    signInStart(email) { return this._f('/v1/auth/start', { method: 'POST', body: JSON.stringify({ email }) }); }
    signInVerify(email, code) { return this._f('/v1/auth/verify', { method: 'POST', body: JSON.stringify({ email, code }) }); }
    getMerchant() { return this._f('/v1/merchant'); }
    getSummary() { return this._f('/v1/summary/today'); }
    listTransactions({ filter = 'all' } = {}) { return this._f('/v1/transactions?filter=' + encodeURIComponent(filter)); }
    getTransaction(i) { return this._f('/v1/transactions/' + encodeURIComponent(i)); }
    createPaymentLink(b) { return this._f('/v1/payment-links', { method: 'POST', body: JSON.stringify(b) }); }
    createInvoice(b) { return this._f('/v1/invoices', { method: 'POST', body: JSON.stringify(b) }); }
    chargeKeyed(b) { return this._f('/v1/charges/keyed', { method: 'POST', body: JSON.stringify(b) }); }
    chargeCardOnFile(b) { return this._f('/v1/charges/card-on-file', { method: 'POST', body: JSON.stringify(b) }); }
    recordTapResult(b) { return this._f('/v1/charges/tap-result', { method: 'POST', body: JSON.stringify(b) }); }
    refund(i, amountCents) { return this._f('/v1/transactions/' + i + '/refund', { method: 'POST', body: JSON.stringify({ amountCents }) }); }
    void(i) { return this._f('/v1/transactions/' + i + '/void', { method: 'POST' }); }
    listDeposits() { return this._f('/v1/deposits'); }
    sendReceipt(i, to) { return this._f('/v1/transactions/' + i + '/receipt', { method: 'POST', body: JSON.stringify(to) }); }
  }

  /** @interface TapToPayProvider
   * isSupported() -> {supported, reason}
   * prepare() -> warms the reader (Apple requires a prepared session before showing the sheet)
   * startPayment({amountCents, tipCents, surchargeCents, reference}) -> {approved, brand, last4, authCode, amountCents}
   * cancel()
   */
  class MockTapToPayProvider {
    async isSupported() { return { supported: true, mock: true }; }
    async prepare() { await wait(100); return { ready: true }; }
    async startPayment({ amountCents, tipCents = 0, surchargeCents = 0 }) {
      await wait(1800);
      return { approved: true, brand: 'Visa', last4: '4242', authCode: 'TEST01', amountCents, tipCents, surchargeCents, mock: true };
    }
    async cancel() { return { cancelled: true }; }
  }

  /** Native implementation: Capacitor plugin PaymigoTapToPay (Swift/Kotlin, wraps the vendor SDK). */
  class NativeTapToPayProvider {
    get plugin() { return g.Capacitor && g.Capacitor.Plugins && g.Capacitor.Plugins.PaymigoTapToPay; }
    isSupported() { return this.plugin ? this.plugin.isSupported() : Promise.resolve({ supported: false, reason: 'not-native' }); }
    prepare() { return this.plugin.prepare(); }
    startPayment(o) { return this.plugin.startPayment(o); }
    cancel() { return this.plugin.cancel(); }
  }

  const useReal = g.PAYMIGO_CONFIG && g.PAYMIGO_CONFIG.mode === 'live';
  g.Paymigo = {
    money,
    payments: useReal ? new PaymigoApiPaymentsProvider(g.PAYMIGO_CONFIG.apiBase, g.PAYMIGO_CONFIG.getSession) : new MockPaymentsProvider(),
    // Inside the native app, always go through the native plugin (it runs its own mock engine in test builds).
    tap: g.Capacitor && g.Capacitor.isNativePlatform && g.Capacitor.isNativePlatform() && g.Capacitor.Plugins && g.Capacitor.Plugins.PaymigoTapToPay ? new NativeTapToPayProvider() : new MockTapToPayProvider(),
    classes: { MockPaymentsProvider, PaymigoApiPaymentsProvider, MockTapToPayProvider, NativeTapToPayProvider },
  };
})(window);

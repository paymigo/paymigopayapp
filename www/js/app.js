/* Paymigo Pay v1 UI. Vanilla JS, hash routes, works in a browser and inside Capacitor. */
(function () {
  'use strict';
  const P = window.Paymigo, $ = (s, r = document) => r.querySelector(s), app = $('#app');
  const money = P.money;
  const S = { email: '', amountCents: 0, tipPct: 0, surcharge: true, memo: '', lastTx: null, filter: 'all', authed: false, mode: 'tap' };
  const ic = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    bank: '<path d="M3 10h18M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18M12 3l9 5H3z"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    tap: '<path d="M8.5 7.5a6 6 0 0 1 0 9M12 5a9.5 9.5 0 0 1 0 14M15.5 2.5a13 13 0 0 1 0 19M5 10a2.5 2.5 0 0 1 0 4"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    inv: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
    card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6.5 15h4"/>',
    back: '<path d="M15 18l-6-6 6-6"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>',
    refund: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 17h4v4h-4"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', msg: '<path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>', print: '<path d="M6 9V3h12v6M6 18H4a1 1 0 0 1-1-1v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a1 1 0 0 1-1 1h-2"/><rect x="6" y="14" width="12" height="7"/>',
    share: '<path d="M12 3v13M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>', copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
    face: '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M9 9v1.5M15 9v1.5M12 9v4h-1M9 16a4.5 4.5 0 0 0 6 0"/>',
    ach: '<path d="M3 10h18M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18M12 3l9 5H3z"/>', del: '<path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1zM12 9l6 6M18 9l-6 6"/>',
  };
  const svg = (n, c = 'currentColor', w = 1.9) => `<svg viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${ic[n]}</svg>`;
  const methodIcon = { tap: 'tap', link: 'link', keyed: 'card', card_on_file: 'card', ach: 'ach' };
  const methodName = { tap: 'Tap to Pay', link: 'Payment link', keyed: 'Keyed card', card_on_file: 'Card on file', ach: 'Bank (ACH)' };
  const fmtTime = (iso) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const fmtDay = (iso) => { const d = new Date(iso), t = new Date(); t.setHours(0,0,0,0); const diff = Math.round((t - new Date(d).setHours(0,0,0,0)) / 864e5);
    return diff === 0 ? 'Today' : diff === 1 ? 'Yesterday' : diff === -1 ? 'Tomorrow' : d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }); };
  const status = (s) => ({ approved: '<span class="pill g">Paid</span>', pending: '<span class="pill">Pending</span>', refunded: '<span class="pill n">Refunded</span>', voided: '<span class="pill n">Voided</span>', scheduled: '<span class="pill">On the way</span>', paid: '<span class="pill g">Deposited</span>' })[s] || s;
  const total = (t) => t.amount + t.tip + t.surcharge;
  const tabs = (on) => `<nav class="tabs">
    <a href="#/home" class="${on==='home'?'on':''}">${svg('home')}Home</a>
    <a href="#/transactions" class="${on==='tx'?'on':''}">${svg('list')}Activity</a>
    <a href="#/charge" class="charge"><span class="dot">${svg('plus','#fff',2.4)}</span>Charge</a>
    <a href="#/deposits" class="${on==='dep'?'on':''}">${svg('bank')}Deposits</a>
    <a href="#/settings" class="${on==='set'?'on':''}">${svg('gear')}Settings</a></nav>`;
  const top = (title, left = 'back', right = '') => `<div class="top"><button class="ic" data-act="${left}">${left ? svg(left === 'close' ? 'x' : 'back') : ''}</button><h1>${title}</h1><div class="ic">${right}</div></div>`;
  const testPill = () => (window.PAYMIGO_CONFIG.mode === 'test' ? '<span class="pill">● Test mode</span>' : '');
  const calc = () => { const sub = S.amountCents, tip = Math.round(sub * S.tipPct / 100), m = window.__merchant;
    const sur = S.surcharge && m && m.settings.surcharge.enabled ? Math.round((sub + tip) * m.settings.surcharge.pct / 100) : 0; return { sub, tip, sur, tot: sub + tip + sur }; };

  const R = {
    async signin(q) {
      const step = q.get('step');
      if (step === 'code') return `<div class="screen white full">
        ${top('', 'back')}
        <div class="big-title">Check your email</div>
        <p class="sub" style="margin:-6px 0 22px">We sent a 6-digit code to <b style="color:var(--ink)">${S.email || 'ira@getpaymigo.com'}</b>.</p>
        <div class="code">${'418209'.split('').map((d, i) => `<input class="input" inputmode="numeric" maxlength="1" value="${i < 4 ? d : ''}">`).join('')}</div>
        <div style="margin-top:auto"><button class="btn" data-go="#/home" data-act="verify">Continue</button><button class="btn ghost">Resend code</button></div></div>`;
      return `<div class="screen white full">
        <div style="margin-top:72px;text-align:center"><img src="img/wordmark.png" alt="Paymigo" style="height:44px"></div>
        <p style="text-align:center;font-size:17px;color:var(--ink2);margin:18px 0 44px">Get paid anywhere. Tap, text or invoice.</p>
        <label class="field"><span>Business email</span><input class="input" id="em" type="email" placeholder="you@business.com" value="ira@getpaymigo.com"></label>
        <button class="btn" data-act="start">Email me a sign-in code</button>
        <button class="btn sec2">${svg('face')} Sign in with Face ID</button>
        <div style="margin-top:auto" class="foot">New to Paymigo? <a style="color:var(--red);font-weight:600;text-decoration:none" href="#">Get set up</a><br><br>By continuing you agree to the Paymigo Terms and Privacy Policy.</div></div>`;
    },
    async home() {
      const m = await P.payments.getMerchant(), s = await P.payments.getSummary(), tx = (await P.payments.listTransactions()).slice(0, 4);
      const max = Math.max(...s.hourly);
      return `<div class="screen">
        <div class="top"><img class="wm" src="img/wordmark.png" alt="Paymigo">${testPill()}</div>
        <div class="sub" style="margin-top:6px">Good evening, ${m.owner}</div>
        <div style="font-size:22px;font-weight:700;letter-spacing:-.3px">${m.dba}</div>
        <div class="card mt"><div class="row between"><span class="lbl">Today's sales</span><span class="pill g">▲ 18% vs last Sun</span></div>
          <div class="kpi">${money(s.todayCents)}</div><div class="sub">${s.count} payments · avg ${money(s.avgCents)}</div>
          <div class="spark">${s.hourly.map((h, i) => `<i class="${h === max ? 'h' : ''}" style="height:${Math.max(8, (h / max) * 100)}%"></i>`).join('')}</div></div>
        <div class="sec">Get paid</div>
        <div class="grid4">
          <a class="qa primary" href="#/charge"><span class="b">${svg('tap', '#fff')}</span>Tap to Pay</a>
          <a class="qa" href="#/link"><span class="b">${svg('qr', 'var(--red)')}</span>Link / QR</a>
          <a class="qa" href="#/invoice"><span class="b">${svg('inv', 'var(--red)')}</span>Invoice</a>
          <a class="qa" href="#/charge?mode=keyed"><span class="b">${svg('card', 'var(--red)')}</span>Keyed card</a></div>
        <a href="#/deposits" class="card mt row" style="text-decoration:none;color:inherit"><div class="li av" style="padding:0;border:0;width:42px;height:42px;border-radius:12px;background:var(--green-soft);display:grid;place-items:center">${svg('bank', 'var(--green)')}</div>
          <div style="flex:1"><div class="lbl">Next deposit · ${fmtDay(s.nextDeposit.arrives)}</div><div style="font-size:20px;font-weight:700">${money(s.nextDeposit.amountCents)}</div></div><span class="chev">›</span></a>
        <div class="sec row between"><span>Recent</span><a href="#/transactions" style="color:var(--red);text-transform:none;letter-spacing:0;text-decoration:none">See all</a></div>
        <div class="list">${tx.map(txRow).join('')}</div></div>${tabs('home')}`;
    },
    async charge(q) {
      const m = window.__merchant = await P.payments.getMerchant();
      if (q.get('amt')) S.amountCents = +q.get('amt'); if (q.get('tip')) S.tipPct = +q.get('tip'); if (q.get('memo')) S.memo = q.get('memo');
      if (q.get('amt') || q.get('tip') || q.get('memo')) history.replaceState(null, '', '#/charge');
      const c = calc(), d = (S.amountCents / 100).toFixed(2).split('.');
      const keys = ['1','2','3','4','5','6','7','8','9','00','0','del'];
      return `<div class="screen white full" style="padding-bottom:calc(var(--safe-b) + 10px)">
        <div class="top"><button class="ic" data-act="back">${svg('x')}</button><h1>Charge</h1><div class="ic"></div></div>
        <div class="amount"><span class="c">$</span>${(+d[0]).toLocaleString()}<span style="color:var(--mut)">.${d[1]}</span></div>
        <div class="memo">${S.memo || 'Add a note'}</div>
        <div style="margin-top:12px"><div class="seg" id="tipseg">
          ${[0, ...m.settings.tipping.presets].map((p) => `<button data-tip="${p}" class="${S.tipPct === p ? 'on' : ''}">${p ? p + '%' : 'No tip'}</button>`).join('')}</div></div>
        <div class="card sum" style="margin-top:10px;padding:8px 16px">
          <div class="row between"><span class="sub">Subtotal</span><span>${money(c.sub)}</span></div>
          ${c.tip ? `<div class="row between"><span class="sub">Tip ${S.tipPct}%</span><span>${money(c.tip)}</span></div>` : ''}
          <div class="row between"><span class="sub row" style="gap:8px">Card surcharge ${m.settings.surcharge.pct.toFixed(1)}% <span class="toggle ${S.surcharge ? 'on' : ''}" data-act="sur" style="transform:scale(.7);margin:-6px -8px"></span></span><span>${money(c.sur)}</span></div>
          <div class="row between tot"><span>Total</span><span>${money(c.tot)}</span></div>
          </div><div class="sub" style="font-size:11.5px;margin:6px 4px 0">Surcharge applies to credit cards only. Debit pays the subtotal.</div>
        <div class="keypad" style="margin-top:8px">${keys.map((k) => `<button class="key" data-k="${k}">${k === 'del' ? svg('del', 'currentColor', 1.7).replace('<svg', '<svg style="width:28px;height:28px"') : k}</button>`).join('')}</div>
        <div class="row" style="gap:10px;margin-top:8px">
          <button class="btn" style="flex:2" data-go="#/tap">${svg('tap', '#fff', 2.2).replace('<svg', '<svg style="width:22px;height:22px"')} Tap to Pay</button>
          <button class="btn sec2" style="flex:1" data-go="#/link">${svg('qr').replace('<svg', '<svg style="width:20px;height:20px"')} Link</button>
          <button class="btn sec2" style="flex:1" data-go="#/keyed">${svg('card').replace('<svg', '<svg style="width:20px;height:20px"')} Key</button></div></div>`;
    },
    async tap(q) {
      const c = calc();
      return `<div class="screen tap full">
        ${top('', 'close')}
        <div class="sub" style="font-size:15px">${window.__merchant ? window.__merchant.dba : ''}</div>
        <div class="amt">${money(c.tot)}</div>
        <div class="sub">${c.tip ? 'Includes ' + money(c.tip) + ' tip · ' : ''}${c.sur ? 'Includes ' + money(c.sur) + ' card surcharge' : ''}</div>
        <div class="ring"><div class="core">${svg('tap', 'var(--red)', 2).replace('<svg', '<svg style="width:76px;height:76px"')}</div></div>
        <div style="font-size:24px;font-weight:700;letter-spacing:-.3px">Hold card near iPhone</div>
        <p class="sub" style="font-size:15px;max-width:280px;margin:6px auto 14px">Hold a contactless card, iPhone or Apple Watch near the top of this iPhone.</p>
        <span class="ttp">${svg('tap').replace('<svg', '<svg style="width:18px;height:18px"')} Tap to Pay on iPhone</span>
        <div style="margin-top:auto;width:100%"><button class="btn sec2" data-act="back">Cancel</button></div></div>`;
    },
    async approved() {
      const t = S.lastTx || (await P.payments.listTransactions())[0];
      return `<div class="screen white full" style="text-align:center">
        ${top('', 'close')}
        <div class="ok">${svg('check', '#fff', 3).replace('<svg', '<svg style="width:52px;height:52px"')}</div>
        <div style="font-size:17px;font-weight:600;color:var(--green)">Approved</div>
        <div class="kpi" style="font-size:48px">${money(total(t))}</div>
        <div class="sub">${t.brand} •••• ${t.last4} · ${methodName[t.method]} · ${fmtTime(t.at)}</div>
        <div class="sec" style="text-align:left;margin-top:34px">Send a receipt</div>
        <label class="field" style="text-align:left"><input class="input" placeholder="Mobile number or email" value="(602) 555-0142"></label>
        <div class="grid4" style="grid-template-columns:repeat(3,1fr)">
          <button class="btn sec2" style="height:64px;flex-direction:column;gap:2px;font-size:13px">${svg('msg', 'var(--red)').replace('<svg', '<svg style="width:22px;height:22px"')}Text</button>
          <button class="btn sec2" style="height:64px;flex-direction:column;gap:2px;font-size:13px;margin:0">${svg('mail', 'var(--red)').replace('<svg', '<svg style="width:22px;height:22px"')}Email</button>
          <button class="btn sec2" style="height:64px;flex-direction:column;gap:2px;font-size:13px;margin:0">${svg('print', 'var(--red)').replace('<svg', '<svg style="width:22px;height:22px"')}Print</button></div>
        <div style="margin-top:auto"><button class="btn" data-go="#/charge?new=1">New sale</button><button class="btn ghost" data-go="#/home">No receipt</button></div></div>`;
    },
    async link(q) {
      const amt = S.amountCents || 18900, memo = S.memo || 'ZZ TEST Service: brakes';
      const l = await P.payments.createPaymentLink({ amountCents: amt, memo });
      const qr = qrcode(0, 'M'); qr.addData(l.url); qr.make();
      const sv = qr.createSvgTag({ cellSize: 6, margin: 0, scalable: true }).replace(/fill="black"/g, 'fill="#111114"');
      return `<div class="screen">
        ${top('Payment link', 'close')}
        <div style="text-align:center;margin:4px 0 16px"><div class="kpi" style="font-size:44px">${money(amt)}</div><div class="sub">${memo}</div></div>
        <div class="qr">${sv}<div class="sub" style="margin-top:14px;font-size:14px">Customer scans to pay with card, Apple Pay, Google Pay or bank</div></div>
        <div class="link">${svg('link').replace('<svg', '<svg style="width:18px;height:18px;flex:none"')}<b>${l.url.replace('https://', '')}</b><span style="color:var(--red);font-weight:600">Copy</span></div>
        <div class="row" style="gap:10px;margin-top:16px"><button class="btn" style="flex:1">${svg('msg', '#fff').replace('<svg', '<svg style="width:20px;height:20px"')} Text link</button><button class="btn sec2" style="flex:1;margin:0">${svg('share').replace('<svg', '<svg style="width:20px;height:20px"')} Share</button></div>
        <div class="foot">Link expires in 7 days · You'll get a notification when it's paid</div></div>`;
    },
    async invoice() {
      const items = [['ZZ TEST Brake pads (front)', 1, 14900], ['Labor · 1.5 hr', 1, 18000], ['Shop supplies', 1, 1250]];
      const sub = items.reduce((s, i) => s + i[1] * i[2], 0);
      return `<div class="screen">
        ${top('New invoice', 'close', '<span style="color:var(--mut);font-size:15px">#1043</span>')}
        <div class="sec" style="margin-top:6px">Customer</div>
        <div class="list"><div class="li"><div class="av" style="background:var(--red-soft);color:var(--red);font-weight:700">MR</div><div class="m"><div class="t">ZZ TEST Marcus Reed</div><div class="s">marcus@example.com · (602) 555-0187</div></div><span class="chev">›</span></div></div>
        <div class="sec">Items</div>
        <div class="list">${items.map((i) => `<div class="li"><div class="m"><div class="t" style="font-weight:500">${i[0]}</div><div class="s">Qty ${i[1]}</div></div><div class="amt">${money(i[2])}</div></div>`).join('')}
          <div class="li" style="color:var(--red);font-weight:600">${svg('plus', 'var(--red)').replace('<svg', '<svg style="width:20px;height:20px"')} Add item</div></div>
        <div class="list mt kv"><div class="li"><div class="s">Due</div><div class="v">Dec 13, 2026 (Net 7)</div></div>
          <div class="li"><div class="s">Accept</div><div class="v">Card · Bank (ACH)</div></div>
          <div class="li"><div class="s">Card surcharge</div><div class="v"><span class="toggle on" style="display:inline-block;transform:scale(.8);vertical-align:middle"></span></div></div>
          <div class="li"><div class="s">Reminders</div><div class="v">3 days before, on due date</div></div></div>
        <div class="card mt sum" style="padding:12px 16px"><div class="row between"><span class="sub">Subtotal</span><span>${money(sub)}</span></div>
          <div class="row between"><span class="sub">Tax (8.6%)</span><span>${money(Math.round(sub * 0.086))}</span></div>
          <div class="row between tot"><span>Total due</span><span>${money(sub + Math.round(sub * 0.086))}</span></div></div>
        <div class="row" style="gap:10px;margin-top:16px"><button class="btn sec2" style="flex:1">Preview</button><button class="btn" style="flex:2;margin:0">Send invoice</button></div></div>`;
    },
    async transactions() {
      const all = await P.payments.listTransactions({ filter: S.filter }); const groups = {};
      all.forEach((t) => (groups[fmtDay(t.at)] = groups[fmtDay(t.at)] || []).push(t));
      return `<div class="screen">
        <div class="top"><div style="font-size:30px;font-weight:700;letter-spacing:-.6px">Activity</div>${testPill()}</div>
        <input class="input" placeholder="Search name, amount or last 4" style="height:44px;font-size:16px;background:#fff;margin:6px 0 12px">
        <div class="chips">${[['all', 'All'], ['tap', 'Tap to Pay'], ['card', 'Card'], ['link', 'Links'], ['ach', 'Bank'], ['refunds', 'Refunds']].map(([k, n]) => `<span class="chip ${S.filter === k ? 'on' : ''}" data-filter="${k}">${n}</span>`).join('')}</div>
        ${Object.keys(groups).map((g) => `<div class="sec row between" style="margin-top:12px"><span>${g}</span><span style="text-transform:none;letter-spacing:0">${money(groups[g].filter((t) => t.status !== 'refunded').reduce((s, t) => s + total(t), 0))}</span></div><div class="list">${groups[g].map(txRow).join('')}</div>`).join('')}
      </div>${tabs('tx')}`;
    },
    async tx(q) {
      const t = await P.payments.getTransaction(q.get('id') || 'tx_1001');
      return `<div class="screen">
        ${top('Payment', 'back', svg('share').replace('<svg', '<svg style="width:22px;height:22px"'))}
        <div class="hero-detail"><div class="kpi">${money(total(t))}</div><div style="margin-top:6px">${status(t.status)}</div>
          <div class="sub" style="margin-top:8px">${t.customer} · ${t.memo}</div></div>
        <div class="list kv">
          <div class="li"><div class="s">Date</div><div class="v">${new Date(t.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}, ${fmtTime(t.at)}</div></div>
          <div class="li"><div class="s">Method</div><div class="v">${methodName[t.method]}</div></div>
          <div class="li"><div class="s">Card</div><div class="v">${t.brand} •••• ${t.last4}</div></div>
          <div class="li"><div class="s">Sale</div><div class="v">${money(t.amount)}</div></div>
          ${t.tip ? `<div class="li"><div class="s">Tip</div><div class="v">${money(t.tip)}</div></div>` : ''}
          ${t.surcharge ? `<div class="li"><div class="s">Card surcharge</div><div class="v">${money(t.surcharge)}</div></div>` : ''}
          <div class="li"><div class="s">Receipt</div><div class="v">Texted to (602) •••-0142</div></div></div>
        <div class="sec">Timeline</div>
        <div class="list timeline"><div class="li"><span class="av"></span><div class="m"><div class="t" style="font-weight:500">Payment approved</div><div class="s">${fmtTime(t.at)}</div></div></div>
          <div class="li"><span class="av"></span><div class="m"><div class="t" style="font-weight:500">Receipt sent by text</div><div class="s">${fmtTime(t.at)}</div></div></div>
          <div class="li"><span class="av" style="background:#E2E2E7"></span><div class="m"><div class="t" style="font-weight:500">In tomorrow's deposit</div><div class="s">Arrives by 9:00 AM</div></div></div></div>
        <div class="row" style="gap:10px;margin-top:16px"><button class="btn sec2" style="flex:1;margin:0">${svg('msg').replace('<svg', '<svg style="width:20px;height:20px"')} Resend receipt</button>
          <button class="btn" style="flex:1;margin:0" data-act="refund">${svg('refund', '#fff').replace('<svg', '<svg style="width:20px;height:20px"')} Refund</button></div>
        <div class="foot">Same-day payments can be voided until tonight's cutoff instead of refunded.</div></div>`;
    },
    async deposits() {
      const d = await P.payments.listDeposits(), next = d[0];
      return `<div class="screen">
        <div class="top"><div style="font-size:30px;font-weight:700;letter-spacing:-.6px">Deposits</div>${testPill()}</div>
        <div class="card" style="background:var(--green-soft);box-shadow:none;margin-top:6px"><div class="lbl" style="color:var(--green)">On the way · ${fmtDay(next.arrives)} by 9:00 AM</div>
          <div class="kpi">${money(next.amountCents)}</div><div class="sub" style="color:#2F6B47">${next.count} payments · to Checking •••• ${next.bankLast4}</div></div>
        <div class="row mt" style="gap:12px"><div class="card" style="flex:1;margin:0"><div class="lbl">This week</div><div style="font-size:20px;font-weight:700;margin-top:2px">${money(d.slice(1).reduce((s, x) => s + x.amountCents, 0))}</div></div>
          <div class="card" style="flex:1;margin:0"><div class="lbl">Payout schedule</div><div style="font-size:20px;font-weight:700;margin-top:2px">Next day</div></div></div>
        <div class="sec">History</div>
        <div class="list">${d.map((x) => `<div class="li"><div class="av" style="background:${x.status === 'paid' ? 'var(--green-soft)' : 'var(--amber-soft)'}">${svg('bank', x.status === 'paid' ? 'var(--green)' : 'var(--amber)')}</div>
          <div class="m"><div class="t">${fmtDay(x.arrives)}</div><div class="s">${x.count} payments · •••• ${x.bankLast4}</div></div><div class="amt">${money(x.amountCents)}<small>${x.status === 'paid' ? 'Deposited' : 'On the way'}</small></div></div>`).join('')}</div>
      </div>${tabs('dep')}`;
    },
    async settings() {
      const m = await P.payments.getMerchant(), tap = await P.tap.isSupported();
      const row = (t, v, tog) => `<div class="li"><div class="m"><div class="t" style="font-weight:500">${t}</div></div>${tog !== undefined ? `<span class="toggle ${tog ? 'on' : ''}"></span>` : `<span class="sub">${v || ''}</span><span class="chev">›</span>`}</div>`;
      return `<div class="screen">
        <div class="top"><div style="font-size:30px;font-weight:700;letter-spacing:-.6px">Settings</div>${testPill()}</div>
        <div class="list" style="margin-top:6px"><div class="li"><div class="av" style="width:48px;height:48px;border-radius:14px;background:var(--red-soft);color:var(--red);font-weight:800;font-size:18px">ZM</div>
          <div class="m"><div class="t">${m.dba}</div><div class="s">${m.email} · ${m.city}</div></div><span class="chev">›</span></div></div>
        <div class="sec">Checkout</div>
        <div class="list">${row('Tap to Pay on iPhone', tap.supported ? '<span class="pill g">Ready</span>' : 'Set up')}${row('Card surcharge', m.settings.surcharge.pct.toFixed(1) + '% · credit only')}${row('Tipping', m.settings.tipping.presets.join('%, ') + '%')}${row('Sales tax', '8.6%')}${row('Ask for signature', '', false)}</div>
        <div class="sec">Receipts</div>
        <div class="list">${row('Text receipts', '', true)}${row('Email receipts', '', true)}${row('Receipt branding', 'Logo, footer')}</div>
        <div class="sec">Account</div>
        <div class="list">${row('Deposits &amp; bank account', '•••• 0000')}${row('Team &amp; permissions', '3 people')}${row('Face ID lock', '', true)}${row('Notifications', 'Sales, deposits')}${row('Help &amp; support', '')}</div>
        <button class="btn ghost" style="margin-top:12px">Sign out</button>
        <div class="foot">Paymigo Pay v1.0 (test build)</div></div>${tabs('set')}`;
    },
    async keyed() {
      return `<div class="screen white full">${top('Keyed card', 'back')}
        <div style="text-align:center"><div class="kpi" style="font-size:40px">${money(calc().tot)}</div></div>
        <div class="card mt"><div class="lbl" style="margin-bottom:10px">Card details (secure field)</div><div class="input" style="display:flex;align-items:center;color:var(--mut)">Card number</div>
          <div class="row mt" style="gap:10px"><div class="input" style="flex:1;display:flex;align-items:center;color:var(--mut)">MM / YY</div><div class="input" style="flex:1;display:flex;align-items:center;color:var(--mut)">CVC</div><div class="input" style="flex:1;display:flex;align-items:center;color:var(--mut)">ZIP</div></div>
          <div class="sub" style="font-size:12px;margin-top:10px">Card numbers go straight to the secure payment field and never touch this phone's storage.</div></div>
        <label class="row mt" style="gap:10px"><span class="toggle"></span><span>Save card on file for ZZ TEST customer</span></label>
        <div style="margin-top:auto"><button class="btn" data-act="keyedpay">Charge ${money(calc().tot)}</button></div></div>`;
    },
  };
  const txRow = (t) => `<a class="li" href="#/tx?id=${t.id}" style="text-decoration:none;color:inherit"><div class="av">${svg(methodIcon[t.method], 'var(--ink2)')}</div>
    <div class="m"><div class="t">${t.customer.replace('ZZ TEST ', '')}</div><div class="s">${methodName[t.method]} · ${fmtTime(t.at)}</div></div>
    <div class="amt ${t.status === 'refunded' ? 'strike' : ''}">${money(total(t))}<small>${t.status === 'approved' ? '' : t.status === 'pending' ? 'Pending' : t.status[0].toUpperCase() + t.status.slice(1)}</small></div></a>`;

  async function render() {
    const [path, qs] = (location.hash.slice(2) || 'signin').split('?'); const q = new URLSearchParams(qs || '');
    if (q.get('new')) { S.amountCents = 0; S.tipPct = 0; S.memo = ''; q.delete('new'); history.replaceState(null, '', '#/' + path + (q.toString() ? '?' + q : '')); }
    const fn = R[path] || R.signin;
    app.innerHTML = await fn(q); window.scrollTo(0, 0);
    if (path === 'tap' && !q.get('hold')) runTap();
  }
  async function runTap() {
    const c = calc(); await P.tap.prepare();
    const r = await P.tap.startPayment({ amountCents: c.sub, tipCents: c.tip, surchargeCents: c.sur, reference: 'pos' });
    if (location.hash.indexOf('#/tap') !== 0) return;
    if (r.approved) { S.lastTx = await P.payments.recordTapResult(r); location.hash = '#/approved'; }
  }
  app.addEventListener('click', async (e) => {
    const k = e.target.closest('[data-k]'), act = e.target.closest('[data-act]'), go = e.target.closest('[data-go]'), tip = e.target.closest('[data-tip]'), f = e.target.closest('[data-filter]');
    if (k) { const v = k.dataset.k; let s = String(S.amountCents); s = v === 'del' ? s.slice(0, -1) || '0' : (s + v).slice(0, 9); S.amountCents = +s; return render(); }
    if (tip) { S.tipPct = +tip.dataset.tip; return render(); }
    if (f) { S.filter = f.dataset.filter; return render(); }
    if (act) { const a = act.dataset.act;
      if (a === 'back' || a === 'close') return history.length > 1 ? history.back() : (location.hash = '#/home');
      if (a === 'start') { S.email = $('#em').value; await P.payments.signInStart(S.email); location.hash = '#/signin?step=code'; return; }
      if (a === 'sur') { S.surcharge = !S.surcharge; return render(); }
      if (a === 'refund') { if (confirm('Refund this payment in full?')) { await P.payments.refund(new URLSearchParams(location.hash.split('?')[1]).get('id')); render(); } return; }
      if (a === 'keyedpay') { S.lastTx = await P.payments.chargeKeyed({ amountCents: calc().tot }); location.hash = '#/approved'; return; } }
    if (go) location.hash = go.dataset.go;
  });
  window.addEventListener('hashchange', render); render();
})();

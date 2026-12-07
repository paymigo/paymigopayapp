"""iPhone 14 (390x844 @3x) screenshots of the Paymigo Pay v1 UI in mock/test mode. Local static server only,
no network calls to any payment service. Also runs every screen in WebKit and fails on page errors."""
import pathlib, sys
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "proof" / "screens"; OUT.mkdir(parents=True, exist_ok=True)
BASE = "http://localhost:8765/"
SHOTS = [
    ("01-sign-in", "#/signin"),
    ("02-home", "#/home"),
    ("03-charge-keypad", "#/charge?amt=248500&tip=0&memo=ZZ%20TEST%20Down%20payment%20%C2%B7%202021%20Tacoma"),
    ("04-tap-to-pay", "#/tap?hold=1"),
    ("05-approved-receipt", "#/approved"),
    ("06-payment-link-qr", "#/link?new=1"),
    ("07-new-invoice", "#/invoice"),
    ("08-transactions", "#/transactions"),
    ("09-transaction-detail-refund", "#/tx?id=tx_1001"),
    ("10-deposits", "#/deposits"),
    ("11-settings", "#/settings"),
    ("12-sign-in-code", "#/signin?step=code"),
    ("13-keyed-card", "#/keyed"),
]
STATUS = """(()=>{const s=document.createElement('style');s.textContent=':root{--safe-t:47px!important;--safe-b:34px!important}#sb{position:fixed;top:0;left:0;right:0;height:47px;z-index:99;display:flex;align-items:center;justify-content:space-between;padding:4px 30px 0 44px;font:600 17px -apple-system,Inter,Helvetica,sans-serif;color:#111;pointer-events:none}#sb i{display:inline-block;width:25px;height:12px;border:1.5px solid #111;border-radius:4px;position:relative;margin-left:6px}#sb i::after{content:"";position:absolute;inset:1.5px;right:5px;background:#111;border-radius:2px}';document.head.appendChild(s);const b=document.createElement('div');b.id='sb';b.innerHTML='<span>10:39</span><span style="font-size:13px">●●●● 5G<i></i></span>';document.body.appendChild(b)})()"""
errors = []
with sync_playwright() as p:
    for engine in ("chromium", "webkit"):
        b = getattr(p, engine).launch()
        ctx = b.new_context(**{**p.devices["iPhone 14"], "viewport": {"width": 390, "height": 844}, "screen": {"width": 390, "height": 844}})
        pg = ctx.new_page()
        pg.on("pageerror", lambda e, en=engine: errors.append(f"{en}: {e}"))
        pg.goto(BASE + "#/signin", wait_until="networkidle")
        for name, h in SHOTS:
            if name == "04-tap-to-pay":  # keypad state carries into the Tap to Pay screen, like the real flow
                pg.evaluate("location.hash='#/charge?amt=248500&tip=0'"); pg.wait_for_timeout(250)
            pg.evaluate(f"location.hash={h!r}"); pg.wait_for_timeout(450)
            if engine == "chromium":
                pg.evaluate(STATUS); pg.wait_for_timeout(100)
                pg.evaluate("document.querySelectorAll('.ring').forEach(r=>r.style.setProperty('--x','1'))")
                pg.screenshot(path=str(OUT / f"{name}.png"), animations="disabled"); print("shot", name)
            else:
                assert pg.locator(".screen").count() == 1, f"webkit: {name} did not mount"
        # flow check: real mock Tap to Pay round-trip lands on Approved
        pg.evaluate("location.hash='#/charge?new=1'"); pg.wait_for_timeout(200)
        for k in "4500": pg.click(f'[data-k="{k}"]')
        pg.click('[data-go="#/tap"]'); pg.wait_for_url("**#/approved", timeout=6000)
        print(engine, "flow tap->approved ok:", pg.inner_text(".kpi"))
        b.close()
print("page errors:", errors or "none")
# contact sheet
files = [OUT / f"{n}.png" for n, _ in SHOTS[:11]]
tw, th, pad, cols = 390, 844, 36, 4
rows = (len(files) + cols - 1) // cols
sheet = Image.new("RGB", (cols * (tw + pad) + pad, rows * (th + pad + 40) + pad + 70), "#F6F6F8")
d = ImageDraw.Draw(sheet)
try: f = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 22); f2 = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 18)
except Exception: f = f2 = ImageFont.load_default()
d.text((pad, 24), "Paymigo Pay v1 · merchant app (test mode, ZZ TEST data)", fill="#111114", font=f)
for i, fp in enumerate(files):
    im = Image.open(fp).convert("RGB").resize((tw, th), Image.LANCZOS)
    x, y = pad + (i % cols) * (tw + pad), 80 + (i // cols) * (th + pad + 40)
    sheet.paste(im, (x, y)); d.rectangle([x - 1, y - 1, x + tw, y + th], outline="#DDDDE2")
    d.text((x, y + th + 8), fp.stem[3:].replace("-", " ").capitalize(), fill="#3C3C43", font=f2)
sheet.save(OUT / "00-contact-sheet.png"); print("sheet", OUT / "00-contact-sheet.png")
sys.exit(1 if errors else 0)

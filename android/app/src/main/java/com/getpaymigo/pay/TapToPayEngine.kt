package com.getpaymigo.pay

import android.os.Handler
import android.os.Looper

/**
 * Paymigo Tap to Pay engine contract (Android). The real engine wraps the vendor Tap to Pay SDK once
 * SDK access is granted (see docs/STATUS.md). Card data stays inside the SDK; we only see brand, last 4, auth.
 */
data class TapToPayRequest(val amountCents: Int, val tipCents: Int = 0, val surchargeCents: Int = 0, val reference: String = "pos") {
    val totalCents get() = amountCents + tipCents + surchargeCents
}

data class TapToPayResult(
    val approved: Boolean, val brand: String, val last4: String, val authCode: String,
    val request: TapToPayRequest, val declineReason: String? = null, val mock: Boolean,
)

/** Merchant-facing messages never name a processor or SDK vendor. */
enum class TapToPayError(val code: String, val message: String) {
    NOT_SUPPORTED("NOT_SUPPORTED", "Tap to Pay isn't available on this phone. It needs NFC and Android 10 or newer."),
    NOT_CONFIGURED("NOT_CONFIGURED", "Tap to Pay isn't set up for your account yet."),
    INVALID_AMOUNT("INVALID_AMOUNT", "Enter an amount first."),
    CANCELLED("CANCELLED", "Payment cancelled. Nothing was charged."),
    BUSY("BUSY", "A payment is already in progress."),
}

interface TapToPayEngine {
    fun isSupported(): Pair<Boolean, String?>
    fun prepare(cb: (TapToPayError?) -> Unit)
    fun startPayment(req: TapToPayRequest, cb: (TapToPayResult?, TapToPayError?) -> Unit)
    fun cancel()
}

/** Test-mode engine: approves after a short delay; amounts ending in .13 decline. */
class MockTapToPayEngine(private val delayMs: Long = 1800) : TapToPayEngine {
    private val main = Handler(Looper.getMainLooper())
    private var inFlight = false
    private var cancelled = false
    override fun isSupported() = Pair(true, null)
    override fun prepare(cb: (TapToPayError?) -> Unit) { main.post { cb(null) } }
    override fun startPayment(req: TapToPayRequest, cb: (TapToPayResult?, TapToPayError?) -> Unit) {
        if (req.amountCents <= 0) return cb(null, TapToPayError.INVALID_AMOUNT)
        if (inFlight) return cb(null, TapToPayError.BUSY)
        inFlight = true; cancelled = false
        main.postDelayed({
            inFlight = false
            if (cancelled) cb(null, TapToPayError.CANCELLED) else {
                val decline = req.amountCents % 100 == 13
                cb(TapToPayResult(!decline, "Visa", "4242", if (decline) "" else "TEST01", req, if (decline) "Card declined (test)" else null, true), null)
            }
        }, delayMs)
    }
    override fun cancel() { cancelled = true }
}

/** Placeholder for the SDK-backed engine. Fails closed until the SDK AAR is added and configured. */
class SdkTapToPayEngine : TapToPayEngine {
    override fun isSupported() = Pair(false, "Waiting on SDK access.")
    override fun prepare(cb: (TapToPayError?) -> Unit) = cb(TapToPayError.NOT_CONFIGURED)
    override fun startPayment(req: TapToPayRequest, cb: (TapToPayResult?, TapToPayError?) -> Unit) {
        // TODO(sdk): reader token from paymigo-pay-api /v1/tap/session -> SDK init -> sale(total, tip, surcharge, ref) -> map result
        cb(null, TapToPayError.NOT_CONFIGURED)
    }
    override fun cancel() {}
}

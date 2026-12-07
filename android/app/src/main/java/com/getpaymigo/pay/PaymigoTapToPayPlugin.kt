package com.getpaymigo.pay

import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

/** Capacitor bridge: window.Capacitor.Plugins.PaymigoTapToPay (same API as iOS). */
@CapacitorPlugin(name = "PaymigoTapToPay")
class PaymigoTapToPayPlugin : Plugin() {
    private val engine: TapToPayEngine by lazy {
        if (BuildConfig.TAP_TO_PAY_MODE == "sdk") SdkTapToPayEngine() else MockTapToPayEngine()
    }

    @PluginMethod
    fun isSupported(call: PluginCall) {
        val (ok, reason) = engine.isSupported()
        call.resolve(JSObject().put("supported", ok).put("mock", engine is MockTapToPayEngine).apply { reason?.let { put("reason", it) } })
    }

    @PluginMethod
    fun prepare(call: PluginCall) {
        engine.prepare { err -> if (err == null) call.resolve(JSObject().put("ready", true)) else call.reject(err.message, err.code) }
    }

    @PluginMethod
    fun startPayment(call: PluginCall) {
        val req = TapToPayRequest(call.getInt("amountCents") ?: 0, call.getInt("tipCents") ?: 0, call.getInt("surchargeCents") ?: 0, call.getString("reference") ?: "pos")
        engine.startPayment(req) { res, err ->
            if (res == null) { call.reject((err ?: TapToPayError.NOT_CONFIGURED).message, (err ?: TapToPayError.NOT_CONFIGURED).code); return@startPayment }
            call.resolve(JSObject()
                .put("approved", res.approved).put("brand", res.brand).put("last4", res.last4).put("authCode", res.authCode)
                .put("amountCents", req.amountCents).put("tipCents", req.tipCents).put("surchargeCents", req.surchargeCents)
                .put("totalCents", req.totalCents).put("mock", res.mock).apply { res.declineReason?.let { put("declineReason", it) } })
        }
    }

    @PluginMethod
    fun cancel(call: PluginCall) { engine.cancel(); call.resolve(JSObject().put("cancelled", true)) }
}

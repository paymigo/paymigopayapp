import Foundation
import Capacitor

/// Capacitor bridge: window.Capacitor.Plugins.PaymigoTapToPay
/// JS: isSupported() / prepare() / startPayment({amountCents, tipCents, surchargeCents, reference}) / cancel()
@objc(PaymigoTapToPayPlugin)
public class PaymigoTapToPayPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PaymigoTapToPayPlugin"
    public let jsName = "PaymigoTapToPay"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "isSupported", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "prepare", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "startPayment", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cancel", returnType: CAPPluginReturnPromise),
    ]

    /// Test builds use the mock. Flip PaymigoTapToPayMode to "sdk" in Info.plist once the SDK is linked.
    private lazy var engine: TapToPayEngine = {
        let mode = Bundle.main.object(forInfoDictionaryKey: "PaymigoTapToPayMode") as? String ?? "mock"
        return mode == "sdk" ? SdkTapToPayEngine() : MockTapToPayEngine()
    }()

    @objc func isSupported(_ call: CAPPluginCall) {
        let s = engine.isSupported()
        var out: [String: Any] = ["supported": s.supported, "mock": engine is MockTapToPayEngine]
        if let r = s.reason { out["reason"] = r }
        call.resolve(out)
    }

    @objc func prepare(_ call: CAPPluginCall) {
        engine.prepare { r in
            switch r {
            case .success: call.resolve(["ready": true])
            case .failure(let e): call.reject(e.message, e.code)
            }
        }
    }

    @objc func startPayment(_ call: CAPPluginCall) {
        let req = TapToPayRequest(amountCents: call.getInt("amountCents") ?? 0,
                                  tipCents: call.getInt("tipCents") ?? 0,
                                  surchargeCents: call.getInt("surchargeCents") ?? 0,
                                  reference: call.getString("reference") ?? "pos")
        engine.startPayment(req) { r in
            switch r {
            case .success(let res): call.resolve(res.asDictionary())
            case .failure(let e): call.reject(e.message, e.code)
            }
        }
    }

    @objc func cancel(_ call: CAPPluginCall) {
        engine.cancel()
        call.resolve(["cancelled": true])
    }
}

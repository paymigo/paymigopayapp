import Foundation

/// Paymigo Tap to Pay engine contract. Pure Foundation so it compiles (and is unit-testable) without UIKit.
/// The real engine wraps the vendor Tap to Pay SDK once access + Apple's entitlement are granted
/// (see docs/STATUS.md). Card data never leaves the SDK; we only ever see brand, last 4 and the auth result.
public struct TapToPayRequest: Equatable {
    public let amountCents: Int
    public let tipCents: Int
    public let surchargeCents: Int
    public let reference: String
    public var totalCents: Int { amountCents + tipCents + surchargeCents }
    public init(amountCents: Int, tipCents: Int = 0, surchargeCents: Int = 0, reference: String = "pos") {
        self.amountCents = amountCents; self.tipCents = tipCents; self.surchargeCents = surchargeCents; self.reference = reference
    }
}

public struct TapToPayResult: Equatable {
    public let approved: Bool
    public let brand: String
    public let last4: String
    public let authCode: String
    public let request: TapToPayRequest
    public let declineReason: String?
    public let mock: Bool
    public func asDictionary() -> [String: Any] {
        var d: [String: Any] = ["approved": approved, "brand": brand, "last4": last4, "authCode": authCode,
                                "amountCents": request.amountCents, "tipCents": request.tipCents,
                                "surchargeCents": request.surchargeCents, "totalCents": request.totalCents, "mock": mock]
        if let r = declineReason { d["declineReason"] = r }
        return d
    }
}

public enum TapToPayError: Error, Equatable {
    case notSupported(String)     // device / OS can't do Tap to Pay
    case notConfigured            // SDK credentials or entitlement missing
    case invalidAmount
    case cancelled
    case busy
    public var code: String {
        switch self {
        case .notSupported: return "NOT_SUPPORTED"
        case .notConfigured: return "NOT_CONFIGURED"
        case .invalidAmount: return "INVALID_AMOUNT"
        case .cancelled: return "CANCELLED"
        case .busy: return "BUSY"
        }
    }
    /// Merchant-facing copy. Never names a processor or SDK vendor.
    public var message: String {
        switch self {
        case .notSupported(let why): return "Tap to Pay on iPhone isn't available on this device. \(why)"
        case .notConfigured: return "Tap to Pay isn't set up for your account yet."
        case .invalidAmount: return "Enter an amount first."
        case .cancelled: return "Payment cancelled. Nothing was charged."
        case .busy: return "A payment is already in progress."
        }
    }
}

public protocol TapToPayEngine: AnyObject {
    func isSupported() -> (supported: Bool, reason: String?)
    func prepare(completion: @escaping (Result<Void, TapToPayError>) -> Void)
    func startPayment(_ request: TapToPayRequest, completion: @escaping (Result<TapToPayResult, TapToPayError>) -> Void)
    func cancel()
}

/// Test-mode engine: approves after a short delay. Amounts ending in .13 decline (for UI testing).
public final class MockTapToPayEngine: TapToPayEngine {
    private var inFlight = false
    private var cancelled = false
    private let delay: TimeInterval
    private let queue: DispatchQueue
    public init(delay: TimeInterval = 1.8, queue: DispatchQueue = .main) { self.delay = delay; self.queue = queue }
    public func isSupported() -> (supported: Bool, reason: String?) { (true, nil) }
    public func prepare(completion: @escaping (Result<Void, TapToPayError>) -> Void) { queue.async { completion(.success(())) } }
    public func startPayment(_ request: TapToPayRequest, completion: @escaping (Result<TapToPayResult, TapToPayError>) -> Void) {
        guard request.amountCents > 0 else { return completion(.failure(.invalidAmount)) }
        guard !inFlight else { return completion(.failure(.busy)) }
        inFlight = true; cancelled = false
        queue.asyncAfter(deadline: .now() + delay) { [weak self] in
            guard let self = self else { return }
            self.inFlight = false
            if self.cancelled { return completion(.failure(.cancelled)) }
            let decline = request.amountCents % 100 == 13
            completion(.success(TapToPayResult(approved: !decline, brand: "Visa", last4: "4242", authCode: decline ? "" : "TEST01",
                                               request: request, declineReason: decline ? "Card declined (test)" : nil, mock: true)))
        }
    }
    public func cancel() { cancelled = true }
}

/// Placeholder for the real SDK-backed engine. Fails closed until the SDK is linked and configured.
public final class SdkTapToPayEngine: TapToPayEngine {
    public init() {}
    public func isSupported() -> (supported: Bool, reason: String?) { (false, "Waiting on SDK access and Apple approval.") }
    public func prepare(completion: @escaping (Result<Void, TapToPayError>) -> Void) { completion(.failure(.notConfigured)) }
    public func startPayment(_ request: TapToPayRequest, completion: @escaping (Result<TapToPayResult, TapToPayError>) -> Void) {
        // TODO(sdk): 1) fetch a short-lived reader token from paymigo-pay-api (/v1/tap/session)
        //            2) SDK prepare/connect (ProximityReader under the hood) 3) SDK sale(total, tip, surcharge, reference)
        //            4) map the SDK result to TapToPayResult (brand, last4, authCode only)
        completion(.failure(.notConfigured))
    }
    public func cancel() {}
}

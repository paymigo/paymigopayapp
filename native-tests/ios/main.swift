import Foundation
let e = MockTapToPayEngine(delay: 0.05, queue: DispatchQueue.global())
let g = DispatchGroup(); var out: [String] = []
g.enter(); e.startPayment(TapToPayRequest(amountCents: 4500, tipCents: 0, surchargeCents: 135)) { r in if case .success(let x) = r { out.append("approved=\(x.approved) total=\(x.request.totalCents) last4=\(x.last4)") }; g.leave() }
g.wait()
g.enter(); e.startPayment(TapToPayRequest(amountCents: 1013)) { r in if case .success(let x) = r { out.append("declineTest approved=\(x.approved)") }; g.leave() }
g.wait()
e.startPayment(TapToPayRequest(amountCents: 0)) { r in if case .failure(let err) = r { out.append("zero -> \(err.code)") } }
g.enter(); SdkTapToPayEngine().startPayment(TapToPayRequest(amountCents: 100)) { r in if case .failure(let err) = r { out.append("sdk -> \(err.code)") }; g.leave() }
g.wait(); print(out.joined(separator: "\n"))

import UIKit
import Capacitor

/// Paymigo Pay bridge view controller: registers the in-app PaymigoTapToPay plugin and
/// covers the screen in the app switcher so amounts and customer names aren't in the snapshot.
final class MainViewController: CAPBridgeViewController {
    private var privacyCover: UIView?

    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        bridge?.registerPluginInstance(PaymigoTapToPayPlugin())
        webView?.scrollView.contentInsetAdjustmentBehavior = .never
        webView?.isOpaque = false
        webView?.backgroundColor = .white
        let nc = NotificationCenter.default
        nc.addObserver(self, selector: #selector(cover), name: UIApplication.willResignActiveNotification, object: nil)
        nc.addObserver(self, selector: #selector(uncover), name: UIApplication.didBecomeActiveNotification, object: nil)
    }

    @objc private func cover() {
        guard privacyCover == nil else { return }
        let v = UIView(frame: view.bounds)
        v.backgroundColor = .white
        v.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(v)
        privacyCover = v
    }

    @objc private func uncover() {
        privacyCover?.removeFromSuperview()
        privacyCover = nil
    }
}

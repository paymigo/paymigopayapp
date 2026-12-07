package com.getpaymigo.pay;

import android.os.Bundle;
import android.view.WindowManager;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

/** Paymigo Pay: registers the in-app Tap to Pay plugin; FLAG_SECURE keeps amounts/customers out of screenshots and recents. */
public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(PaymigoTapToPayPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        if (!BuildConfig.DEBUG) getWindow().setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE);
    }
}

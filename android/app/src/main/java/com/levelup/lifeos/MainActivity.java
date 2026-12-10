package com.levelup.lifeos;

import android.content.Intent;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(ExactAlarmPlugin.class);
        registerPlugin(StepCounterPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        routeFromIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        routeFromIntent(intent);
    }

    private void routeFromIntent(Intent intent) {
        if (intent == null) return;
        String targetRoute = intent.getStringExtra("levelup_route");
        if (targetRoute != null && !targetRoute.isEmpty() && getBridge() != null) {
            final String safeRoute = targetRoute.replace("'", "");
            getBridge().getWebView().post(() ->
                getBridge().getWebView().evaluateJavascript(
                    "window.location.hash = '#" + safeRoute + "';",
                    null
                )
            );
        }
    }
}

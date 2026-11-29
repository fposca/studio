package ar.com.neonboy.neonkart;

import android.os.Bundle;
import android.view.WindowManager;
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private boolean immersive = true;
    @Override public void onCreate(Bundle savedInstanceState) {
        registerPlugin(KartDisplayPlugin.class);
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() {
                if (getBridge() != null) getBridge().triggerWindowJSEvent("neonkart-back");
            }
        });
        applySystemBars();
    }
    @Override public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) applySystemBars();
    }
    @Override public void onPause() {
        if (getBridge() != null) getBridge().triggerWindowJSEvent("neonkart-pause");
        super.onPause();
    }
    public boolean isFullscreen() { return immersive; }
    public void setFullscreen(boolean enabled) { immersive = enabled; applySystemBars(); }
    private void applySystemBars() {
        WindowCompat.setDecorFitsSystemWindows(getWindow(), !immersive);
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (immersive) controller.hide(WindowInsetsCompat.Type.systemBars());
        else controller.show(WindowInsetsCompat.Type.systemBars());
        controller.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
    }
}

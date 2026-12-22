package toys.omid.golyapooch;

import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
import android.view.ViewGroup;
import android.view.ViewTreeObserver;
import android.webkit.WebView;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import java.util.ArrayList;
import java.util.List;

public class MainActivity extends BridgeActivity {

    /** Last resort if the web app never reports its first screen. */
    private static final long SPLASH_FAILSAFE_MS = 12000;

    private BrandedSplash splashOverlay;
    private volatile boolean overlayReady;
    private volatile boolean splashReleased;
    private boolean revealStarted;
    private boolean revealDone;
    private boolean leaving;
    private final List<Runnable> afterSplash = new ArrayList<>();
    private long launchAt;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        launchAt = SystemClock.uptimeMillis();
        SplashScreen splashScreen = SplashScreen.installSplashScreen(this);
        // Hold the system splash only until the matching overlay has drawn.
        // The WebView can keep loading underneath that overlay.
        splashScreen.setKeepOnScreenCondition(() -> !overlayReady && !splashReleased);
        splashScreen.setOnExitAnimationListener(provider -> {
            // The overlay's hold frame matches this one, so drop the system splash
            // without a fade (that would double the logo) and grow into the poster.
            provider.remove();
            revealSplash();
        });

        // Hide the bars before Capacitor inflates the WebView. Waiting until
        // after super.onCreate leaves the status bar on the first splash frames.
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);
        hideSystemBars();

        registerPlugin(GamePlugin.class);
        super.onCreate(savedInstanceState);
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);
        hideSystemBars();
        getWindow().getDecorView().post(this::hideSystemBars);
        // Capacitor's StatusBar plugin reapplies window flags while the bridge starts.
        getWindow().getDecorView().postDelayed(this::hideSystemBars, 40);
        getWindow().getDecorView().postDelayed(this::hideSystemBars, 160);
        polishWebView();
        showSplashOverlay();
        getWindow().getDecorView().postDelayed(this::hideSplashOverlay, SPLASH_FAILSAFE_MS);
        // Capacitor plugins can restore the bars after the first hide.
        hideSystemBarsDuringLaunch();
    }

    /** Keep the launch frames immersive until the branded splash has handed off. */
    private void hideSystemBarsDuringLaunch() {
        hideSystemBars();
        if (!splashReleased && SystemClock.uptimeMillis() - launchAt < 8000) {
            getWindow().getDecorView().postDelayed(this::hideSystemBarsDuringLaunch, 48);
        }
    }

    @Override
    public void onAttachedToWindow() {
        super.onAttachedToWindow();
        hideSystemBars();
    }

    /** The branded poster, held on the system splash frame until the reveal. */
    private void showSplashOverlay() {
        ViewGroup content = findViewById(android.R.id.content);
        boolean english = "en".equals(GamePlugin.savedLanguage(this));
        splashOverlay = new BrandedSplash(
            this,
            getString(english ? R.string.splash_tagline_en : R.string.splash_tagline_fa)
        );
        content.addView(
            splashOverlay,
            new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        );
        splashOverlay.getViewTreeObserver().addOnPreDrawListener(
            new ViewTreeObserver.OnPreDrawListener() {
                @Override
                public boolean onPreDraw() {
                    if (splashOverlay != null) {
                        splashOverlay.getViewTreeObserver().removeOnPreDrawListener(this);
                    }
                    overlayReady = true;
                    hideSystemBars();
                    return true;
                }
            }
        );
        hideSystemBars();
    }

    private void revealSplash() {
        if (revealStarted || splashOverlay == null) return;
        revealStarted = true;
        splashOverlay.reveal(() -> {
            revealDone = true;
            if (splashReleased) leaveSplash();
        });
    }

    public void hideSplashOverlay() {
        hideSplashOverlay(null);
    }

    /** The web app has painted its first screen: slide the poster away. */
    public void hideSplashOverlay(Runnable afterRemoved) {
        splashReleased = true;
        runOnUiThread(() -> {
            if (splashOverlay == null) {
                if (afterRemoved != null) afterRemoved.run();
                return;
            }
            if (afterRemoved != null) afterSplash.add(afterRemoved);
            // Without a system splash there was no exit callback to start the reveal.
            if (!revealStarted) revealSplash();
            else if (revealDone) leaveSplash();
        });
    }

    private void leaveSplash() {
        if (leaving || splashOverlay == null) return;
        leaving = true;
        BrandedSplash overlay = splashOverlay;
        overlay.leave(() -> {
            ViewGroup parent = (ViewGroup) overlay.getParent();
            if (parent != null) parent.removeView(overlay);
            splashOverlay = null;
            for (Runnable callback : afterSplash) callback.run();
            afterSplash.clear();
        });
    }

    @Override
    public void onResume() {
        super.onResume();
        hideSystemBarsSoon();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemBarsSoon();
    }

    /** System dialogs can restore the bars a beat after focus returns. */
    private void hideSystemBarsSoon() {
        hideSystemBars();
        getWindow().getDecorView().post(this::hideSystemBars);
        getWindow().getDecorView().postDelayed(this::hideSystemBars, 350);
    }

    /** Hide status and navigation bars; a swipe from the edge still reveals them briefly. */
    private void hideSystemBars() {
        WindowInsetsControllerCompat controller =
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        controller.setSystemBarsBehavior(
            WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        );
        controller.hide(WindowInsetsCompat.Type.systemBars());
    }

    private void polishWebView() {
        WebView webView = getBridge() != null ? getBridge().getWebView() : null;
        if (webView == null) return;
        webView.setBackgroundColor(Color.parseColor("#A63232"));
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);
        webView.setLongClickable(true);
    }
}

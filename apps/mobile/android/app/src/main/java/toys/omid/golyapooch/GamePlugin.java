package toys.omid.golyapooch;

import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.view.WindowManager;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "GameNative")
public class GamePlugin extends Plugin {

    private static final String PREFS = "game";
    private static final String LANGUAGE = "lang";

    /** The app language, kept natively so the splash speaks it before the web app loads. */
    static String savedLanguage(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(LANGUAGE, "fa");
    }

    @PluginMethod
    public void setLanguage(PluginCall call) {
        String language = "en".equals(call.getString("language")) ? "en" : "fa";
        getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(LANGUAGE, language).commit();
        call.resolve();
    }

    @PluginMethod
    public void setKeepAwake(PluginCall call) {
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", false));
        getActivity()
            .runOnUiThread(() -> {
                if (enabled) {
                    getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                } else {
                    getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                }
            });
        call.resolve();
    }

    @PluginMethod
    public void hideSplashOverlay(PluginCall call) {
        if (getActivity() instanceof MainActivity) {
            ((MainActivity) getActivity()).hideSplashOverlay(call::resolve);
            return;
        }
        call.resolve();
    }

    @PluginMethod
    public void copyText(PluginCall call) {
        String text = call.getString("text", "");
        getActivity().runOnUiThread(() -> {
            ClipboardManager clipboard =
                (ClipboardManager) getContext().getSystemService(Context.CLIPBOARD_SERVICE);
            clipboard.setPrimaryClip(ClipData.newPlainText("room-code", text));
            call.resolve();
        });
    }
}

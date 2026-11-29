package ar.com.neonboy.neonkart;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "KartDisplay")
public class KartDisplayPlugin extends Plugin {
    @PluginMethod
    public void getState(PluginCall call) {
        JSObject result = new JSObject();
        result.put("fullscreen", ((MainActivity) getActivity()).isFullscreen());
        call.resolve(result);
    }

    @PluginMethod
    public void setFullscreen(PluginCall call) {
        Boolean enabled = call.getBoolean("enabled");
        if (enabled == null) {
            call.reject("Falta enabled");
            return;
        }
        getActivity().runOnUiThread(() -> {
            ((MainActivity) getActivity()).setFullscreen(enabled);
            JSObject result = new JSObject();
            result.put("fullscreen", ((MainActivity) getActivity()).isFullscreen());
            call.resolve(result);
        });
    }
}

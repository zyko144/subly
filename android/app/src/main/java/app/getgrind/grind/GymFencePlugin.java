package app.getgrind.grind;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import com.google.android.gms.location.Geofence;
import com.google.android.gms.location.GeofencingClient;
import com.google.android.gms.location.GeofencingRequest;
import com.google.android.gms.location.LocationServices;
import java.text.SimpleDateFormat;
import java.util.Collections;
import java.util.Date;
import java.util.Locale;

/**
 * Détection de la salle en arrière-plan (géorepérage Android).
 * Android prévient GymFenceReceiver quand on entre dans la zone, même appli fermée.
 */
@CapacitorPlugin(
    name = "GymFence",
    permissions = {
        @Permission(alias = "location", strings = { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }),
        @Permission(alias = "background", strings = { Manifest.permission.ACCESS_BACKGROUND_LOCATION }),
        @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS })
    }
)
public class GymFencePlugin extends Plugin {

    static final String PREFS = "grind.gymfence";
    static final String FENCE_ID = "grind.gym";

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static String today() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    }

    @PluginMethod
    public void start(PluginCall call) {
        Double lat = call.getDouble("lat"), lng = call.getDouble("lng");
        if (lat == null || lng == null) {
            call.reject("Position de la salle manquante");
            return;
        }
        double radius = Math.max(100, call.getDouble("radius", 150.0));
        prefs(getContext()).edit()
            .putFloat("lat", lat.floatValue())
            .putFloat("lng", lng.floatValue())
            .putFloat("radius", (float) radius)
            .putString("name", call.getString("name", "ta salle"))
            .apply();
        if (getPermissionState("location") != PermissionState.GRANTED) {
            requestPermissionForAlias("location", call, "afterLocation");
        } else {
            afterLocation(call);
        }
    }

    @PermissionCallback
    private void afterLocation(PluginCall call) {
        if (getPermissionState("location") != PermissionState.GRANTED) {
            call.resolve(result(false));
            return;
        }
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != PermissionState.GRANTED) {
            requestPermissionForAlias("notifications", call, "afterNotifications");
            return;
        }
        afterNotifications(call);
    }

    @PermissionCallback
    private void afterNotifications(PluginCall call) {
        // « Toujours autoriser » : Android l'envoie vers les réglages, à demander après la position normale
        if (getPermissionState("background") != PermissionState.GRANTED && !prefs(getContext()).getBoolean("askedBg", false)) {
            prefs(getContext()).edit().putBoolean("askedBg", true).apply();
            requestPermissionForAlias("background", call, "afterBackground");
            return;
        }
        afterBackground(call);
    }

    @PermissionCallback
    private void afterBackground(PluginCall call) {
        boolean ok = register(getContext());
        call.resolve(result(ok && getPermissionState("background") == PermissionState.GRANTED));
    }

    @PluginMethod
    public void stop(PluginCall call) {
        LocationServices.getGeofencingClient(getContext()).removeGeofences(Collections.singletonList(FENCE_ID));
        prefs(getContext()).edit().remove("lat").remove("lng").apply();
        call.resolve();
    }

    @PluginMethod
    public void consumeArrival(PluginCall call) {
        SharedPreferences p = prefs(getContext());
        long at = p.getLong("arrivedAt", 0);
        p.edit().remove("arrivedAt").apply();
        boolean recent = at > 0 && System.currentTimeMillis() - at < 4L * 3600 * 1000
            && new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(at)).equals(today());
        JSObject r = new JSObject();
        r.put("arrived", recent);
        call.resolve(r);
    }

    @PluginMethod
    public void setDoneDay(PluginCall call) {
        prefs(getContext()).edit().putString("doneDay", call.getString("day", today())).apply();
        call.resolve();
    }

    private JSObject result(boolean granted) {
        JSObject r = new JSObject();
        r.put("granted", granted);
        return r;
    }

    // Enregistre la zone de la salle (aussi rappelé au redémarrage du téléphone)
    @SuppressLint("MissingPermission")
    static boolean register(Context c) {
        SharedPreferences p = prefs(c);
        if (!p.contains("lat")) return false;
        if (ContextCompat.checkSelfPermission(c, Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) return false;
        Geofence fence = new Geofence.Builder()
            .setRequestId(FENCE_ID)
            .setCircularRegion(p.getFloat("lat", 0), p.getFloat("lng", 0), p.getFloat("radius", 150))
            .setExpirationDuration(Geofence.NEVER_EXPIRE)
            .setTransitionTypes(Geofence.GEOFENCE_TRANSITION_ENTER)
            .setLoiteringDelay(60000)
            .build();
        GeofencingRequest req = new GeofencingRequest.Builder()
            .setInitialTrigger(0)
            .addGeofence(fence)
            .build();
        Intent i = new Intent(c, GymFenceReceiver.class);
        PendingIntent pi = PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_MUTABLE);
        GeofencingClient client = LocationServices.getGeofencingClient(c);
        client.removeGeofences(pi);
        client.addGeofences(req, pi);
        return true;
    }
}

package app.getgrind.grind;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import com.google.android.gms.location.Geofence;
import com.google.android.gms.location.GeofencingEvent;

/** Arrivée à la salle : on note l'heure et on envoie « T'es à la salle 💪 » (une fois par jour). */
public class GymFenceReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context c, Intent intent) {
        // Téléphone redémarré : Android oublie les zones, on les remet
        if (Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) {
            GymFencePlugin.register(c);
            return;
        }
        GeofencingEvent e = GeofencingEvent.fromIntent(intent);
        if (e == null || e.hasError() || e.getGeofenceTransition() != Geofence.GEOFENCE_TRANSITION_ENTER) return;

        SharedPreferences p = GymFencePlugin.prefs(c);
        String day = GymFencePlugin.today();
        p.edit().putLong("arrivedAt", System.currentTimeMillis()).apply();
        if (day.equals(p.getString("doneDay", "")) || day.equals(p.getString("notifiedDay", ""))) return;
        p.edit().putString("notifiedDay", day).apply();

        if (Build.VERSION.SDK_INT >= 33 && ContextCompat.checkSelfPermission(c, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return;
        String channel = "grind_gym";
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel(channel, "Arrivée à la salle", NotificationManager.IMPORTANCE_HIGH);
            c.getSystemService(NotificationManager.class).createNotificationChannel(ch);
        }
        Intent open = new Intent(c, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(c, 1, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder b = new NotificationCompat.Builder(c, channel)
            .setSmallIcon(R.drawable.ic_stat_grind)
            .setColor(0xFFFF6A00)
            .setContentTitle("T'es à la salle 💪")
            .setContentText("Valide ta séance en un tap pour garder ta série 🔥")
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setContentIntent(pi);
        try { NotificationManagerCompat.from(c).notify(4242, b.build()); } catch (SecurityException ignored) {}
    }
}

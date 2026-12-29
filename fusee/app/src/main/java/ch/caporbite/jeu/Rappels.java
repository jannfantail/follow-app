package ch.caporbite.jeu;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

import org.json.JSONArray;

/** Rappels pendant l'absence du joueur : une alarme par message, toutes effacées au retour dans le jeu. */
public class Rappels extends BroadcastReceiver {
    private static final int MAX = 6;
    private static final String CANAL = "base";

    private static PendingIntent alarm(Context c, int i, String title, String text) {
        Intent in = new Intent(c, Rappels.class).putExtra("i", i).putExtra("t", title).putExtra("x", text);
        return PendingIntent.getBroadcast(c, i, in, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void cancel(Context c) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        for (int i = 0; i < MAX; i++) am.cancel(alarm(c, i, "", ""));
    }

    static void clear(Context c) {
        cancel(c);
        c.getSystemService(NotificationManager.class).cancelAll();
    }

    /** json : [[minutes, titre, texte], …] ; une liste vide annule tout. */
    static void plan(Context c, String json) {
        cancel(c);
        try {
            JSONArray l = new JSONArray(json);
            AlarmManager am = c.getSystemService(AlarmManager.class);
            for (int i = 0; i < Math.min(MAX, l.length()); i++) {
                JSONArray x = l.getJSONArray(i);
                long at = System.currentTimeMillis() + Math.max(1, x.getLong(0)) * 60000;
                am.set(AlarmManager.RTC_WAKEUP, at, alarm(c, i, x.getString(1), x.getString(2)));
            }
        } catch (Exception e) {
            // les rappels sont facultatifs : le jeu continue sans eux
        }
    }

    @Override
    public void onReceive(Context c, Intent in) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel(CANAL, "Nouvelles de la base", NotificationManager.IMPORTANCE_DEFAULT));
        PendingIntent open = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE);
        String text = in.getStringExtra("x");
        nm.notify(in.getIntExtra("i", 0), new Notification.Builder(c, CANAL)
                .setSmallIcon(R.drawable.ic_rappel).setColor(0xFFD5361C).setContentTitle(in.getStringExtra("t")).setContentText(text)
                .setStyle(new Notification.BigTextStyle().bigText(text)).setContentIntent(open).setAutoCancel(true).build());
    }
}

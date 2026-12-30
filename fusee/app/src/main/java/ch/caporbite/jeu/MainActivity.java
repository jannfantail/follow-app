package ch.caporbite.jeu;

import android.app.Activity;
import android.content.Intent;
import android.content.ClipboardManager;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.provider.MediaStore;
import android.speech.tts.TextToSpeech;
import android.util.Base64;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.OutputStream;
import java.util.Locale;

/** Affiche le jeu en plein écran et le tient à jour (voir Updater). */
public class MainActivity extends Activity {
    // Même adresse que l'ancienne version : la partie enregistrée est conservée.
    private static final String PAGE = "file:///android_asset/index.html";
    private static final long EVERY = 30 * 60 * 1000;

    private WebView web;
    private Updater updater;
    private boolean ready, checking, away;
    private long lastCheck = -EVERY;
    private static long lastGone = -60000;
    private TextToSpeech voice;
    private volatile boolean canSpeak;
    private volatile String received = "";
    private ClipboardManager clip;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        updater = new Updater(this);
        clip = getSystemService(ClipboardManager.class);
        if (state == null) receive(getIntent());
        web = new WebView(this);
        web.setBackgroundColor(0xFF0F3B46);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true); // sauvegarde de la partie
        s.setBlockNetworkLoads(true); // la page n'a jamais accès au réseau, seul Updater s'en sert
        s.setTextZoom(100);
        web.addJavascriptInterface(new Bridge(), "CapAndroid"); // la page n'affiche que le jeu, jamais un site
        web.setWebViewClient(new Page());
        setContentView(web);
        load();
        voice = new TextToSpeech(getApplicationContext(), ok -> {
            if (ok != TextToSpeech.SUCCESS || voice == null) return;
            canSpeak = voice.setLanguage(Locale.FRENCH) >= TextToSpeech.LANG_AVAILABLE;
            voice.setSpeechRate(1.15f);
        });
    }

    /** Appelé par le jeu (ui.js) pour les rappels, la voix et les photos. */
    private final class Bridge {
        @JavascriptInterface
        public void plan(String json) {
            Rappels.plan(getApplicationContext(), json);
        }

        /** Voix du compte à rebours, avec la voix française du téléphone. */
        @JavascriptInterface
        public void say(String text) {
            TextToSpeech v = voice;
            if (v != null && canSpeak) v.speak(text, TextToSpeech.QUEUE_FLUSH, null, "jeu");
        }

        /** Envoie la partie vers un autre appareil : Quick Share, e-mail, messagerie. */
        @JavascriptInterface
        public void share(String text) {
            Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_SUBJECT, "Ma partie Cap Orbite").putExtra(Intent.EXTRA_TEXT, text);
            runOnUiThread(() -> startActivity(Intent.createChooser(i, "Envoyer ma partie")));
        }

        /** Texte copié, lu seulement quand le joueur touche « Coller ». */
        @JavascriptInterface
        public String paste() {
            ClipData d = clip == null ? null : clip.getPrimaryClip();
            CharSequence x = d == null || d.getItemCount() == 0 ? null : d.getItemAt(0).coerceToText(getApplicationContext());
            return x == null ? "" : x.toString();
        }

        /** Partie reçue par le menu Partager d'Android, une seule fois. */
        @JavascriptInterface
        public String received() {
            String x = received;
            received = "";
            return x;
        }

        /** Range une photo (JPEG en base64) dans la galerie ; sans autorisation à demander depuis Android 10. */
        @JavascriptInterface
        public boolean photo(String jpeg) {
            if (Build.VERSION.SDK_INT < 29) return false;
            ContentResolver r = getContentResolver();
            Uri u = null;
            try {
                ContentValues c = new ContentValues();
                c.put(MediaStore.MediaColumns.DISPLAY_NAME, "cap-orbite-" + System.currentTimeMillis() + ".jpg");
                c.put(MediaStore.MediaColumns.MIME_TYPE, "image/jpeg");
                c.put(MediaStore.MediaColumns.RELATIVE_PATH, "Pictures/Cap Orbite");
                u = r.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, c);
                if (u == null) return false;
                try (OutputStream o = r.openOutputStream(u)) {
                    o.write(Base64.decode(jpeg, Base64.DEFAULT));
                }
                return true;
            } catch (Exception e) {
                if (u != null) r.delete(u, null, null);
                return false;
            }
        }

        @JavascriptInterface
        public void ask() {
            if (Build.VERSION.SDK_INT >= 33) runOnUiThread(() -> requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 1));
        }
    }

    /** Une partie envoyée depuis un autre appareil ; le jeu demande confirmation avant de la charger. */
    private void receive(Intent i) {
        if (i == null || !Intent.ACTION_SEND.equals(i.getAction())) return;
        String text = i.getStringExtra(Intent.EXTRA_TEXT);
        if (text != null && text.length() < 2_000_000) received = text;
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        receive(i);
        if (web != null) web.evaluateJavascript("window.capOrbite && capOrbite.receive && capOrbite.receive()", null);
    }

    private final class Page extends WebViewClient {
        @Override
        public void onPageFinished(WebView v, String url) {
            v.evaluateJavascript("!!window.capOrbite", ok -> {
                // une mise à jour qui ne démarre pas est abandonnée
                if (!"true".equals(ok) && updater.reject()) load();
            });
        }

        /** Android a coupé le moteur d'affichage (souvent faute de mémoire) : on relance le jeu au lieu de planter. */
        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail detail) {
            long now = SystemClock.elapsedRealtime();
            boolean again = now - lastGone < 30000;
            lastGone = now;
            ((ViewGroup) v.getParent()).removeView(v);
            v.destroy();
            web = null;
            if (again && detail.didCrash() && !updater.reject()) finish(); else recreate();
            return true;
        }
    }

    private void load() {
        ready = false;
        if (web != null) web.loadDataWithBaseURL(PAGE, updater.html(), "text/html", "utf-8", PAGE);
    }

    private void check() {
        long now = SystemClock.elapsedRealtime();
        if (checking || ready || now - lastCheck < EVERY) return;
        checking = true;
        lastCheck = now;
        new Thread(() -> {
            boolean found = updater.check();
            runOnUiThread(() -> {
                checking = false;
                ready |= found;
                if (found && web != null && !isDestroyed()) web.evaluateJavascript("window.capOrbite && capOrbite.updateReady && capOrbite.updateReady()", null);
            });
        }).start();
    }

    /** Retour : ferme la fenêtre ouverte, passe la cinématique ou revient à la base ; sinon le jeu passe en arrière-plan. */
    @Override
    public void onBackPressed() {
        if (web == null) { moveTaskToBack(true); return; }
        web.evaluateJavascript("!!(window.capOrbite && capOrbite.goBack && capOrbite.goBack())", done -> {
            if (!"true".equals(done)) moveTaskToBack(true);
        });
    }

    @Override
    protected void onPause() {
        away = true;
        // le jeu note l'heure de départ et prépare ses rappels, puis le temps et le son s'arrêtent
        if (web != null) web.evaluateJavascript("window.capOrbite && capOrbite.sleep && (capOrbite.sleep(), 1)", x -> {
            if (away && web != null) web.onPause();
        });
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        away = false;
        Rappels.clear(this);
        if (web == null) return;
        web.onResume();
        web.evaluateJavascript("window.capOrbite && capOrbite.wake && (capOrbite.wake(), 1)", null);
        // au retour dans le jeu : enregistrer la partie puis passer à la nouvelle version,
        // sauf pendant un lancement
        if (ready) web.evaluateJavascript("!!(window.capOrbite && !capOrbite.flight && (capOrbite.save(), true))", ok -> {
            if ("true".equals(ok)) load();
        });
        check();
    }

    @Override
    protected void onDestroy() {
        if (web != null) web.destroy();
        TextToSpeech v = voice;
        voice = null;
        if (v != null) v.shutdown();
        super.onDestroy();
    }
}

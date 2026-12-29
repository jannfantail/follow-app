package ch.caporbite.jeu;

import android.app.Activity;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.ViewGroup;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Affiche le jeu en plein écran et le tient à jour (voir Updater). */
public class MainActivity extends Activity {
    // Même adresse que l'ancienne version : la partie enregistrée est conservée.
    private static final String PAGE = "file:///android_asset/index.html";
    private static final long EVERY = 30 * 60 * 1000;

    private WebView web;
    private Updater updater;
    private boolean ready, checking;
    private long lastCheck = -EVERY;
    private static long lastGone = -60000;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        updater = new Updater(this);
        web = new WebView(this);
        web.setBackgroundColor(0xFF0F3B46);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true); // sauvegarde de la partie
        s.setBlockNetworkLoads(true); // la page n'a jamais accès au réseau, seul Updater s'en sert
        s.setTextZoom(100);
        web.setWebViewClient(new Page());
        setContentView(web);
        load();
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

    @Override
    protected void onPause() {
        if (web != null) web.onPause(); // met le temps du jeu et le son en pause
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web == null) return;
        web.onResume();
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
        super.onDestroy();
    }
}

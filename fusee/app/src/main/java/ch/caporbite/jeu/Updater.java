package ch.caporbite.jeu;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

/**
 * Met à jour le contenu du jeu (fusee/web) sans réinstaller l'app.
 * version.json décrit la version et l'empreinte SHA-256 de chaque fichier ;
 * rien n'est appliqué si une seule empreinte ne correspond pas.
 */
final class Updater {
    /** main d'abord, puis la branche de développement tant qu'elle n'y est pas fusionnée. */
    static final String[] SOURCES = {
            "https://raw.githubusercontent.com/jannfantail/follow-app/main/fusee/web/",
            "https://raw.githubusercontent.com/jannfantail/follow-app/claude/eloquent-curie-sl4kis/fusee/web/",
    };
    /** Version de la coque Android : un contenu plus exigeant est ignoré. */
    static final int SHELL = 1;
    private static final int MAX_BYTES = 8 * 1024 * 1024;

    private final Context ctx;
    private final SharedPreferences prefs;
    private final File page;

    Updater(Context ctx) {
        this.ctx = ctx.getApplicationContext();
        prefs = this.ctx.getSharedPreferences("maj", Context.MODE_PRIVATE);
        page = new File(this.ctx.getFilesDir(), "jeu.html");
    }

    private int bundled() throws Exception {
        return new JSONObject(text(readAll(ctx.getAssets().open("version.json")))).getInt("v");
    }

    /** Version téléchargée utilisable, ou 0 si celle de l'APK est au moins aussi récente. */
    private int downloaded() throws Exception {
        int v = prefs.getInt("v", 0);
        return v > bundled() && page.isFile() ? v : 0;
    }

    /** Page complète à afficher : la plus récente entre l'APK et le téléchargement. */
    String html() {
        try {
            if (downloaded() > 0) return text(readAll(new FileInputStream(page)));
        } catch (Exception e) {
            reject();
        }
        try {
            JSONObject m = new JSONObject(text(readAll(ctx.getAssets().open("version.json"))));
            return assemble(m, name -> readAll(ctx.getAssets().open(name)), false);
        } catch (Exception e) {
            throw new IllegalStateException("Contenu du jeu illisible", e);
        }
    }

    /** La version téléchargée ne démarre pas : on l'écarte définitivement. Vrai s'il y en avait une. */
    boolean reject() {
        int v = prefs.getInt("v", 0);
        if (v == 0) return false;
        prefs.edit().remove("v").putInt("bad", v).commit();
        page.delete();
        return true;
    }

    /** À appeler hors du fil principal. Vrai si une nouvelle version vient d'être enregistrée. */
    boolean check() {
        for (String base : SOURCES) {
            try {
                JSONObject m = new JSONObject(text(get(base + "version.json")));
                int v = m.getInt("v");
                if (v <= Math.max(bundled(), prefs.getInt("v", 0)) || v == prefs.getInt("bad", 0)
                        || m.optInt("shell", 1) > SHELL) continue;
                byte[] html = assemble(m, name -> get(base + Uri.encode(name)), true).getBytes(StandardCharsets.UTF_8);
                File tmp = new File(page.getPath() + ".tmp");
                try (FileOutputStream o = new FileOutputStream(tmp)) {
                    o.write(html);
                    o.getFD().sync();
                }
                if (!tmp.renameTo(page)) throw new IOException("Enregistrement impossible");
                prefs.edit().putInt("v", v).commit();
                return true;
            } catch (Exception e) {
                // hors ligne, source absente ou fichiers incohérents : on réessaiera plus tard
            }
        }
        return false;
    }

    private interface Source { byte[] read(String name) throws Exception; }

    /** Intègre les scripts dans index.html pour n'avoir qu'un seul fichier à enregistrer. */
    private static String assemble(JSONObject m, Source src, boolean verify) throws Exception {
        JSONObject files = m.getJSONObject("files");
        JSONArray names = files.names();
        String html = null;
        for (int pass = 0; pass < 2; pass++) {
            for (int i = 0; i < names.length(); i++) {
                String name = names.getString(i);
                if ((pass == 0) != name.equals("index.html")) continue;
                byte[] data = src.read(name);
                if (verify && !sha256(data).equals(files.getString(name))) throw new IOException("Empreinte incorrecte : " + name);
                if (pass == 0) { html = text(data); continue; }
                String tag = "<script src=\"" + name + "\"></script>";
                if (html == null || !html.contains(tag)) throw new IOException("Script inattendu : " + name);
                html = html.replace(tag, "<script>\n" + text(data) + "\n</script>");
            }
        }
        if (html == null || html.contains("<script src=")) throw new IOException("Page incomplète");
        return html;
    }

    private static byte[] get(String url) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(8000);
        c.setReadTimeout(15000);
        c.setUseCaches(false);
        try {
            if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode());
            return readAll(c.getInputStream());
        } finally {
            c.disconnect();
        }
    }

    private static byte[] readAll(InputStream in) throws IOException {
        try (InputStream i = in) {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] b = new byte[16384];
            for (int n; (n = i.read(b)) > 0; ) {
                o.write(b, 0, n);
                if (o.size() > MAX_BYTES) throw new IOException("Fichier trop gros");
            }
            return o.toByteArray();
        }
    }

    private static String text(byte[] b) { return new String(b, StandardCharsets.UTF_8); }

    private static String sha256(byte[] b) throws Exception {
        StringBuilder s = new StringBuilder();
        for (byte x : MessageDigest.getInstance("SHA-256").digest(b)) s.append(String.format("%02x", x & 0xff));
        return s.toString();
    }
}

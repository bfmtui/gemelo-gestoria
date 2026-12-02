package es.bfm.gemelo;

import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

public class MainActivity extends Activity {

    static final String VERSION = "2.1";
    static final String APP_URL = "@@APP_URL@@";
    static final int VERDE = Color.rgb(31, 92, 74);
    static final int ELEGIR_ARCHIVO = 7;

    // Historial de cambios del APK: {versión, fecha, cambios}
    static final String[][] HISTORIAL = {
        {"2.1", "02/12/2026", "Abre la app en su dominio propio, gemelo.kenoa.es. Sigue aceptando la dirección antigua de GitHub."},
        {"2.0", "01/12/2026", "Abre el Gemelo alojado en GitHub con los datos en Firebase, dentro de la propia app. Ya no necesita Chrome ni cuenta de Claude. Permite subir archivos y descargar copias."},
        {"1.1", "28/11/2026", "Compatible con Android 14, 15 y 16 (Xiaomi con HyperOS)."},
        {"1.0", "28/11/2026", "Primera versión: abría el Gemelo de Claude en una pestaña de Chrome."},
    };

    private WebView web;
    private ValueCallback<Uri[]> archivoCb;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().setStatusBarColor(VERDE);
        web = new WebView(this);
        web.setFitsSystemWindows(true);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setUserAgentString(s.getUserAgentString() + " GemeloAndroid/" + VERSION);
        web.addJavascriptInterface(new Puente(), "GemeloAndroid");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, String url) {
                Uri u = Uri.parse(url);
                String h = u.getHost();
                if (h != null && (h.equals(Uri.parse(APP_URL).getHost()) || h.equals("bfmtui.github.io"))) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { }
                return true;
            }
            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame()) mostrarSinConexion();
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (archivoCb != null) archivoCb.onReceiveValue(null);
                archivoCb = cb;
                try {
                    Intent i = p.createIntent();
                    if (p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                    startActivityForResult(i, ELEGIR_ARCHIVO);
                } catch (Exception e) {
                    archivoCb = null;
                    return false;
                }
                return true;
            }
        });
        setContentView(web);
        if (saved != null) web.restoreState(saved); else web.loadUrl(APP_URL);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == ELEGIR_ARCHIVO && archivoCb != null) {
            Uri[] r = null;
            if (res == RESULT_OK && data != null) {
                if (data.getClipData() != null) {
                    int n = data.getClipData().getItemCount();
                    r = new Uri[n];
                    for (int i = 0; i < n; i++) r[i] = data.getClipData().getItemAt(i).getUri();
                } else if (data.getData() != null) {
                    r = new Uri[]{data.getData()};
                }
            }
            archivoCb.onReceiveValue(r);
            archivoCb = null;
        }
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }

    private String historialHtml() {
        StringBuilder b = new StringBuilder();
        for (String[] v : HISTORIAL) {
            b.append("<p><b>Versión ").append(v[0]).append(" · ").append(v[1]).append("</b><br>").append(v[2]).append("</p>");
        }
        return b.toString();
    }

    private void mostrarSinConexion() {
        String h = "<!DOCTYPE html><html><head><meta name=viewport content='width=device-width'><style>"
            + "body{font:16px/1.5 sans-serif;margin:0;padding:28px;background:#f6f4ef;color:#222}"
            + "h1{color:#1f5c4a;font-size:24px;margin:0}button{font-size:17px;padding:12px 18px;border:0;border-radius:10px;background:#1f5c4a;color:#fff;width:100%;margin:18px 0}"
            + "h2{font-size:17px;margin-top:28px}</style></head><body>"
            + "<h1>Gemelo de la gestoría</h1><div style='color:#666'>App Android versión " + VERSION + "</div>"
            + "<p>No se ha podido abrir la app. Revisa que el móvil tiene internet.</p>"
            + "<button onclick=\"location.href='" + APP_URL + "'\">Reintentar</button>"
            + "<h2>Historial de cambios</h2>" + historialHtml() + "</body></html>";
        web.loadDataWithBaseURL(null, h, "text/html", "utf-8", null);
    }

    class Puente {
        @JavascriptInterface
        public String version() { return VERSION; }

        @JavascriptInterface
        public String historial() {
            StringBuilder b = new StringBuilder("[");
            for (int i = 0; i < HISTORIAL.length; i++) {
                if (i > 0) b.append(',');
                b.append("[\"").append(HISTORIAL[i][0]).append("\",\"").append(HISTORIAL[i][1]).append("\",\"")
                 .append(HISTORIAL[i][2].replace("\\", "\\\\").replace("\"", "\\\"")).append("\"]");
            }
            return b.append(']').toString();
        }

        @JavascriptInterface
        public boolean guardar(String nombre, String base64) {
            try {
                byte[] datos = Base64.decode(base64, Base64.DEFAULT);
                String limpio = nombre.replaceAll("[\\\\/:*?\"<>|]", "_");
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues cv = new ContentValues();
                    cv.put(MediaStore.MediaColumns.DISPLAY_NAME, limpio);
                    cv.put("relative_path", Environment.DIRECTORY_DOWNLOADS);
                    Uri u = getContentResolver().insert(Uri.parse("content://media/external/downloads"), cv);
                    OutputStream os = getContentResolver().openOutputStream(u);
                    os.write(datos);
                    os.close();
                } else {
                    File f = new File(getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), limpio);
                    FileOutputStream os = new FileOutputStream(f);
                    os.write(datos);
                    os.close();
                }
                runOnUiThread(new Runnable() { public void run() {
                    Toast.makeText(MainActivity.this, "Guardado en Descargas: " + limpio, Toast.LENGTH_LONG).show();
                }});
                return true;
            } catch (Exception e) {
                return false;
            }
        }
    }
}

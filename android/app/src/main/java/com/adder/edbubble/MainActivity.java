package com.adder.edbubble;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.text.InputType;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONObject;

import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.SocketTimeoutException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * ED BUBBLE para Android: abre el cliente web de ED BUBBLE (el mismo que en el navegador)
 * a pantalla completa, con la pantalla siempre encendida, y busca solo el PC en la wifi.
 *
 * El PC contesta por UDP al texto "EDBUBBLE?" en el puerto 8742 (app/webserver.js).
 * El PIN (8 cifras) lo pide la propia página y lo cambia por un token de sesión que guarda ella en localStorage;
 * esta app no lee ni valida el PIN ni el token, así que no necesita cambios para el PIN de 8 cifras.
 */
public class MainActivity extends Activity {
    static final int PORT = 8742;
    static final String ASK = "EDBUBBLE?";
    static final String PREFS = "edbubble";
    static final int BG = Color.rgb(4, 8, 15);
    static final int PANEL = Color.rgb(13, 30, 51);
    static final int LINE = Color.rgb(47, 84, 120);
    static final int AMBER = Color.rgb(240, 164, 67);
    static final int CYAN = Color.rgb(73, 199, 232);
    static final int TEXT = Color.rgb(230, 238, 248);
    static final int SOFT = Color.rgb(143, 166, 189);

    private final Handler ui = new Handler(Looper.getMainLooper());
    private FrameLayout root;
    private WebView web;
    private View picker;
    private LinearLayout found;
    private TextView status;
    private EditText manual;
    private String serverUrl; // http://192.168.1.20:8742
    private boolean loadFailed; // la carga de la página principal falló: no se guarda el PC
    private boolean searching;
    private boolean awake = true;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            getWindow().getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }
        root = new FrameLayout(this);
        root.setBackgroundColor(BG);
        setContentView(root);
        web = makeWebView();
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        picker = makePicker();
        root.addView(picker, new FrameLayout.LayoutParams(-1, -1));
        hideBars();

        serverUrl = prefs().getString("url", null);
        if (serverUrl != null) open(serverUrl);
        else showPicker(null);
    }

    private SharedPreferences prefs() { return getSharedPreferences(PREFS, MODE_PRIVATE); }

    /* ---------- WebView ---------- */

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    private WebView makeWebView() {
        WebView w = new WebView(this);
        w.setBackgroundColor(BG);
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true); // el token de sesión y los ajustes de la tablet se guardan en localStorage
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100); // que el tamaño de letra de Android no descuadre la app
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        w.setOverScrollMode(View.OVER_SCROLL_NEVER);
        w.setHapticFeedbackEnabled(false);
        w.addJavascriptInterface(new Bridge(), "EDBubbleAndroid");
        w.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                Uri base = serverUrl == null ? null : Uri.parse(serverUrl);
                if (base != null && u.getHost() != null && u.getHost().equals(base.getHost()) && u.getPort() == base.getPort()) return false;
                // Enlaces a otras webs: en el navegador, no dentro de la app
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { /* sin navegador */ }
                return true;
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError err) {
                if (!req.isForMainFrame()) return;
                loadFailed = true;
                showPicker("No se pudo abrir ED BUBBLE en " + hostOf(serverUrl) + ". ¿Está la app abierta en el PC, con Tablet activado?");
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                // el PC solo se recuerda cuando de verdad ha cargado (no una dirección mal escrita o apagada)
                if (!loadFailed && serverUrl != null && url != null && url.startsWith(serverUrl)) prefs().edit().putString("url", serverUrl).apply();
            }
        });
        return w;
    }

    private void open(String url) {
        loadFailed = false;
        serverUrl = url;
        picker.setVisibility(View.GONE);
        web.setVisibility(View.VISIBLE);
        web.loadUrl(url + "/r/");
        hideBars();
    }

    /** Lo que la página puede pedir a la app (renderer/web/shim.js). */
    class Bridge {
        @JavascriptInterface public boolean isApp() { return true; }
        @JavascriptInterface public String version() { try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return ""; } }
        @JavascriptInterface public String server() { return serverUrl == null ? "" : hostOf(serverUrl); }

        @JavascriptInterface
        public void vibrate(int ms) {
            Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            if (v == null || !v.hasVibrator()) return;
            int d = Math.max(5, Math.min(ms, 200));
            if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createOneShot(d, VibrationEffect.DEFAULT_AMPLITUDE));
            else v.vibrate(d);
        }

        @JavascriptInterface
        public void keepAwake(final boolean on) {
            ui.post(() -> {
                awake = on;
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        @JavascriptInterface
        public void changeServer() {
            ui.post(() -> {
                prefs().edit().remove("url").apply();
                showPicker(null);
            });
        }
    }

    /* ---------- elegir el PC ---------- */

    private View makePicker() {
        ScrollView sv = new ScrollView(this);
        sv.setFillViewport(true);
        sv.setBackgroundColor(BG);
        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setGravity(Gravity.CENTER_HORIZONTAL);
        int p = dp(28);
        col.setPadding(p, p, p, p);
        sv.addView(col, new ScrollView.LayoutParams(-1, -2));

        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(dp(32), dp(28), dp(32), dp(28));
        box.setBackground(frame(PANEL, LINE));
        col.addView(box, new LinearLayout.LayoutParams(dp(560), -2));

        TextView brand = text("ED BUBBLE  · Tablet", 30, AMBER, true);
        brand.setLetterSpacing(0.12f);
        box.addView(brand);
        status = text("", 17, TEXT, false);
        status.setPadding(0, dp(10), 0, dp(14));
        box.addView(status);

        found = new LinearLayout(this);
        found.setOrientation(LinearLayout.VERTICAL);
        box.addView(found);

        Button again = button("Buscar de nuevo", false);
        again.setOnClickListener(v -> search(true));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, dp(56));
        lp.topMargin = dp(10);
        box.addView(again, lp);

        TextView or = text("O escribe la dirección que aparece en Ajustes › Pantalla › Tablet del PC:", 14, SOFT, false);
        or.setPadding(0, dp(22), 0, dp(8));
        box.addView(or);
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        manual = new EditText(this);
        manual.setHint("192.168.1.20");
        manual.setHintTextColor(Color.rgb(92, 118, 144));
        manual.setTextColor(TEXT);
        manual.setTextSize(TypedValue.COMPLEX_UNIT_SP, 20);
        manual.setSingleLine(true);
        manual.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        manual.setImeOptions(EditorInfo.IME_ACTION_GO);
        manual.setBackground(frame(Color.rgb(8, 18, 32), LINE));
        manual.setPadding(dp(14), 0, dp(14), 0);
        manual.setOnEditorActionListener((v, id, ev) -> { connectManual(); return true; });
        row.addView(manual, new LinearLayout.LayoutParams(0, dp(56), 1));
        Button go = button("Conectar", true);
        go.setOnClickListener(v -> connectManual());
        LinearLayout.LayoutParams glp = new LinearLayout.LayoutParams(dp(150), dp(56));
        glp.leftMargin = dp(10);
        row.addView(go, glp);
        box.addView(row);
        return sv;
    }

    private void showPicker(String msg) {
        web.setVisibility(View.GONE);
        picker.setVisibility(View.VISIBLE);
        String saved = prefs().getString("url", null);
        if (saved != null) manual.setText(hostOf(saved));
        status.setText(msg != null ? msg : "Buscando ED BUBBLE en la wifi…");
        status.setTextColor(msg != null ? Color.rgb(255, 160, 120) : TEXT);
        search(msg == null);
    }

    private void connectManual() {
        String t = manual.getText().toString().trim().replaceFirst("^https?://", "").replaceAll("/.*$", "");
        if (t.isEmpty()) return;
        if (!t.contains(":")) t = t + ":" + PORT;
        choose("http://" + t);
    }

    private void choose(String url) {
        open(url); // se guarda en onPageFinished, cuando carga bien
    }

    /** Pregunta por UDP (difusión) qué PCs tienen ED BUBBLE abierto. */
    private void search(final boolean autoPickSingle) {
        if (searching) return;
        searching = true;
        found.removeAllViews();
        new Thread(() -> {
            final Map<String, JSONObject> pcs = new LinkedHashMap<>();
            String error = null;
            try (DatagramSocket s = new DatagramSocket()) {
                s.setBroadcast(true);
                s.setSoTimeout(400);
                byte[] ask = ASK.getBytes(StandardCharsets.UTF_8);
                List<InetAddress> targets = broadcastAddresses();
                long end = System.currentTimeMillis() + 2600;
                int round = 0;
                byte[] buf = new byte[1024];
                while (System.currentTimeMillis() < end) {
                    if (round++ % 3 == 0) for (InetAddress a : targets) {
                        try { s.send(new DatagramPacket(ask, ask.length, a, PORT)); } catch (Exception e) { /* red sin difusión */ }
                    }
                    try {
                        DatagramPacket r = new DatagramPacket(buf, buf.length);
                        s.receive(r);
                        JSONObject j = new JSONObject(new String(r.getData(), 0, r.getLength(), StandardCharsets.UTF_8));
                        if (!"ED BUBBLE".equals(j.optString("app"))) continue;
                        pcs.put(r.getAddress().getHostAddress() + ":" + j.optInt("port", PORT), j);
                    } catch (SocketTimeoutException e) { /* sigue buscando */ }
                }
            } catch (Exception e) { error = e.getMessage(); }
            final String err = error;
            ui.post(() -> {
                searching = false;
                if (picker.getVisibility() != View.VISIBLE) return;
                found.removeAllViews();
                if (pcs.isEmpty()) {
                    status.setText(err != null ? "No puedo buscar en esta red (" + err + ")." : "No encuentro ED BUBBLE en la wifi. Abre la app en el PC y activa Tablet en Ajustes › Pantalla. La tablet y el PC tienen que estar en la misma red.");
                    status.setTextColor(Color.rgb(255, 160, 120));
                    return;
                }
                if (autoPickSingle && pcs.size() == 1 && prefs().getString("url", null) == null) {
                    choose("http://" + pcs.keySet().iterator().next());
                    return;
                }
                status.setText(pcs.size() == 1 ? "He encontrado ED BUBBLE en este PC:" : "He encontrado ED BUBBLE en estos PCs:");
                status.setTextColor(TEXT);
                for (Map.Entry<String, JSONObject> e : pcs.entrySet()) {
                    final String host = e.getKey();
                    JSONObject j = e.getValue();
                    Button b = button(j.optString("name", "PC") + "   ·   " + host, true);
                    b.setAllCaps(false);
                    b.setOnClickListener(v -> choose("http://" + host));
                    LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, dp(64));
                    lp.bottomMargin = dp(8);
                    found.addView(b, lp);
                }
            });
        }, "edbubble-search").start();
    }

    /** 255.255.255.255 y la dirección de difusión de cada red de la tablet (algunos routers solo pasan esta). */
    private static List<InetAddress> broadcastAddresses() {
        List<InetAddress> out = new ArrayList<>();
        try { out.add(InetAddress.getByName("255.255.255.255")); } catch (Exception e) { /* nada */ }
        try {
            for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!ni.isUp() || ni.isLoopback()) continue;
                for (InterfaceAddress ia : ni.getInterfaceAddresses()) {
                    InetAddress b = ia.getBroadcast();
                    if (b != null && !out.contains(b)) out.add(b);
                }
            }
        } catch (Exception e) { /* sin interfaces */ }
        return out;
    }

    /* ---------- pantalla ---------- */

    @SuppressWarnings("deprecation")
    private void hideBars() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
        }
    }

    @Override public void onWindowFocusChanged(boolean has) { super.onWindowFocusChanged(has); if (has) hideBars(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); hideBars(); if (awake) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); }
    @Override protected void onPause() { web.onPause(); super.onPause(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

    /** Atrás no cierra la app (se pulsa sin querer jugando): la manda al fondo. En la lista de PCs, vuelve al último. */
    @Override
    public boolean onKeyDown(int code, KeyEvent ev) {
        if (code == KeyEvent.KEYCODE_BACK) {
            String saved = prefs().getString("url", null);
            if (picker.getVisibility() == View.VISIBLE && saved != null) open(saved);
            else moveTaskToBack(true);
            return true;
        }
        return super.onKeyDown(code, ev);
    }

    /* ---------- utilidades ---------- */

    private static String hostOf(String url) { return url == null ? "" : url.replaceFirst("^https?://", ""); }
    private int dp(int v) { return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics())); }

    private GradientDrawable frame(int fill, int stroke) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(fill);
        g.setStroke(dp(1), stroke);
        g.setCornerRadius(dp(4));
        return g;
    }

    private TextView text(String s, int sp, int color, boolean bold) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        t.setTextColor(color);
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD);
        return t;
    }

    private Button button(String s, boolean primary) {
        Button b = new Button(this);
        b.setText(s);
        b.setTextSize(TypedValue.COMPLEX_UNIT_SP, 18);
        b.setTextColor(primary ? AMBER : TEXT);
        b.setTypeface(Typeface.DEFAULT_BOLD);
        b.setBackground(frame(primary ? Color.rgb(58, 37, 8) : PANEL, primary ? AMBER : LINE));
        b.setStateListAnimator(null);
        return b;
    }
}

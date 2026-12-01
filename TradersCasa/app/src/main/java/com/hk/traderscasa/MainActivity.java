package com.hk.traderscasa;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.net.Uri;
import android.net.http.SslError;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.ConsoleMessage;
import android.webkit.CookieManager;
import android.webkit.SslErrorHandler;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.util.ArrayList;

public class MainActivity extends Activity {
    private static final String HOME = "https://app.traderscasa.com/";
    private static final int FILE = 7;
    private WebView web;
    private ValueCallback<Uri[]> picker;
    private final ArrayList<String> logs = new ArrayList<>();
    private ScrollView logBox;
    private TextView logText;

    private void log(String s) {
        logs.add(s);
        if (logs.size() > 80) logs.remove(0);
    }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        int bg = Color.parseColor("#0B0F14");
        getWindow().setStatusBarColor(bg);
        getWindow().setNavigationBarColor(bg);
        WebView.setWebContentsDebuggingEnabled(true);

        web = new WebView(this);
        web.setBackgroundColor(bg);
        FrameLayout root = new FrameLayout(this);
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        logText = new TextView(this);
        logText.setTextColor(Color.WHITE);
        logText.setTextSize(11);
        logText.setTypeface(Typeface.MONOSPACE);
        logText.setPadding(24, 24, 24, 24);
        logBox = new ScrollView(this);
        logBox.setBackgroundColor(0xEE000000);
        logBox.addView(logText);
        logBox.setVisibility(View.GONE);
        root.addView(logBox, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setSupportZoom(false);

        CookieManager cm = CookieManager.getInstance();
        cm.setAcceptCookie(true);
        cm.setAcceptThirdPartyCookies(web, true);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                String sc = u.getScheme();
                if ("http".equals(sc) || "https".equals(sc)) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { }
                return true;
            }

            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                log("LOAD ERROR " + e.getErrorCode() + " " + e.getDescription() + "\n" + r.getUrl());
            }

            @Override
            public void onReceivedHttpError(WebView v, WebResourceRequest r, WebResourceResponse res) {
                if (res.getStatusCode() >= 400) log("HTTP " + res.getStatusCode() + "\n" + r.getUrl());
            }

            @Override
            public void onReceivedSslError(WebView v, SslErrorHandler h, SslError e) {
                log("SSL ERROR " + e.getPrimaryError() + "\n" + e.getUrl());
                h.cancel();
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView w, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (picker != null) picker.onReceiveValue(null);
                picker = cb;
                try {
                    startActivityForResult(p.createIntent(), FILE);
                } catch (Exception e) {
                    picker = null;
                    return false;
                }
                return true;
            }

            @Override
            public boolean onConsoleMessage(ConsoleMessage m) {
                ConsoleMessage.MessageLevel lv = m.messageLevel();
                if (lv == ConsoleMessage.MessageLevel.ERROR || lv == ConsoleMessage.MessageLevel.WARNING) {
                    log(lv + ": " + m.message() + "\n(" + m.sourceId() + ":" + m.lineNumber() + ")");
                }
                return false;
            }
        });
        web.setDownloadListener((url, ua, cd, mime, len) -> {
            try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception e) { }
        });

        if (b != null) web.restoreState(b); else web.loadUrl(HOME);
    }

    // Volume Up dabane se error log dikhta hai / chhup jata hai
    private void toggleLog() {
        if (logBox.getVisibility() == View.VISIBLE) {
            logBox.setVisibility(View.GONE);
            return;
        }
        StringBuilder sb = new StringBuilder();
        sb.append("Page: ").append(web.getUrl()).append("\n");
        sb.append("UA: ").append(web.getSettings().getUserAgentString()).append("\n\n");
        if (logs.isEmpty()) sb.append("(koi error nahi mila)");
        for (String l : logs) sb.append(l).append("\n\n");
        logText.setText(sb);
        logBox.setVisibility(View.VISIBLE);
        logBox.post(() -> logBox.fullScroll(View.FOCUS_DOWN));
    }

    @Override
    public boolean onKeyDown(int k, KeyEvent e) {
        if (k == KeyEvent.KEYCODE_VOLUME_UP) {
            toggleLog();
            return true;
        }
        return super.onKeyDown(k, e);
    }

    @Override
    protected void onActivityResult(int rq, int rs, Intent d) {
        if (rq == FILE && picker != null) {
            picker.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(rs, d));
            picker = null;
        } else {
            super.onActivityResult(rq, rs, d);
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle o) {
        super.onSaveInstanceState(o);
        web.saveState(o);
    }

    @Override
    public void onBackPressed() {
        if (logBox.getVisibility() == View.VISIBLE) logBox.setVisibility(View.GONE);
        else if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onPause() {
        super.onPause();
        CookieManager.getInstance().flush();
    }
}

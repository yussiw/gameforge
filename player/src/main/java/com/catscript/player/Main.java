package com.catscript.player;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebView;
import java.util.Scanner;
public class Main extends Activity {
  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    try (Scanner s = new Scanner(getAssets().open("orientation"))) {
      String o = s.next();
      setRequestedOrientation(o.equals("landscape") ? 0 : o.equals("portrait") ? 1 : -1);
    } catch (Exception e) {}
    WebView w = new WebView(this);
    w.getSettings().setJavaScriptEnabled(true);
    w.getSettings().setMediaPlaybackRequiresUserGesture(false);
    w.getSettings().setDomStorageEnabled(true);
    setContentView(w);
    w.loadUrl("file:///android_asset/index.html");
  }
}

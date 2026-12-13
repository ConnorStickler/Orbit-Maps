# The page calls these methods through window.OrbitApp: keep them.
-keepclassmembers class com.nonnorounet.orbitmaps.MainActivity$Bridge {
    @android.webkit.JavascriptInterface <methods>;
}

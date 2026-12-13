package com.nonnorounet.orbitmaps;

import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.android.controller.ActivityController;
import org.robolectric.annotation.Config;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = {26, 30, 34})
public class LaunchTest {
    private void launch(String q) {
        RuntimeEnvironment.setQualifiers(q);
        ActivityController<MainActivity> c = Robolectric.buildActivity(MainActivity.class).setup();
        c.get().onBackPressed();
        c.pause().stop().destroy();
    }
    @Test public void portraitLight() { launch("port-notnight"); }
    @Test public void portraitDark() { launch("port-night"); }
    @Test public void landscape() { launch("land"); }
}

package com.edyoneapp
import android.app.Application
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.common.assets.ReactFontManager
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost
import com.otahotupdate.OtaHotUpdate

class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList =
        PackageList(this).packages.apply {
          // Packages that cannot be autolinked yet can be added manually here, for example:
          // add(MyReactNativePackage())
          // Copies a chat's photo or document to the clipboard.
          add(ChatClipboardPackage())
          // Play Store updates run from inside the app.
          add(PlayUpdatePackage())
        },
      // OTA: load the downloaded JS bundle if one is installed & compatible;
      // otherwise falls back to the bundle shipped inside the APK/AAB.
      jsBundleFilePath = OtaHotUpdate.bundleJS(applicationContext),
    )
  }

  override fun onCreate() {
    super.onCreate()
    // The website's fonts (res/font): Geist for text, Plus Jakarta Sans for
    // headings — each family's fontWeight picks its face.
    ReactFontManager.getInstance().addCustomFont(this, "Geist", R.font.geist)
    ReactFontManager.getInstance().addCustomFont(this, "Plus Jakarta Sans", R.font.plus_jakarta_sans)
    loadReactNative(this)
  }
}

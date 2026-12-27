# Android APK workflow

## Recommended approach: Trusted Web Activity (TWA)

This project is web-first, uses multi-page HTML and a same-origin Express API, and already has a PWA manifest. A Trusted Web Activity packages the HTTPS site for Android while keeping one deployed web application. It does not make Quantum AI work offline: the server-side API and its owner-configured credentials remain required.

### Required before packaging

1. Deploy the site and API to the final HTTPS origin; test the manifest, service worker, offline fallback and all routes on that origin.
2. Choose the Android application ID (package name) and final app name/icon.
3. Install Android Studio with a compatible Android SDK, Java/JDK and build tools.
4. Install Node.js 20+ and Bubblewrap (`npm install --global @bubblewrap/cli`).
5. Create and securely back up the Android signing key. Record the certificate SHA-256 fingerprint privately.
6. Configure the deployed manifest and prepare the Digital Asset Links file at `https://YOUR_DOMAIN/.well-known/assetlinks.json` with the application ID and signing certificate fingerprint.
7. Keep all API keys and Firebase Admin credentials on the server. Do not put `GEMINI_API_KEY`, `OPENAI_API_KEY`, the callback token, or service-account credentials in Android assets.

### Build outline

From a packaging machine with Android tooling installed:

```powershell
npm install --global @bubblewrap/cli
bubblewrap init --manifest https://YOUR_DOMAIN/manifest.webmanifest
bubblewrap build
```

Follow Bubblewrap's prompts for the application ID, Android SDK and keystore. Install the generated APK on a test device; verify launch, links, theme persistence, offline fallback, API error states and screen sizes. Confirm Android Digital Asset Links verification before release. Build/signing output names and required SDK versions can vary with the installed Bubblewrap/Android tooling, so use the generated tool instructions rather than renaming a placeholder file.

For a Play Store release, produce and verify the signed Android App Bundle required by the current Play Console workflow; the local APK is useful for installation/testing. Do not display an APK download link on the website until an actual signed artifact exists at a real URL.

## Alternative: Capacitor

Use Capacitor if a future requirement needs bundled web assets or native device plugins. That changes the deployment model and should be treated as a separate native app build. Add and maintain the Capacitor/Android project, rerun the app's route/API tests from the Android WebView, configure HTTPS API origins, then build/sign using Android Studio. The current ZIP does not include Capacitor, Android Studio project files, SDKs, keystores or an APK. Production HTTPS installation, Digital Asset Links verification and physical-device/back-button behavior still need testing after deployment; localhost browser checks do not prove those Android behaviors.

## References

- Chrome [Trusted Web Activity overview](https://developer.chrome.com/docs/android/trusted-web-activity)
- Chrome [TWA Quick Start](https://developer.chrome.com/docs/android/trusted-web-activity/quick-start)
- Chrome [PWA installable manifest](https://developer.chrome.com/docs/lighthouse/pwa/installable-manifest)
- [Capacitor Android documentation](https://capacitorjs.com/docs/android)

# Releasing the website and Android app

## Website

Deploys are automatic: every push to `main` on GitHub deploys to Vercel at
`https://tourset-dun.vercel.app`. You can also deploy manually:

```bash
npx vercel deploy --prod
```

Environment variables live in the Vercel project settings (`APP_DATABASE_URL`,
`APP_DATABASE_URL_UNPOOLED`, `AUTH_SECRET`, `NEXT_PUBLIC_SITE_URL`,
`BLOB_READ_WRITE_TOKEN`). The app deliberately uses the `APP_DATABASE_URL` names:
a Neon integration can inject its own `DATABASE_URL` and would otherwise override ours.

## Android app

The Android shell loads the deployed website (see `capacitor.config.ts`).
After changing the site URL or web assets:

```bash
npx cap sync android
```

### Build the APK

Requirements (already installed on this machine under `.tools/android`):
JDK 21 and the Android SDK. From the `android` folder:

```powershell
$env:JAVA_HOME = (Resolve-Path "..\.tools\android\jdk").Path
$env:ANDROID_HOME = (Resolve-Path "..\.tools\android\sdk").Path
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
.\gradlew.bat assembleDebug --no-daemon
```

The APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`.
Copy it to the website so customers can download it:

```powershell
Copy-Item "android\app\build\outputs\apk\debug\app-debug.apk" "public\downloads\tourset.apk" -Force
```

Then deploy the website. The download link is `/app` → `/downloads/tourset.apk`.

### Icons and splash

Source images are generated from the logo into `assets/`:

```bash
node scripts/make-assets.mjs
npx capacitor-assets generate --android
```

### Notes

- The current APK is a **debug build** (installable, signed with the debug key).
  For a professional release, create a keystore and build `assembleRelease`.
- Users must allow "Install unknown apps" on their phone the first time.
- iOS is not built yet.

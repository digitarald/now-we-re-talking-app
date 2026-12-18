# Now We’re Talking

A pass-around conversation deck for families. Six categories hold 216 questions, with a fresh shuffle each round. Progress, skipped cards, and the sound preference stay on the device.

## Run locally

Serve the directory containing index.html with `python3 -m http.server 8000` and open http://localhost:8000. There are no dependencies or build steps.

## Install and play offline

Open the app once over HTTPS (or localhost) and let it finish loading. In Safari on iPhone, use Share → Add to Home Screen. In browsers with an install command, use that command. The service worker caches the entire deck and icons. To release changed assets, bump the cache version in sw.js. Close other app windows to allow a waiting update to activate.

## License

Apache License 2.0. See LICENSE.

## iOS and TestFlight

The Capacitor app bundles all 216 cards. It opens offline on first launch and keeps progress in iOS Preferences. Browser and iOS installations each have their own saved game.

Use Node 22 or newer. On a Mac with Xcode 26 or newer, run:

```sh
npm ci
npm run sync:ios
npm run open:ios
```

The app target supports iOS 16 and later. Its bundle ID is `com.digitarald.nowweretalking`. Register the explicit ID in your Apple Developer team and create the matching app record in App Store Connect. For a local upload, choose your team under Signing & Capabilities, set a higher build number than any previous upload for this version, select Any iOS Device, then use Product → Archive → Distribute App → App Store Connect.

### Release from GitHub

Every push to main runs **iOS release**. After the device archive passes its payload checks, GitHub signs a Release build and uploads it to TestFlight using the testflight environment. GitHub Pages publishes only the web assets.

For first-time setup, sign in to GitHub CLI on the Mac holding your Apple signing files. Run `bash scripts/configure-testflight.sh` from this checkout and enter the paths and identifiers when prompted. It configures the **testflight** environment secrets and starts the first signed build. You can also configure the secrets individually in the repository settings. Use an Apple Distribution certificate with its private key and a matching App Store Connect distribution profile. Encode binary files with Base64 before saving the secrets.

| Secret | Value |
| --- | --- |
| DISTRIBUTION_P12_BASE64 | Base64 of the exported distribution identity (.p12) |
| DISTRIBUTION_P12_PASSWORD | Password used to export the identity |
| APPSTORE_PROFILE_BASE64 | Base64 of the distribution provisioning profile |
| ASC_KEY_ID | App Store Connect team API key ID |
| ASC_ISSUER_ID | API issuer ID |
| ASC_KEY_P8_BASE64 | Base64 of the corresponding .p8 private key with build upload access |

To publish manually, select **Actions → iOS release → Run workflow** on main and leave **Sign and upload this build to TestFlight** checked. Each new workflow run uses its run number as the build number. After Apple processes the upload, select the build in TestFlight and assign the appropriate tester group. External distribution can require Beta App Review.

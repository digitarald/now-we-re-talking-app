# Now We’re Talking

A pass-around conversation deck for families. Eighteen categories hold 72 questions each, with a fresh shuffle each round. Progress, skipped cards, and the sound preference stay on the device.

## Run locally

Run `node scripts/build-web.mjs`, then serve the generated site with `python3 -m http.server 8000 --directory www` and open http://localhost:8000. The web build uses Node’s standard library.

## Install and play offline

Open the app once over HTTPS (or localhost) and let it finish loading. In Safari on iPhone, use Share → Add to Home Screen. In browsers with an install command, use that command. The service worker caches the entire deck and icons. Each build fingerprints the web assets to refresh the offline cache when content or code changes. Reopen online after closing other app windows to activate a waiting update.

## License

Apache License 2.0. See LICENSE.

## iOS and TestFlight

GitHub Pages and Capacitor both use the web files in `www/` produced by `scripts/build-web.mjs`. The shared UI is in `index.html`, `style.css`, and `app.js`. The shared catalog and play order are in `deck.js`. Append cards and categories to preserve saved card IDs.

The Capacitor app bundles all 1,296 cards. It opens offline on first launch and keeps progress in iOS Preferences. Browser and iOS installations each have their own saved game.

Use Node 22 or newer. On a Mac with Xcode 26 or newer, run:

```sh
npm ci
npm run sync:ios
npm run open:ios
```

The app target supports iOS 16 and later. Its bundle ID is `com.digitarald.nowweretalking`. Register the explicit ID in your Apple Developer team and create the matching app record in App Store Connect. For a local upload, choose your team under Signing & Capabilities, set a higher build number than any previous upload for this version, select Any iOS Device, then use Product → Archive → Distribute App → App Store Connect.

### Release from GitHub

Every push to main runs **iOS release**. After the device archive passes its payload checks, the TestFlight job signs a Release build and uploads it using credentials from the testflight environment. Installed iOS apps receive new cards when the updated build is distributed and installed. GitHub Pages publishes only the web assets.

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

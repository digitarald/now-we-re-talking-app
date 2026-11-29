# Now We’re Talking

A pass-around conversation deck for families. Six categories hold 216 questions, with a fresh shuffle each round. Progress, skipped cards, and the sound preference stay on the device.

## Run locally

Serve the directory containing index.html with `python3 -m http.server 8000` and open http://localhost:8000. There are no dependencies or build steps.

## Install and play offline

Open the app once over HTTPS (or localhost) and let it finish loading. In Safari on iPhone, use Share → Add to Home Screen. In browsers with an install command, use that command. The service worker caches the entire deck and icons. To release changed assets, bump the cache version in sw.js. Close other app windows to allow a waiting update to activate.

## License

Apache License 2.0. See LICENSE.

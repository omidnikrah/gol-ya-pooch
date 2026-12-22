# Android App Links

Invite links stay on the existing HTTPS path:

`https://gol-ya-pooch.apps.omid.toys/game/<roomCode-or-uuid>`

The Android package is `toys.omid.golyapooch`. Digital Asset Links for that host belong in `apps/frontend/public/.well-known/assetlinks.json`, because production currently serves the web frontend from that host.

## Still missing before verification can pass

1. **Release signing fingerprint.** There is no Play App Signing certificate or upload keystore in this repo. `sha256_cert_fingerprints` is empty on purpose. After the release key exists, put its SHA-256 here (colon-separated). If Play App Signing is on, use the **app signing** certificate from Play Console, and add the upload certificate too if you sideload upload-signed builds.
2. **Host deploy.** `https://gol-ya-pooch.apps.omid.toys/.well-known/assetlinks.json` currently returns the SPA HTML. The live host must serve this file as `application/json` with no redirect.
3. **Do not treat a debug keystore fingerprint as the release fingerprint.** Debug certs are machine-specific and are not what store users install.

Until those three are done, domain association cannot be verified. HTTPS invite links still open in the browser.

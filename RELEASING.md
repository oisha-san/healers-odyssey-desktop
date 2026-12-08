# Releasing Healer's Odyssey (auto-update via GitHub)

One-time setup (5 minutes):
1. On GitHub create a new **public** repository named `healers-odyssey-desktop` under `oisha-san`
   (different name or account? edit `build.publish` in `package.json`).
2. Unzip the source, then in that folder (PowerShell):
   ```
   git init
   git add .
   git commit -m "Healer's Odyssey 3.0.0"
   git branch -M main
   git remote add origin https://github.com/oisha-san/healers-odyssey-desktop.git
   git push -u origin main
   ```
3. Publish the first release:
   ```
   git tag v3.0.0
   git push origin v3.0.0
   ```
   GitHub Actions builds the Windows installer and attaches it to a Release
   (Actions tab -> "Build and release Windows app"; takes about 5 minutes). No tokens needed.

Every later update:
1. Change `"version"` in `package.json` (e.g. 3.0.1), commit, push.
2. `git tag v3.0.1` then `git push origin v3.0.1`.
3. Installed apps check on launch (and Help > Check for updates), offer the download, back up your save, and restart into the new version.

Files on each release: `HealersOdyssey-Setup-<version>.exe` (installer, self-updating), `HealersOdyssey-Portable-<version>.exe` (no updates - it opens the releases page), `latest.yml` (what the updater reads - do not delete).

Windows may show a SmartScreen "unknown publisher" warning because the app is not code-signed. Click "More info" > "Run anyway". Signing needs a paid certificate and is optional.

Local build without publishing: `npm run dist`.

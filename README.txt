EFI — iPhone installable web app (PWA), v0.1

This version can be added to an iPhone Home Screen and runs as a standalone app after it is hosted on HTTPS.

FREE HOSTING SETUP WITH GITHUB PAGES
1. On your Windows laptop, create/sign in to a GitHub account.
2. Create a new public repository named efi-football.
3. Upload all files in this folder (index.html, manifest.webmanifest, sw.js, icon-192.png, icon-512.png).
4. In the repository, open Settings → Pages.
5. Under Build and deployment, choose Deploy from a branch; select main and /(root), then Save.
6. Wait for GitHub Pages to publish the site. Open the Pages URL in Safari on your iPhone.
7. In Safari, tap Share → Add to Home Screen → Add. EFI will appear as an app icon.

DATA
Match, squad and highlight-log records are stored locally in the browser on the iPhone. In EFI open Vault → Export EFI Backup and save the JSON backup to iCloud Drive or Google Drive. Restore it from Vault → Restore.

CURRENT SCOPE
This is a functioning foundation: dashboard, match history, squad list, highlight log, offline shell and backup/restore. It does NOT yet record eFootball, analyse game footage, calculate automatic stats, or render cinematic video highlights. Those are future native iOS/ML milestones. The PWA is the fastest route to getting the foundation onto the iPhone without Xcode; a native ReplayKit app still requires an iOS build/signing process.

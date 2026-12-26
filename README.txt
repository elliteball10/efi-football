EFI v0.5 — Match Video Lab update

This is a three-file update for the existing EFI repository. It preserves the existing v0.4 index.html, manifest and icons.

Upload/replace these files in the repository root:
- efi-v05.js
- sw.js
- README.txt

New:
- Video Lab navigation page.
- Import multiple full-match recordings or short clips.
- Playback of imported recordings.
- IndexedDB video storage, separate from the EFI career database.
- Create multiple match segments from one recording with timestamps, teams and score.
- Recording and segment management.

Preserved:
- Existing player database, card images, career baselines, match reports, highlights, season awards, permanent Hall of Fame, competition honours and JSON backup/restore. Existing index.html is intentionally not replaced.

Important:
- The video lab currently supports import, playback and manual segmentation. It does not yet automatically recognise cards, read scoreboards, detect events or calculate player ratings from video.
- It will not add unverified video statistics to career totals.
- Videos live in this browser's IndexedDB and are not included in the existing JSON backup. Keep the original video files in Photos/Files as your backup.
- iPhone screen recording must be started manually from Control Centre; a web app cannot silently record eFootball.
- The service worker injects the Video Lab script into the existing app page. After publishing, open EFI once online and refresh/reopen if the new tab does not appear immediately.

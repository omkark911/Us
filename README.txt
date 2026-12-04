OUR DECEMBER NIGHT — ANNIVERSARY WEBSITE

1) In this folder, run: node server.js
2) Open http://127.0.0.1:4173 in your browser.
3) Add or remove photos in assets/slideshow. The slideshow loads all supported
   image files in that folder automatically when the page loads.
   Supported formats: AVIF, GIF, JPEG, JPG, PNG, and WebP.
4) Stop the local server with Ctrl+C when you are finished.
5) To publish updates, commit and push them to the main branch. GitHub Actions
   rebuilds the slideshow list and deploys the site. New or removed photos must
   be committed and pushed before the published site changes.

The song card uses YouTube's embedded player; the site does not host the audio.
Playback depends on YouTube's availability, region, account, and embedding
settings. Only embed content you have permission to share.

This repository and its GitHub Pages website are public. The code, assets,
photos, and Actions history are visible to anyone.

Keep index.html, styles.css, script.js, server.js, and the assets folder together.

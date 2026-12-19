# Mennu Soundboard (Cloudflare R2)
Independent Cloudflare Worker live at `soundboard.mennu.com`.
The existing GitHub Pages player remains intact as a fallback.

## Add a collection or clip
Upload an approved MP3 into the dedicated R2 bucket `mennu-soundboard`, under the `public/` prefix:
- `public/virtual-mennu/hoomoose.mp3`
- `public/professor-frink/example.mp3`
- `public/montypythonator/example.mp3`

Use a lowercase, hyphenated collection folder name. The player discovers populated
collections on each page load and derives labels from filenames. No redeploy or
database is required. Files under other prefixes are not listed or served. **Everything
under a valid public collection path becomes publicly playable after launch.**
Do not upload restricted or unapproved audio to that prefix. Empty folders do
not create sections. All populated collections appear on a single page with color-coded buttons. Original six pads retain their ordering. The player uses maximum clip volume, with no random, stop or volume controls. No admin upload panel.

## Build and test
`node build.mjs` produces the self-contained Worker in `dist/worker.mjs`.
`node test.mjs` runs catalog, range and original audio regression tests. Set
`SOUNDBOARD_AUDIO_SOURCE` if the original audio is not at `../audio`.
The Worker binds the dedicated R2 bucket as `SOUNDS`, accepts only GET and HEAD,
streams MP3s, and returns HTTP 206 for partial reads. The bucket itself is private.
Use the Cloudflare connector to deploy the reviewed module only after approval;
enable logs and traces, disable workers.dev/version previews, and set the specific
custom domain without changing the existing mennu.com Worker routes.

## Social share card
`node share-card.mjs` generates the 1200 × 630 PNG using Sharp. Upload the reviewed
image to R2 under `assets/share-card-v1.png`; the Worker serves only the explicit
`/share-card-v1.png` route, outside the audio catalog. The page includes Open Graph
and X/Twitter card metadata. For future art changes create a new versioned URL
and R2 key so link preview caches can refresh.

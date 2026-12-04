# Uploading the phrase audio MP3s (round 3)

The 195 natural-voice MP3s are generated locally and must be uploaded to
Supabase Storage by someone with the project keys (the generating agent
has no keys and cannot upload).

## Source (local)

`audio-src/` in this repo — 195 files, 15 subfolders, ~2.95 MB total.
Manifest: `scripts/phrase_audio_manifest.json` (one entry per file, with
`audio_url`, voice used, duration).

```
audio-src/<lang>/<lang>-<nn>.mp3      e.g. audio-src/ar/ar-01.mp3
```

## Destination (Supabase)

- Project: `xqxxzsdpzglnlmgfjuvo` — https://xqxxzsdpzglnlmgfjuvo.supabase.co
- Bucket: **`Sfraa-uploads`** (public)
- Path: **`audio/<lang>/<lang>-<nn>.mp3`** — same relative path as local
- Resulting public URL per file:
  `https://xqxxzsdpzglnlmgfjuvo.supabase.co/storage/v1/object/public/Sfraa-uploads/audio/<lang>/<file>.mp3`

Upload the whole `audio-src/` tree preserving subfolders. The bucket
must stay public (the app plays the MP3s with a plain `<audio>` element,
no auth header).

## Verify after upload

```sh
# Spot-check a few URLs return audio, not 404/JSON:
curl -sI https://xqxxzsdpzglnlmgfjuvo.supabase.co/storage/v1/object/public/Sfraa-uploads/audio/ar/ar-01.mp3
curl -sI https://xqxxzsdpzglnlmgfjuvo.supabase.co/storage/v1/object/public/Sfraa-uploads/audio/ja/ja-01.mp3
curl -sI https://xqxxzsdpzglnlmgfjuvo.supabase.co/storage/v1/object/public/Sfraa-uploads/audio/th/th-01.mp3
# Expect: HTTP 200 + content-type: audio/mpeg
```

Then a browser check: open the phrases page, tap 🔊 on any phrase —
the natural recording should play. If a recording is missing (404),
the app falls back to device speech and shows an amber note saying so;
that note is the signal that an upload is missing, not a bug.

## Regenerating

```sh
~/workspace/.venv-phrase-tts/bin/python scripts/generate_phrase_audio.py
```

Requires the `edge-tts` package and the sandbox proxy/CA setup the
script documents. The script is idempotent and writes to temp files
first, so a failed run never clobbers a good MP3. Re-upload any
regenerated files afterwards.

## Known voice notes

- Thai primary `th-TH-AcharaNeural` is rejected by the Microsoft
  service (connection closed before audio); Thai uses
  `th-TH-PremwadeeNeural` as primary.
- Thai (`th-TH-PremwadeeNeural`) and Greek (`el-GR-AthinaNeural`) are
  flaky on the free endpoint: a few phrases in each language fell back
  to the male neural voices `th-TH-NiwatNeural` / `el-GR-NestorasNeural`
  (still natural neural voices, not device speech). See `voice_note` in
  the manifest for the exact files. Re-running the generator later may
  restore the single-voice versions; the file names and URLs do not
  change, so a re-upload is a drop-in replacement.

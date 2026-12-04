#!/usr/bin/env python3
"""Generate natural neural-voice MP3s for every sfraa phrase (round 3).

Reads the phrase set from supabase/seed.sql (195 builtin rows: 13 phrases
x 15 languages) and synthesises one MP3 per phrase with Microsoft Edge
neural voices via the `edge-tts` package (free, no API key).

Why edge-tts needs help in this sandbox
----------------------------------------
1. TLS: edge-tts pins certifi's CA bundle, but this VM's egress proxy
   MITM-terminates TLS with its own CA (SSL_CERT_FILE). We build an SSL
   context that trusts both certifi and the runtime egress CA bundle.
2. Proxy: edge-tts does not read the proxy from the environment for
   websocket connects, so HTTPS_PROXY is passed explicitly.
3. aiohttp bug-compat: Bing answers the websocket handshake with
   `Connection: upgrade, close`, but aiohttp's _ws_connect demands the
   exact value "upgrade" and rejects the handshake. RFC 6455 treats
   Connection as a token list, so "upgrade, close" is valid. Phase 0 of
   this script applies a one-line, token-based fix to the installed
   aiohttp in the active venv (idempotent) and re-execs itself.

Output
------
  audio-src/<lang>/<lang>-<nn>.mp3   MP3s, nn = 1-based index of the phrase
                                     within its language, in seed order.
                                     NOT committed to git (see .gitignore);
                                     upload to Supabase Storage bucket
                                     `Sfraa-uploads`, public path
                                     audio/<lang>/<lang>-<nn>.mp3
  scripts/phrase_audio_manifest.json  language/phrase/tts_text -> file,
                                     audio_url, voice. Upload checklist.
  src/lib/phraseAudio.ts              generated TS lookup used by the
                                     phrases APIs to expose `audio_url`.

TTS text: the spoken `phrase` field with any parenthetical romanisation
stripped ("Γεια σας (Yia sas)" -> "Γεια σας"), mirroring src/lib/speak.ts.

Usage
-----
  ~/workspace/.venv-phrase-tts/bin/python scripts/generate_phrase_audio.py [--check-only]
  Requires: pip install edge-tts   (venv used here: ~/.venv-phrase-tts)
"""
from __future__ import annotations

import asyncio
import json
import os
import re
import ssl
import subprocess
import sys
from collections import Counter
from pathlib import Path

# ---------------------------------------------------------------- paths
REPO = Path(__file__).resolve().parent.parent
SEED_SQL = REPO / "supabase" / "seed.sql"
OUT_DIR = REPO / "audio-src"
MANIFEST_PATH = REPO / "scripts" / "phrase_audio_manifest.json"
TS_MAP_PATH = REPO / "src" / "lib" / "phraseAudio.ts"

AUDIO_BASE_URL = (
    "https://xqxxzsdpzglnlmgfjuvo.supabase.co"
    "/storage/v1/object/public/Sfraa-uploads/audio"
)

# ---------------------------------------------------------------- voices
# Primary neural voice per language + a same-locale fallback if the
# primary is ever rejected by the service. All are Microsoft Edge
# "Neural" voices; existence is verified at generation time — a failed
# voice aborts that phrase loudly instead of silently substituting.
VOICES: dict[str, tuple[str, str]] = {
    "ar": ("ar-EG-SalmaNeural", "ar-EG-ShakirNeural"),
    "en": ("en-US-AriaNeural", "en-US-JennyNeural"),
    "fr": ("fr-FR-DeniseNeural", "fr-FR-HenriNeural"),
    "es": ("es-ES-ElviraNeural", "es-ES-AlvaroNeural"),
    "tr": ("tr-TR-EmelNeural", "tr-TR-AhmetNeural"),
    "it": ("it-IT-ElsaNeural", "it-IT-IsabellaNeural"),
    "de": ("de-DE-KatjaNeural", "de-DE-ConradNeural"),
    "ja": ("ja-JP-NanamiNeural", "ja-JP-KeitaNeural"),
    "zh": ("zh-CN-XiaoxiaoNeural", "zh-CN-YunyangNeural"),
    "ko": ("ko-KR-SunHiNeural", "ko-KR-InJoonNeural"),
    "ru": ("ru-RU-SvetlanaNeural", "ru-RU-DmitryNeural"),
    "pt": ("pt-BR-FranciscaNeural", "pt-BR-AntonioNeural"),
    "hi": ("hi-IN-SwaraNeural", "hi-IN-MadhurNeural"),
    "th": ("th-TH-PremwadeeNeural", "th-TH-NiwatNeural"),
    "el": ("el-GR-AthinaNeural", "el-GR-NestorasNeural"),
}

CONCURRENCY = 5
MAX_ATTEMPTS = 3

# ---------------------------------------------------------------- seed parsing
def parse_seed_phrases(seed_path: Path) -> list[dict]:
    text = seed_path.read_text(encoding="utf-8")
    m = re.search(
        r"INSERT INTO phrases \(language, phrase.*?\) VALUES\n(.*?)\nON CONFLICT",
        text,
        re.S,
    )
    if not m:
        raise SystemExit("phrases INSERT block not found in seed.sql")
    block = m.group(1)

    rows: list[list] = []
    i, n = 0, len(block)
    while i < n:
        while i < n and block[i] in " \t\r\n,":
            i += 1
        if i >= n:
            break
        if block[i] != "(":
            raise ValueError(f"expected '(' at {i}: {block[i:i+40]!r}")
        i += 1
        fields: list = []
        while True:
            while i < n and block[i] in " \t":
                i += 1
            if block[i] == "'":
                i += 1
                buf: list[str] = []
                while i < n:
                    c = block[i]
                    if c == "'":
                        if i + 1 < n and block[i + 1] == "'":
                            buf.append("'")
                            i += 2
                            continue
                        i += 1
                        break
                    buf.append(c)
                    i += 1
                fields.append("".join(buf))
            elif block[i : i + 4].lower() == "true":
                fields.append(True)
                i += 4
            elif block[i : i + 5].lower() == "false":
                fields.append(False)
                i += 5
            elif block[i : i + 4].lower() == "null":
                fields.append(None)
                i += 4
            else:
                j = i
                while j < n and block[j] not in ",)":
                    j += 1
                tok = block[i:j].strip()
                try:
                    fields.append(int(tok))
                except ValueError:
                    fields.append(tok)
                i = j
            while i < n and block[i] in " \t":
                i += 1
            if block[i] == ",":
                i += 1
                continue
            if block[i] == ")":
                i += 1
                break
            raise ValueError(f"unexpected char {block[i]!r} at {i}")
        rows.append(fields)
    phrases = [
        {
            "language": r[0],
            "phrase": r[1],
            "pronunciation_ar": r[2],
            "meaning_ar": r[3],
            "meaning_en": r[4],
            "category": r[5],
            "votes": r[6],
            "is_builtin": r[7],
        }
        for r in rows
    ]
    return phrases


def tts_text(phrase: str) -> str:
    """Spoken text: strip a trailing ' (romanisation)' like speak.ts does."""
    txt = str(phrase or "").strip()
    cut = txt.find(" (")
    if cut > 0:
        txt = txt[:cut].strip()
    return txt


# ------------------------------------------------- sandbox compat (phase 0)
def ensure_aiohttp_ws_patch() -> bool:
    """Token-based Connection check for aiohttp's websocket handshake.

    Returns True if a (re-)exec is needed because the file was changed.
    """
    try:
        import aiohttp
    except ImportError:
        return False
    path = Path(aiohttp.__file__).parent / "client.py"
    src = path.read_text(encoding="utf-8")
    strict = 'if resp.headers.get(hdrs.CONNECTION, "").lower() != "upgrade":'
    fixed = (
        'if "upgrade" not in [t.strip() for t in '
        'resp.headers.get(hdrs.CONNECTION, "").lower().split(",")]:'
    )
    if fixed in src:
        return False
    if strict not in src:
        print("WARN: aiohttp Connection check line not found; leaving as-is", file=sys.stderr)
        return False
    path.write_text(src.replace(strict, fixed, 1), encoding="utf-8")
    print(f"patched aiohttp ws handshake check in {path}")
    return True


def patch_edge_tts_ssl() -> None:
    """Trust the runtime egress CA bundle as well as certifi."""
    import certifi
    import edge_tts.communicate as comm
    import edge_tts.voices as voices_mod
    from edge_tts import network

    ctx = ssl.create_default_context()
    for f in [os.environ.get("SSL_CERT_FILE", ""), certifi.where()]:
        if f and os.path.exists(f):
            ctx.load_verify_locations(cafile=f)
    network.SSL_CTX = ctx
    comm.SSL_CTX = ctx
    voices_mod.SSL_CTX = ctx


# ---------------------------------------------------------------- generation
async def synth_one(sem: asyncio.Semaphore, entry: dict, proxy: str | None) -> dict:
    import edge_tts
    import shutil
    import tempfile

    out_path: Path = entry["_out_path"]

    async def try_voice(voice: str) -> bool:
        """Synthesise to a temp file; move into place only on success.

        edge-tts creates the output file up front, so writing straight to
        out_path would clobber a good earlier MP3 with a 0-byte file when
        the service fails mid-request.
        """
        tmp = tempfile.mktemp(suffix=".mp3", dir=str(out_path.parent))
        try:
            comm = edge_tts.Communicate(entry["tts_text"], voice, proxy=proxy)
            await asyncio.wait_for(comm.save(tmp), timeout=90)
            if Path(tmp).stat().st_size > 0:
                shutil.move(tmp, out_path)
                return True
            return False
        finally:
            if os.path.exists(tmp):
                os.unlink(tmp)

    async with sem:
        last_err: Exception | None = None
        # Try the primary voice for all attempts first: a single transient
        # failure must not silently switch the language to a different
        # voice. The fallback is used only when the primary is truly broken
        # (e.g. th-TH-AcharaNeural, which the service rejects outright).
        for attempt in range(1, MAX_ATTEMPTS + 1):
            try:
                if await try_voice(entry["voice"]):
                    entry["voice_used"] = entry["voice"]
                    return entry
            except Exception as e:  # noqa: BLE001 - report, retry, continue
                last_err = e
            await asyncio.sleep(2 * attempt)
        try:
            if await try_voice(entry["fallback_voice"]):
                entry["voice_used"] = entry["fallback_voice"]
                entry["voice_note"] = f"primary voice {entry['voice']} failed ({last_err}); used fallback"
                return entry
        except Exception as e:  # noqa: BLE001 - report and mark failed
            last_err = e
        entry["error"] = f"{type(last_err).__name__}: {last_err}" if last_err else "unknown error"
        return entry


async def generate_all(entries: list[dict], proxy: str | None) -> list[dict]:
    sem = asyncio.Semaphore(CONCURRENCY)
    results = await asyncio.gather(*(synth_one(sem, e, proxy) for e in entries))
    return list(results)


def build_entries(phrases: list[dict]) -> list[dict]:
    per_lang: Counter = Counter()
    entries: list[dict] = []
    for p in phrases:
        lang = p["language"]
        if lang not in VOICES:
            raise SystemExit(f"no voice configured for language {lang!r}")
        per_lang[lang] += 1
        idx = per_lang[lang]
        fname = f"{lang}-{idx:02d}.mp3"
        voice, fallback = VOICES[lang]
        entries.append(
            {
                "language": lang,
                "phrase": p["phrase"],
                "tts_text": tts_text(p["phrase"]),
                "pronunciation_ar": p["pronunciation_ar"],
                "category": p["category"],
                "index": idx,
                "file": fname,
                "audio_url": f"{AUDIO_BASE_URL}/{lang}/{fname}",
                "voice": voice,
                "fallback_voice": fallback,
                "voice_used": None,
                "_out_path": OUT_DIR / lang / fname,
            }
        )
    return entries


def write_manifest(entries: list[dict]) -> None:
    manifest = {
        "generated_by": "scripts/generate_phrase_audio.py (edge-tts, Microsoft Edge neural voices)",
        "audio_base_url": AUDIO_BASE_URL,
        "upload_target": "Supabase Storage bucket Sfraa-uploads (public), path audio/<lang>/<file>.mp3",
        "total": len(entries),
        "per_language": dict(sorted(Counter(e["language"] for e in entries).items())),
        "voices": {lang: v[0] for lang, v in sorted(VOICES.items())},
        "entries": [
            {k: v for k, v in e.items() if not k.startswith("_")}
            for e in entries
        ],
    }
    MANIFEST_PATH.parent.mkdir(parents=True, exist_ok=True)
    MANIFEST_PATH.write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )


def write_ts_map(entries: list[dict]) -> None:
    lines = [
        "// GENERATED by scripts/generate_phrase_audio.py — do not edit by hand.",
        "// Maps a builtin phrase (language + exact phrase text) to its natural-voice",
        "// MP3 in Supabase Storage. Phrases not in this map (e.g. user-added ones)",
        "// have no recording and fall back to labelled device speech (see speak.ts).",
        "",
        "export const PHRASE_AUDIO_BASE_URL =",
        f"  '{AUDIO_BASE_URL}';",
        "",
        "// Key: `${language}|||${phrase}` — phrase text exactly as stored in the DB.",
        "export const PHRASE_AUDIO_FILES: Record<string, string> = {",
    ]
    for e in entries:
        key = f"{e['language']}|||{e['phrase']}"
        lines.append(f"  {json.dumps(key, ensure_ascii=False)}: {json.dumps(e['file'], ensure_ascii=False)},")
    lines += [
        "};",
        "",
        "export function audioUrlForPhrase(language: string, phrase: string): string | null {",
        "  const file = PHRASE_AUDIO_FILES[`${language}|||${phrase}`];",
        "  return file ? `${PHRASE_AUDIO_BASE_URL}/${language}/${file}` : null;",
        "}",
        "",
        "export function audioUrlForFile(language: string, file: string): string {",
        "  return `${PHRASE_AUDIO_BASE_URL}/${language}/${file}`;",
        "}",
        "",
    ]
    TS_MAP_PATH.write_text("\n".join(lines), encoding="utf-8")


def validate_mp3s(entries: list[dict]) -> tuple[int, list[str]]:
    """ffprobe each MP3: must be decodable with duration > 0. Returns (ok, problems)."""
    problems: list[str] = []
    ok = 0
    for e in entries:
        p: Path = e["_out_path"]
        if not p.exists() or p.stat().st_size == 0:
            problems.append(f"{e['language']}/{e['file']}: missing or empty ({e.get('error', '')})")
            continue
        r = subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration",
             "-of", "csv=p=0", str(p)],
            capture_output=True, text=True, timeout=30,
        )
        try:
            dur = float((r.stdout or "0").strip())
        except ValueError:
            dur = 0.0
        if r.returncode != 0 or dur <= 0:
            problems.append(f"{e['language']}/{e['file']}: ffprobe failed (rc={r.returncode}, duration={dur})")
            continue
        e["duration_s"] = round(dur, 2)
        ok += 1
    return ok, problems


def main() -> int:
    # Phase 0: aiohttp handshake patch, then re-exec once so the patched
    # code is what actually runs.
    if os.environ.get("SFRAA_TTS_PATCHED") != "1":
        changed = ensure_aiohttp_ws_patch()
        if changed:
            os.environ["SFRAA_TTS_PATCHED"] = "1"
            os.execv(sys.executable, [sys.executable, *sys.argv])
    patch_edge_tts_ssl()

    phrases = parse_seed_phrases(SEED_SQL)
    counts = Counter(p["language"] for p in phrases)
    print(f"seed phrases: {len(phrases)} total, per language: {dict(sorted(counts.items()))}")
    if len(phrases) != 195:
        print(f"WARN: expected 195 phrases, found {len(phrases)}", file=sys.stderr)

    entries = build_entries(phrases)
    for e in entries:
        e["_out_path"].parent.mkdir(parents=True, exist_ok=True)
    proxy = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
    print(f"generating {len(entries)} MP3s with edge-tts (proxy={'set' if proxy else 'unset'}) ...")
    results = asyncio.run(generate_all(entries, proxy))

    failed = [e for e in results if e.get("error")]
    print(f"synthesised: {len(results) - len(failed)}/{len(results)}")
    for e in failed:
        print(f"  FAILED {e['language']}/{e['file']} ({e['phrase']!r}): {e['error']}", file=sys.stderr)

    ok, problems = validate_mp3s(results)
    total_bytes = sum(e["_out_path"].stat().st_size for e in results if e["_out_path"].exists())
    print(f"ffprobe-valid MP3s: {ok}/{len(results)}; total size: {total_bytes / 1e6:.2f} MB")
    for p in problems:
        print(f"  INVALID: {p}", file=sys.stderr)

    # Manifest + TS map only cover successfully generated files; failures
    # stay listed on stderr and out of the map so the app falls back
    # (labelled device voice) instead of pointing at a missing file.
    good = [e for e in results if not e.get("error") and e["_out_path"].exists()]
    write_manifest(good)
    write_ts_map(good)
    print(f"manifest: {MANIFEST_PATH}")
    print(f"TS map:   {TS_MAP_PATH}")
    if failed or problems:
        print(f"RESULT: {len(failed)} failed, {len(problems)} invalid — see above", file=sys.stderr)
        return 1
    print("RESULT: all phrases have a valid MP3")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

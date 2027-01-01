#!/usr/bin/env python3
"""gen-podcast-feeds.py — repo-side podcast.xml + Roku feed generator.

WHAT IT DOES
1) podcast.xml — every existing <item> is preserved BYTE-IDENTICAL
   (never-delete law; published episodes are never rewritten). New
   episodes are added ONLY when they are listed in
   podcast/feed-manifest.json with a title and description — the
   generator never invents episode metadata. A media file sitting in
   podcast/ with no manifest line is reported as skipped, not added.
   Enclosure length is the real file size; itunes:duration is probed
   with ffprobe when available and omitted when it is not (never
   faked). New items land newest-first above the existing items.
   Idempotent: an episode whose guid is already in the feed is never
   added twice; with nothing new, the file is not rewritten.

2) lowsquad-channel-feed.json (Roku Direct Publisher) — existing
   videos are preserved verbatim by id. New videos are derived from
   feed-data.json "native" house entries whose media file exists
   under feed/ AND whose thumbnail exists under feed/thumbs/<id>.jpg.
   Duration is probed with ffprobe; without a probe the entry is
   skipped and logged rather than shipped with a made-up duration.

Run by .github/workflows/update-podcast-feeds.yml or by hand:
    python3 scripts/gen-podcast-feeds.py [site-root]
Stdlib only (ffprobe used opportunistically when present).
"""
import json
import os
import re
import subprocess
import sys
from datetime import datetime, timezone
from email.utils import format_datetime

PODCAST_BASE = "https://low-squad.pages.dev/podcast/"
SITE_BASE = "https://low-squad-website.com/"
ART_URL = PODCAST_BASE + "podcast-art-3000.png"
MEDIA_TYPES = {".mp4": "video/mp4", ".mp3": "audio/mpeg",
               ".m4a": "audio/x-m4a", ".wav": "audio/wav"}


def probe_duration(path):
    """Seconds (float) via ffprobe, or None when unavailable."""
    try:
        out = subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration",
             "-of", "csv=p=0", path],
            capture_output=True, text=True, timeout=30)
        return float(out.stdout.strip())
    except Exception:
        return None


def fmt_duration(seconds):
    s = int(round(seconds))
    h, rem = divmod(s, 3600)
    m, sec = divmod(rem, 60)
    return f"{h}:{m:02d}:{sec:02d}" if h else f"{m}:{sec:02d}"


def xml_escape(text):
    return (text.replace("&", "&amp;").replace("<", "&lt;")
            .replace(">", "&gt;").replace('"', "&quot;"))


# ---------------------------------------------------------------- podcast.xml
def build_item(ep, root):
    fname = ep["file"]
    fpath = os.path.join(root, "podcast", fname)
    ext = os.path.splitext(fname)[1].lower()
    url = PODCAST_BASE + fname
    pub = ep.get("pubDate")
    if not pub:
        dt = datetime.fromtimestamp(os.path.getmtime(fpath), timezone.utc)
        pub = format_datetime(dt)
    lines = [
        "<item>",
        f"<title>{xml_escape(ep['title'])}</title>",
        f"<description>{xml_escape(ep['description'])}</description>",
        f"<pubDate>{pub}</pubDate>",
        f'<enclosure url="{url}" length="{os.path.getsize(fpath)}" '
        f'type="{MEDIA_TYPES.get(ext, "application/octet-stream")}"/>',
        f'<guid isPermaLink="true">{url}</guid>',
    ]
    dur = probe_duration(fpath)
    if dur is not None:
        lines.append(f"<itunes:duration>{fmt_duration(dur)}</itunes:duration>")
    lines += [
        f'<itunes:image href="{ART_URL}"/>',
        f"<itunes:explicit>{'true' if ep.get('explicit') else 'false'}</itunes:explicit>",
        "</item>",
    ]
    return "\n".join(lines)


def update_podcast_xml(root):
    path = os.path.join(root, "podcast.xml")
    with open(path) as f:
        text = f.read()
    items = re.findall(r"<item>.*?</item>", text, re.S)
    guids = set(re.findall(r"<guid[^>]*>([^<]+)</guid>", text))

    manifest_path = os.path.join(root, "podcast", "feed-manifest.json")
    manifest = {"episodes": []}
    if os.path.exists(manifest_path):
        with open(manifest_path) as f:
            manifest = json.load(f)

    new_blocks, skipped = [], []
    for ep in manifest.get("episodes", []):
        fname = ep.get("file", "")
        fpath = os.path.join(root, "podcast", fname)
        if not fname or not os.path.exists(fpath):
            skipped.append(f"{fname or '?'} (file missing)")
            continue
        if PODCAST_BASE + fname in guids:
            continue  # already published — idempotent
        if not ep.get("title") or not ep.get("description"):
            skipped.append(f"{fname} (manifest lacks title/description)")
            continue
        new_blocks.append(build_item(ep, root))

    on_disk = {f for f in os.listdir(os.path.join(root, "podcast"))
               if os.path.splitext(f)[1].lower() in MEDIA_TYPES}
    manifested = {ep.get("file") for ep in manifest.get("episodes", [])}
    unmanifested = sorted(f for f in on_disk
                          if PODCAST_BASE + f not in guids
                          and f not in manifested)
    for f in unmanifested:
        skipped.append(f"{f} (no manifest entry — editorial call, not added)")

    if not new_blocks:
        print(f"podcast.xml: no new episodes ({len(items)} items stand)"
              + (f"; skipped: {'; '.join(skipped)}" if skipped else ""))
        return False
    first = text.index("<item>")
    text = text[:first] + "\n".join(new_blocks) + "\n" + text[first:]
    tmp = path + ".tmp"
    with open(tmp, "w") as f:
        f.write(text)
    os.replace(tmp, path)
    print(f"podcast.xml: +{len(new_blocks)} episode(s) "
          f"({len(items) + len(new_blocks)} items total)"
          + (f"; skipped: {'; '.join(skipped)}" if skipped else ""))
    return True


# ------------------------------------------------------- Roku channel feed
def strip_lead_emoji(title):
    return re.sub(r"^[^A-Za-z0-9]+", "", title).strip() or title


def update_roku_feed(root):
    path = os.path.join(root, "lowsquad-channel-feed.json")
    with open(path) as f:
        roku = json.load(f)
    videos = roku.get("shortFormVideos", [])
    have = {v.get("id") for v in videos}

    with open(os.path.join(root, "feed-data.json")) as f:
        feed = json.load(f)

    added, skipped = [], []
    for e in feed.get("entries", []):
        if e.get("type") != "native" or e.get("id") in have:
            continue
        src = e.get("src") or ""
        if not src.startswith("feed/"):
            continue
        media = os.path.join(root, src)
        thumb = os.path.join(root, "feed", "thumbs", f"{e['id']}.jpg")
        if not os.path.exists(media):
            skipped.append(f"{e['id']} (media file missing)")
            continue
        if not os.path.exists(thumb):
            skipped.append(f"{e['id']} (no thumbnail — not shipped without one)")
            continue
        dur = probe_duration(media)
        if dur is None:
            skipped.append(f"{e['id']} (duration unprobeable — not faked)")
            continue
        date = (e.get("verified") or datetime.now(timezone.utc).strftime("%Y-%m-%d"))
        sub = e.get("sub", "")
        videos.append({
            "id": e["id"],
            "title": strip_lead_emoji(e.get("title", "")),
            "content": {
                "dateAdded": f"{date}T12:00:00Z",
                "duration": int(round(dur)),
                "videos": [{"url": SITE_BASE + src, "quality": "HD",
                            "videoType": "MP4"}],
            },
            "thumbnail": SITE_BASE + f"feed/thumbs/{e['id']}.jpg",
            "releaseDate": date,
            "shortDescription": sub,
            "longDescription": sub + " — LOW SQUAD: Watch, react, go live. Together.",
            "genres": ["special interest", "music"],
            "tags": ["lowsquad", "ceolowkey", "elevation"],
        })
        added.append(e["id"])

    if not added:
        print("lowsquad-channel-feed.json: no new videos"
              + (f"; skipped: {'; '.join(skipped)}" if skipped else ""))
        return False
    roku["shortFormVideos"] = videos
    roku["lastUpdated"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    tmp = path + ".tmp"
    with open(tmp, "w") as f:
        json.dump(roku, f, indent=2, ensure_ascii=False)
    os.replace(tmp, path)
    print(f"lowsquad-channel-feed.json: +{len(added)} video(s): "
          f"{', '.join(added)}"
          + (f"; skipped: {'; '.join(skipped)}" if skipped else ""))
    return True


def main():
    root = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(
        os.path.dirname(os.path.abspath(__file__)))
    changed = update_podcast_xml(root)
    changed = update_roku_feed(root) or changed
    print("changed" if changed else "no changes")
    return 0


if __name__ == "__main__":
    sys.exit(main())

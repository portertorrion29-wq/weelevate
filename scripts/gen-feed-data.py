#!/usr/bin/env python3
"""gen-feed-data.py — repo-side feed-data.json generator (LOW SQUAD).

WHAT IT DOES
Rebuilds the AUTO section of feed-data.json from the house's own
CONNECTED PLATFORM sources (Torrion's order, Dec 26, 2026: the website
updates itself off everything already connected) and merges it with
the curated entries:

  * YouTube RSS for both house channels (LOW SQUAD Entertainment +
    flagship @LOWSQUAD602) → "player" cards in the exact shape
    feed-engine.js already renders.
  * Bluesky public API (no auth) for @lowsquad.bsky.social → newest
    own posts as "door" cards linking to the real posts.
  * Mastodon public API (no auth) for @lowsquad@mastodon.social →
    newest own posts as "door" cards linking to the real posts.

Rules:
  * Every existing NON-auto entry is preserved verbatim, in order
    (never-delete law — curation is never touched by this script).
  * Auto entries (ids "yt-auto-…" / "social-auto-…") are rebuilt from
    scratch each run. A YouTube video that already has a curated card
    is skipped — the curated card wins, no duplicates.
  * If a source cannot be read, that source's previous auto entries
    are carried over untouched (last-good law) and the run still
    succeeds. If EVERY source fails, the script exits 1 and writes
    nothing — the file on disk stays the last good one.
  * Counts are never invented: this script carries posts and videos
    only. Platforms with no honest public source (TikTok / Instagram /
    Facebook / YouTube counts, Spotify stats, Twitch followers) are
    NOT pulled — see SELF-UPDATE-INVENTORY.md's source table.
  * Idempotent: if the rebuilt auto section is identical to the one
    on disk, the file is not rewritten at all (no empty bot commits).

Run by .github/workflows/update-feed-data.yml (every 2 hours) or by
hand:  python3 scripts/gen-feed-data.py [site-root]
site-root defaults to the parent of this script's folder.
Stdlib only. No credentials — every source here is public.
"""
import json
import os
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone

CHANNELS = [
    {
        "key": "ent",
        "channel_id": "UCF9m8RDIhX7H3_TkrJj5FrA",
        "handle": "@lowsquadentertainment",
        "badge": "▶️ YOUTUBE — LOW SQUAD ENTERTAINMENT",
    },
    {
        "key": "fs",
        "channel_id": "UCZ7SgzmMfkpfF0VJcV3oPxA",
        "handle": "@LOWSQUAD602",
        "badge": "▶️ YOUTUBE — @LOWSQUAD602",
    },
]
BLUESKY_HANDLE = "lowsquad.bsky.social"
MASTODON_ID = "117814198734544341"  # @lowsquad@mastodon.social
MASTODON_BASE = "https://mastodon.social"
SOCIAL_CAP = 5
AUTO_PREFIXES = ("yt-auto-", "social-auto-")
HOUSE_TAGS = ["#LOWSQUAD", "#CEOLOWKEY", "#NightOwlSessions", "#FYP", "#viral"]
FALLBACK_SUB = ("Off the LOW SQUAD YouTube shelf — watch, react, go live. "
                "Together. Night Owl Sessions nightly 9 PM CT.")
NS = {
    "atom": "http://www.w3.org/2005/Atom",
    "yt": "http://www.youtube.com/xml/schemas/2015",
    "media": "http://search.yahoo.com/mrss/",
}
UA = {"User-Agent": "Mozilla/5.0 (LOW SQUAD feed generator)"}


def fetch(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def is_auto(entry):
    return str(entry.get("id", "")).startswith(AUTO_PREFIXES)


def clip(text, limit):
    text = " ".join((text or "").split())
    if len(text) > limit:
        return text[:limit - 1].rsplit(" ", 1)[0] + "…"
    return text


# ------------------------------------------------------------------- YouTube
def parse_rss(raw):
    root = ET.fromstring(raw)
    out = []
    for e in root.findall("atom:entry", NS):
        vid_el = e.find("yt:videoId", NS)
        title_el = e.find("atom:title", NS)
        pub_el = e.find("atom:published", NS)
        if vid_el is None or title_el is None:
            continue
        desc = ""
        grp = e.find("media:group", NS)
        if grp is not None:
            d = grp.find("media:description", NS)
            if d is not None and d.text:
                desc = " ".join(d.text.split())
        out.append({
            "video_id": vid_el.text.strip(),
            "title": " ".join((title_el.text or "").split()),
            "published": (pub_el.text or "")[:10] if pub_el is not None else "",
            "description": desc,
        })
    return out


def yt_entry(chan, video):
    vid = video["video_id"]
    sub = clip(video["description"], 220) or FALLBACK_SUB
    return {
        "id": f"yt-auto-{chan['key']}-{vid}",
        "surface": "river",
        "badge": chan["badge"],
        "title": video["title"],
        "sub": sub,
        "hashtags": list(HOUSE_TAGS),
        "verified": video["published"] or datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        "status": "verified",
        "backupId": None,
        "platform": "youtube",
        "creator": chan["handle"],
        "type": "player",
        "kind": "iframe",
        "embedSrc": f"https://www.youtube.com/embed/{vid}",
        "embedTitle": "LOW SQUAD on YouTube",
        "embedAllow": "accelerometer; encrypted-media; picture-in-picture",
        "thumb": f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg",
        "aspect": "yt",
        "sourceUrl": f"https://www.youtube.com/watch?v={vid}",
        "autoSource": chan["channel_id"],
        "_published": video["published"],
    }


def curated_video_ids(entries):
    ids = set()
    for e in entries:
        for field in ("embedSrc", "sourceUrl"):
            v = e.get(field) or ""
            m = re.search(r"(?:embed/|watch\?v=|youtu\.be/)([\w-]{11})", v)
            if m:
                ids.add(m.group(1))
    return ids


# -------------------------------------------------------------------- social
def door_entry(prefix, platform, badge, creator, post_id, date, text,
               post_url, profile_url, profile_label, source_key):
    text = clip(text, 400)
    return {
        "id": f"social-auto-{prefix}-{post_id}",
        "surface": "river",
        "badge": badge,
        "title": clip(text, 90),
        "sub": clip(text, 220),
        "hashtags": list(HOUSE_TAGS),
        "verified": date,
        "status": "verified",
        "backupId": None,
        "platform": platform,
        "creator": creator,
        "type": "door",
        "doorTitle": clip(text, 90),
        "doorDesc": clip(text, 220),
        "doorStatus": "PUBLIC POST — READ IT ON THE PLATFORM",
        "buttons": [
            {"href": post_url, "label": "OPEN THE POST"},
            {"href": profile_url, "label": profile_label},
        ],
        "sourceUrl": post_url,
        "autoSource": source_key,
        "_published": date,
    }


def bluesky_entries():
    url = ("https://public.api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed"
           f"?actor={BLUESKY_HANDLE}&limit=20&filter=posts_no_replies")
    data = json.loads(fetch(url))
    out = []
    for item in data.get("feed", []):
        post = item.get("post", {})
        if (post.get("author", {}).get("handle") != BLUESKY_HANDLE
                or item.get("reason")):
            continue  # own posts only — no reposts, no one else's content
        rec = post.get("record", {})
        rkey = (post.get("uri") or "").rsplit("/", 1)[-1]
        if not rkey or not rec.get("text"):
            continue
        out.append(door_entry(
            "bsky", "bluesky", "🦋 BLUESKY — LOW SQUAD",
            f"@{BLUESKY_HANDLE}", rkey,
            (rec.get("createdAt") or "")[:10],
            rec["text"],
            f"https://bsky.app/profile/{BLUESKY_HANDLE}/post/{rkey}",
            f"https://bsky.app/profile/{BLUESKY_HANDLE}",
            "THE BLUESKY PROFILE", f"bsky:{BLUESKY_HANDLE}"))
        if len(out) >= SOCIAL_CAP:
            break
    return out


def mastodon_entries():
    url = f"{MASTODON_BASE}/api/v1/accounts/{MASTODON_ID}/statuses?limit=10"
    data = json.loads(fetch(url))
    out = []
    for st in data:
        if st.get("reblog") or st.get("in_reply_to_id"):
            continue  # own top-level posts only
        text = re.sub(r"<[^>]+>", " ", st.get("content") or "")
        text = (text.replace("&amp;", "&").replace("&lt;", "<")
                .replace("&gt;", ">").replace("&quot;", '"')
                .replace("&#39;", "'"))
        if not text.strip():
            continue
        out.append(door_entry(
            "masto", "mastodon", "🐘 MASTODON — LOW SQUAD",
            "@lowsquad@mastodon.social", st["id"],
            (st.get("created_at") or "")[:10], text, st["url"],
            f"{MASTODON_BASE}/@lowsquad", "THE MASTODON PROFILE",
            "masto:mastodon.social/@lowsquad"))
        if len(out) >= SOCIAL_CAP:
            break
    return out


# ---------------------------------------------------------------------- main
def main():
    root = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(
        os.path.dirname(os.path.abspath(__file__)))
    path = os.path.join(root, "feed-data.json")
    with open(path) as f:
        data = json.load(f)
    entries = data.get("entries", [])
    curated = [e for e in entries if not is_auto(e)]
    old_auto = [e for e in entries if is_auto(e)]
    seen = curated_video_ids(curated)

    sources = []  # (label, source_key, builder)
    for chan in CHANNELS:
        sources.append((
            f"YouTube {chan['handle']}", chan["channel_id"],
            lambda c=chan: [yt_entry(c, v) for v in parse_rss(fetch(
                "https://www.youtube.com/feeds/videos.xml"
                f"?channel_id={c['channel_id']}"))
                if v["video_id"] not in seen]))
    sources.append(("Bluesky", f"bsky:{BLUESKY_HANDLE}", bluesky_entries))
    sources.append(("Mastodon", "masto:mastodon.social/@lowsquad",
                    mastodon_entries))

    new_auto, failures = [], 0
    for label, key, build in sources:
        try:
            built = build()
            print(f"{label}: {len(built)} auto cards")
            new_auto.extend(built)
        except Exception as ex:
            failures += 1
            kept = [e for e in old_auto if e.get("autoSource") == key]
            print(f"WARN: {label} failed ({ex}) — carrying over "
                  f"{len(kept)} last-good cards")
            new_auto.extend(kept)

    if failures == len(sources):
        print("ERROR: all sources failed — writing nothing (last-good stands)")
        return 1

    new_auto.sort(key=lambda e: e.get("_published", ""), reverse=True)
    for e in new_auto:
        e.pop("_published", None)

    if [json.dumps(e, sort_keys=True) for e in new_auto] == \
       [json.dumps(e, sort_keys=True) for e in old_auto]:
        print("no change in auto section — file untouched")
        return 0

    data["entries"] = new_auto + curated
    data["generated"] = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    data["generator"] = (
        "crew curation (FEED-SOURCES.md) + scripts/gen-feed-data.py auto "
        "section rebuilt from connected platform sources (YouTube RSS x2, "
        "Bluesky public API, Mastodon public API)")
    tmp = path + ".tmp"
    with open(tmp, "w") as f:
        json.dump(data, f, indent=1, ensure_ascii=False)
    os.replace(tmp, path)
    print(f"feed-data.json rebuilt: {len(new_auto)} auto + "
          f"{len(curated)} curated = {len(data['entries'])} entries")
    return 0


if __name__ == "__main__":
    sys.exit(main())

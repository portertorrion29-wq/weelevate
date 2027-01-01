#!/usr/bin/env python3
"""self-improve.py — repo-side SELF-IMPROVEMENT pass for low-squad-website.com.

Torrion's order (Dec 26, 2026, ~20:03 MST): "Make it to where the website
updates itself but also CHANGES itself too at the same time — better and
better." The self-UPDATING engine (self-update.js + the repo generators)
keeps content fresh; this pass is the self-CHANGING layer: a scheduled,
agent-independent improvement sweep that checks the site, applies SAFE
pre-approved improvements automatically, and logs every change. It runs
from .github/workflows/self-improve.yml (daily + manual dispatch) or by
hand:  python3 scripts/self-improve.py [site-root]

ONE PASS, IN ORDER — each improvement lands as its OWN git commit so
the history is reversible commit by commit:

  a. ANTENNA RE-PIN — guide channels pinned to a specific YouTube live
     broadcast video (the CH 15-18 pattern in channel-registry.json:
     type "youtube-live", route = a concrete video embed, note carries
     the live_stream fallback with the channel ID) are checked against
     the channel's own /live route. If the pin is stale (the broadcast
     rolled/ended) and the channel's CURRENT live video verifies
     (oEmbed 200 + watch page isLive + playableInEmbed), the pin is
     updated in channel-registry.json and in the baked embed URLs of
     the entry's placement pages. If no live broadcast is on, the pin
     is left standing and the verdict is logged — a pin is never faked.
  b. DEAD-CARD SWAP — every YouTube video ID referenced by
     feed-data.json is probed via oEmbed. A dead card whose entry
     declares a backupId pointing at a verified-alive backup entry is
     swapped to the backup. A dead card with no backup is FLAGGED in
     improvement-proposals.md for the crew — never silently dropped
     (never-delete law).
  c. NUMBER TRUE-UPS — counts are recomputed from the public sources
     already wired (YouTube RSS for both house channels, podcast.xml
     item count, feed-data.json totals). The site has NO single
     numbers source the pages read — the counts are hard-coded per
     page — so this step NEVER rewrites pages. It writes the true
     numbers + the stale printed locations into
     improvement-proposals.md for crew review (only when they change).
  d. HOUSEKEEPING — search-index.json regenerated with the existing
     build-search-index.py; sitemap.xml lastmod refreshed for pages
     whose last git change is newer than the printed lastmod; the
     mirror package rebuilt with scripts/build-mirror-package.py when
     its source paths exist (they live outside the repo — on the
     Actions runner the step logs the skip honestly instead).
  e. CHANGELOG — a dated entry is prepended to changelog.json at the
     repo root describing exactly what this pass changed (or
     "checked, nothing to change"), with every check's verdict.
  f. PROPOSALS, NOT ACTIONS — anything outside the allowlist above
     (copy changes, layout changes, new pages, number rewrites in
     hard-coded pages) is only ever written into
     improvement-proposals.md for crew review. This script never
     applies those itself.

HARD GUARDS
  * Never delete a file or an entry. Writes are whole-file replaces of
    data files this pass owns, or surgical ID swaps inside embed URLs.
  * No file it writes exceeds 24 MiB (checked before every write).
  * Every output is scanned before commit: the banned grey-beanie
    poster hash (47b05e7e…) anywhere in new content aborts that
    change; a phone-number pattern that was NOT in the previous
    version of the file aborts that change. Aborts are logged, the
    last-good file stands.
  * Every network check fails safe: on any fetch error the last-good
    data stands and the failure is logged. A failed check never
    produces a change.
  * Idempotent: no change = no commit (the changelog entry is the
    pass's own audit record and is the one intentional exception —
    one entry per run, by design).

Stdlib only. No credentials — every source here is public.
Bot identity for commits: LOW SQUAD Bot
<portertorrion29-wq@users.noreply.github.com> (same as the other
repo-CI workflows).
"""
import json
import os
import re
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone

UA = {"User-Agent": "Mozilla/5.0 (LOW SQUAD self-improve pass)"}
BOT_NAME = "LOW SQUAD Bot"
BOT_EMAIL = "portertorrion29-wq@users.noreply.github.com"
MAX_BYTES = 24 * 1024 * 1024
BANNED_MARK = "47b05e7e"
PHONE_RE = re.compile(
    r"(?<!\d)(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}(?!\d)")
VID_RE = re.compile(r"(?:embed/|watch\?v=|youtu\.be/|vi/)([\w-]{11})")
# Resolver tokens that appear where a video ID would sit in an embed
# URL but are NOT videos: the playlist player (embed/videoseries?list=)
# and the live resolver (embed/live_stream?channel=). Probing them on
# oEmbed 404s forever — they must never be scanned as videos.
RESOLVER_TOKENS = {"videoseries", "live_stream"}
CHANNELS = [  # same two house channels gen-feed-data.py pulls
    {"key": "ent", "channel_id": "UCF9m8RDIhX7H3_TkrJj5FrA",
     "handle": "@lowsquadentertainment"},
    {"key": "fs", "channel_id": "UCZ7SgzmMfkpfF0VJcV3oPxA",
     "handle": "@LOWSQUAD602"},
]
NS = {"atom": "http://www.w3.org/2005/Atom"}

LOG = []
CHANGES = []          # human lines for the changelog
PROPOSALS = []        # (dedupe_key, title, body) for improvement-proposals.md
CHECKS = {}           # structured verdicts for the changelog


def note(msg):
    LOG.append(msg)
    print(msg, flush=True)


def today():
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")


def fetch(url, timeout=25):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def oembed_state(vid):
    """'alive' (200), 'dead' (404/401/403), or 'unknown' (anything else)."""
    url = ("https://www.youtube.com/oembed?url=" + urllib.parse.quote(
        f"https://www.youtube.com/watch?v={vid}", safe="") + "&format=json")
    try:
        fetch(url, timeout=15)
        return "alive"
    except urllib.error.HTTPError as e:
        return "dead" if e.code in (400, 401, 403, 404) else "unknown"
    except Exception:
        return "unknown"


# --------------------------------------------------------------------- git
def git(root, *args, check=False):
    return subprocess.run(["git", "-C", root, *args],
                          capture_output=True, text=True, timeout=120)


def is_repo(root):
    return git(root, "rev-parse", "--git-dir").returncode == 0


def commit_paths(root, paths, message, no_commit):
    """Commit exactly `paths` as one commit. Returns True if committed."""
    paths = [p for p in paths if p]
    if not paths:
        return False
    if no_commit or not is_repo(root):
        note(f"  commit skipped ({'--no-commit' if no_commit else 'not a git repo'}): {message}")
        return False
    status = git(root, "status", "--porcelain", "--", *paths).stdout.strip()
    if not status:
        note(f"  no git change to commit: {message}")
        return False
    git(root, "add", "--", *paths)
    r = git(root, "-c", f"user.name={BOT_NAME}", "-c",
            f"user.email={BOT_EMAIL}", "commit", "-m", message, "--", *paths)
    if r.returncode != 0:
        note(f"  WARN: commit failed ({message}): {r.stderr.strip()[:200]}")
        return False
    note(f"  committed: {message}")
    return True


# ------------------------------------------------------------------ guards
def guard_ok(path, new_text, old_text):
    """True when the new content passes the hard guards."""
    if BANNED_MARK in new_text:
        note(f"  GUARD ABORT {path}: banned poster hash present in output")
        return False
    new_phones = set(PHONE_RE.findall(new_text))
    old_phones = set(PHONE_RE.findall(old_text or ""))
    fresh = new_phones - old_phones
    if fresh:
        note(f"  GUARD ABORT {path}: phone-number pattern(s) introduced "
             f"({len(fresh)} new) — change not applied")
        return False
    if len(new_text.encode("utf-8")) > MAX_BYTES:
        note(f"  GUARD ABORT {path}: output over 24 MiB — change not applied")
        return False
    return True


def write_guarded(root, rel, new_text):
    """Write rel under root if changed + guarded. Returns 'written' /
    'same' / 'aborted'."""
    path = os.path.join(root, rel)
    old_text = ""
    if os.path.exists(path):
        with open(path, encoding="utf-8", errors="replace") as f:
            old_text = f.read()
    if new_text == old_text:
        return "same"
    if not guard_ok(rel, new_text, old_text):
        return "aborted"
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        f.write(new_text)
    os.replace(tmp, path)
    return "written"


def dump_json(data):
    return json.dumps(data, indent=1, ensure_ascii=False)


# ------------------------------------------------------- a. antenna re-pin
def resolve_channel_live(ucid):
    """(video_id, is_live) from the channel's /live route, or
    (None, False) when unreadable / not live. Fails safe."""
    try:
        html = fetch(f"https://www.youtube.com/channel/{ucid}/live",
                     timeout=30).decode("utf-8", "replace")
    except Exception as ex:
        note(f"    /live fetch failed for {ucid}: {ex}")
        return None, False
    m = (re.search(r'rel="canonical" href="https://www\.youtube\.com/'
                   r'watch\?v=([\w-]{11})"', html)
         or re.search(r'"canonicalUrl":"https://www\.youtube\.com/'
                      r'watch\?v=([\w-]{11})"', html))
    is_live = '"isLive":true' in html or '"isLiveNow":true' in html
    return (m.group(1) if m else None), is_live


def verify_live_video(vid):
    """Candidate pin must be alive on oEmbed AND live + embeddable on
    its watch page. Any doubt -> False (pin is never faked)."""
    if oembed_state(vid) != "alive":
        return False
    try:
        html = fetch(f"https://www.youtube.com/watch?v={vid}",
                     timeout=30).decode("utf-8", "replace")
    except Exception as ex:
        note(f"    watch-page fetch failed for {vid}: {ex}")
        return False
    return ('"playableInEmbed":true' in html
            and ('"isLive":true' in html or '"isLiveNow":true' in html))


def step_antenna(root, no_commit):
    note("== a. ANTENNA RE-PIN ==")
    rel = "channel-registry.json"
    path = os.path.join(root, rel)
    with open(path, encoding="utf-8") as f:
        reg = json.load(f)
    verdicts, changed_files = [], []
    reg_dirty = False
    for ch in reg.get("channels", []):
        route = ch.get("route") or ""
        m = re.search(r"youtube\.com/embed/([\w-]{11})", route)
        fb = re.search(r"live_stream\?channel=(UC[\w-]{22})",
                       ch.get("note") or "")
        if not (m and fb and ch.get("type") == "youtube-live"):
            continue  # not a pinned-live entry (the CH 15-18 pattern)
        pin, ucid = m.group(1), fb.group(1)
        label = f"{ch.get('guide', '?')} {ch.get('name')}"
        current, is_live = resolve_channel_live(ucid)
        if current is None:
            v = f"{label}: check failed/unreadable — pin {pin} left standing"
            note("  " + v)
            verdicts.append(v)
            continue
        if current == pin:
            v = f"{label}: pin {pin} is the current live broadcast — current"
            note("  " + v)
            verdicts.append(v)
            continue
        if not is_live:
            v = (f"{label}: channel not live at check time (/live -> "
                 f"{current}) — pin {pin} left standing")
            note("  " + v)
            verdicts.append(v)
            continue
        if not verify_live_video(current):
            v = (f"{label}: candidate {current} did not verify as a live "
                 f"embeddable broadcast — pin {pin} left standing")
            note("  " + v)
            verdicts.append(v)
            continue
        # --- verified re-pin: registry first, then the baked page data
        ch["route"] = route.replace(pin, current)
        old_verified = ch.get("verified", "")
        ch["verified"] = (
            f"SELF-IMPROVE auto re-pin {today()}: previous pin {pin} had "
            f"rolled/ended; channel /live canonical = {current} (isLive "
            f"true, playableInEmbed true, oEmbed 200). Prior evidence: "
            f"{old_verified[:160]}")
        ch["lastVerified"] = today()
        ch["note"] = (ch.get("note") or "") + (
            f" AUTO RE-PIN {today()} by scripts/self-improve.py: "
            f"{pin} -> {current}.")
        reg_dirty = True
        touched = []
        for page in ch.get("placements", []):
            p = os.path.join(root, page)
            if not os.path.exists(p):
                continue
            with open(p, encoding="utf-8", errors="replace") as f:
                text = f.read()
            new = text.replace(f"embed/{pin}?", f"embed/{current}?")
            if new != text:
                if write_guarded(root, page, new) == "written":
                    touched.append(page)
        v = (f"{label}: RE-PINNED {pin} -> {current} (registry"
             + (f" + pages: {', '.join(touched)}" if touched else "")
             + ")")
        note("  " + v)
        verdicts.append(v)
        CHANGES.append(v)
        changed_files.extend(touched)
    CHECKS["antenna"] = verdicts
    if reg_dirty:
        reg["lastVerified"] = today()
        if write_guarded(root, rel, dump_json(reg)) == "written":
            commit_paths(root, [rel] + changed_files,
                         "Self-improve: antenna re-pin (guide pins follow "
                         "the channels' current live broadcasts)", no_commit)
        else:
            note("  registry write aborted by guard — re-pin not applied")
    else:
        note("  no re-pins needed")
    return


# -------------------------------------------------------- b. dead-card swap
def entry_video(entry):
    for field in ("embedSrc", "sourceUrl", "thumb"):
        m = VID_RE.search(entry.get(field) or "")
        if m and m.group(1) not in RESOLVER_TOKENS:
            return m.group(1)
    return None


def step_dead_cards(root, no_commit):
    note("== b. DEAD-CARD SWAP ==")
    rel = "feed-data.json"
    with open(os.path.join(root, rel), encoding="utf-8") as f:
        data = json.load(f)
    entries = data.get("entries", [])
    by_id = {e.get("id"): e for e in entries}
    vids = []
    for e in entries:
        for field in ("embedSrc", "sourceUrl", "thumb"):
            vids += [v for v in VID_RE.findall(e.get(field) or "")
                     if v not in RESOLVER_TOKENS]
    uniq = sorted(set(vids))
    note(f"  scanning {len(uniq)} unique YouTube IDs across "
         f"{len(entries)} entries…")
    state = {}
    for i, vid in enumerate(uniq, 1):
        state[vid] = oembed_state(vid)
        if i % 25 == 0:
            note(f"    …{i}/{len(uniq)} probed")
    alive = sum(1 for s in state.values() if s == "alive")
    dead = sorted(v for v, s in state.items() if s == "dead")
    unknown = sum(1 for s in state.values() if s == "unknown")
    note(f"  probe results: {alive} alive, {len(dead)} dead, "
         f"{unknown} unknown (unknown = left standing, fail-safe)")
    swapped, flagged = [], []
    for e in entries:
        vid = entry_video(e)
        if not vid or state.get(vid) != "dead":
            continue
        backup = by_id.get(e.get("backupId") or "")
        bvid = entry_video(backup) if backup else None
        if backup and bvid and bvid != vid and state.get(bvid) == "alive":
            for field in ("embedSrc", "sourceUrl", "thumb"):
                if e.get(field):
                    e[field] = e[field].replace(vid, bvid)
            swapped.append(f"{e['id']}: {vid} -> {bvid} "
                           f"(backup {backup['id']})")
            CHANGES.append(f"Dead-card swap: {e['id']} now plays its "
                           f"verified backup ({bvid})")
        else:
            flagged.append((e, vid))
    # one proposal per dead VIDEO, listing every card it takes down
    by_vid = {}
    for e, vid in flagged:
        by_vid.setdefault(vid, []).append(e)
    for vid, es in sorted(by_vid.items()):
        listing = "; ".join(
            f"{e['id']} (\"{e.get('title', '')}\")" for e in es)
        PROPOSALS.append((
            f"dead-card:{vid}",
            f"Dead video {vid} — {len(es)} feed card(s) point at it",
            f"YouTube video `{vid}` is reported dead by oEmbed (404) "
            f"and **{len(es)} feed card(s)** point at it: {listing}. "
            f"None of these entries declares a backupId with a "
            f"verified-alive backup. Per the never-delete law the "
            f"cards stay in the feed; the crew can point them at a "
            f"living copy or retire them by hand. The self-improve "
            f"pass will not drop them."))
    CHECKS["deadCards"] = {
        "scanned": len(uniq), "alive": alive, "dead": len(dead),
        "unknown": unknown,
        "swapped": [s for s in swapped],
        "flaggedNoBackup": [f"{vid} x{len(es)} card(s)"
                            for vid, es in sorted(by_vid.items())],
    }
    note(f"  swapped: {len(swapped)}, flagged for crew: {len(flagged)}")
    if swapped:
        if write_guarded(root, rel, dump_json(data)) == "written":
            commit_paths(root, [rel],
                         f"Self-improve: swap {len(swapped)} dead feed "
                         f"card(s) to verified backups", no_commit)
        else:
            note("  feed-data write aborted by guard — swaps not applied")
    return


# --------------------------------------------------------- c. number true-ups
def rss_count(channel_id):
    import xml.etree.ElementTree as ET
    raw = fetch("https://www.youtube.com/feeds/videos.xml"
                f"?channel_id={channel_id}", timeout=30)
    root_el = ET.fromstring(raw)
    return len(root_el.findall("atom:entry", NS))


def step_numbers(root):
    note("== c. NUMBER TRUE-UPS (proposals only — pages are hard-coded) ==")
    numbers = {}
    try:
        with open(os.path.join(root, "podcast.xml"),
                  encoding="utf-8") as f:
            numbers["podcastXmlItems"] = len(
                re.findall(r"<item>", f.read()))
    except Exception as ex:
        note(f"  podcast.xml unreadable: {ex}")
    try:
        with open(os.path.join(root, "feed-data.json"),
                  encoding="utf-8") as f:
            entries = json.load(f).get("entries", [])
        auto = sum(1 for e in entries
                   if str(e.get("id", "")).startswith(
                       ("yt-auto-", "social-auto-")))
        numbers["feedDataEntries"] = len(entries)
        numbers["feedDataAuto"] = auto
        numbers["feedDataCurated"] = len(entries) - auto
    except Exception as ex:
        note(f"  feed-data.json unreadable: {ex}")
    for chan in CHANNELS:
        try:
            numbers[f"youtubeRssWindow:{chan['handle']}"] = rss_count(
                chan["channel_id"])
        except Exception as ex:
            note(f"  RSS failed for {chan['handle']}: {ex} "
                 f"(number not stated, never invented)")
    # printed episode claims across the hard-coded pages
    claims = {}
    for name in sorted(os.listdir(root)):
        if not name.endswith(".html"):
            continue
        try:
            with open(os.path.join(root, name),
                      encoding="utf-8", errors="replace") as f:
                text = f.read()
        except Exception:
            continue
        for val in re.findall(r"(\d{2,4})\s+(?:published\s+)?episodes",
                              text, re.I):
            claims.setdefault(val, set()).add(name)
    claims = {v: sorted(fs) for v, fs in sorted(claims.items())}
    numbers["printedEpisodeClaims"] = claims
    CHECKS["numbers"] = numbers
    for k, v in numbers.items():
        note(f"  {k}: {v}")
    body_lines = [
        "True numbers recomputed from the public sources already wired "
        "(no page was rewritten — the counts are hard-coded per page, "
        "so these are crew true-ups):",
        "",
        f"- podcast.xml items (the house podcast feed): "
        f"**{numbers.get('podcastXmlItems', 'unreadable')}**",
        f"- feed-data.json entries: **{numbers.get('feedDataEntries', '?')}** "
        f"({numbers.get('feedDataAuto', '?')} auto + "
        f"{numbers.get('feedDataCurated', '?')} curated)",
    ]
    for chan in CHANNELS:
        key = f"youtubeRssWindow:{chan['handle']}"
        if key in numbers:
            body_lines.append(
                f"- YouTube RSS window {chan['handle']}: "
                f"**{numbers[key]}** videos (RSS carries only the newest "
                f"~15 — this is a window count, never a channel total)")
    body_lines += [
        "",
        "Printed \"N episodes\" claims found in the hard-coded pages "
        "(value -> pages):",
    ]
    for val, files in claims.items():
        mark = (" — matches podcast.xml" if
                str(numbers.get("podcastXmlItems")) == val else "")
        body_lines.append(f"- **{val} episodes**: {', '.join(files)}{mark}")
    body_lines += [
        "",
        "Claims that differ from podcast.xml mostly describe the "
        "Spotify shows; Spotify stats have NO public source, so the "
        "pass cannot verify or correct them — they stay crew-verified "
        "numbers, listed here so a human can true them up by hand.",
    ]
    PROPOSALS.append(("numbers:true-ups", "NUMBER TRUE-UPS — printed "
                      "counts vs wired sources", "\n".join(body_lines)))
    return


# ------------------------------------------------------------ d. housekeeping
def step_housekeeping(root, no_commit, mirror_out):
    note("== d. HOUSEKEEPING ==")
    results = {}
    # search index
    idx_rel = "search-index.json"
    idx_path = os.path.join(root, idx_rel)
    before = None
    if os.path.exists(idx_path):
        with open(idx_path, "rb") as f:
            before = f.read()
    try:
        r = subprocess.run([sys.executable, "build-search-index.py"],
                           cwd=root, capture_output=True, text=True,
                           timeout=900)
        after = None
        if os.path.exists(idx_path):
            with open(idx_path, "rb") as f:
                after = f.read()
        if r.returncode != 0:
            results["searchIndex"] = f"generator failed: {r.stderr.strip()[:160]}"
            note(f"  search-index: {results['searchIndex']}")
        elif after != before:
            # guard the regenerated file against its predecessor
            old_t = before.decode("utf-8", "replace") if before else ""
            new_t = after.decode("utf-8", "replace")
            if guard_ok(idx_rel, new_t, old_t):
                results["searchIndex"] = "regenerated (changed)"
                CHANGES.append("Housekeeping: search-index.json regenerated")
                commit_paths(root, [idx_rel],
                             "Self-improve: regenerate search index",
                             no_commit)
            else:
                if before is not None:
                    with open(idx_path, "wb") as f:
                        f.write(before)
                results["searchIndex"] = "regeneration aborted by guard"
        else:
            results["searchIndex"] = "regenerated (no change)"
        note(f"  search-index: {results['searchIndex']}")
    except Exception as ex:
        results["searchIndex"] = f"failed: {ex}"
        note(f"  search-index: {results['searchIndex']}")
    # sitemap lastmod from git history
    sm_rel = "sitemap.xml"
    sm_path = os.path.join(root, sm_rel)
    updated = 0
    if os.path.exists(sm_path) and is_repo(root):
        with open(sm_path, encoding="utf-8") as f:
            text = f.read()
        cache = {}

        def git_date(rel_path):
            if rel_path not in cache:
                r = git(root, "log", "-1", "--format=%cs", "--", rel_path)
                cache[rel_path] = (r.stdout.strip()
                                   if r.returncode == 0 else "")
            return cache[rel_path]

        def fix_url(m):
            nonlocal updated
            block, loc, lastmod = m.group(0), m.group(1), m.group(2)
            rel_path = urllib.parse.urlparse(loc).path.lstrip("/") \
                or "index.html"
            if not os.path.exists(os.path.join(root, rel_path)):
                return block
            d = git_date(rel_path)
            if d and d > lastmod:
                updated += 1
                return block.replace(f"<lastmod>{lastmod}</lastmod>",
                                     f"<lastmod>{d}</lastmod>")
            return block

        new_text = re.sub(
            r"<url><loc>([^<]+)</loc><lastmod>(\d{4}-\d{2}-\d{2})</lastmod>",
            fix_url, text)
        if new_text != text:
            if write_guarded(root, sm_rel, new_text) == "written":
                results["sitemap"] = f"{updated} lastmod(s) refreshed"
                CHANGES.append(
                    f"Housekeeping: sitemap.xml lastmod refreshed for "
                    f"{updated} page(s)")
                commit_paths(root, [sm_rel],
                             "Self-improve: refresh sitemap lastmod",
                             no_commit)
            else:
                results["sitemap"] = "update aborted by guard"
        else:
            results["sitemap"] = "lastmod current (no refresh needed)"
    else:
        results["sitemap"] = "skipped (no sitemap or not a git repo)"
    note(f"  sitemap: {results['sitemap']}")
    # mirror package
    prev = os.path.expanduser(
        "~/workspace/expansion-mirrors/lowsquad-trimmed")
    script = os.path.join(root, "scripts", "build-mirror-package.py")
    if os.path.isdir(prev) and os.path.exists(script):
        out = mirror_out or (prev + "-next")
        try:
            r = subprocess.run([sys.executable, script, root, prev, out],
                               capture_output=True, text=True, timeout=1800)
            tail = (r.stdout.strip().splitlines() or [""])[-1]
            results["mirrorPackage"] = (
                f"rebuilt -> {out} ({tail})" if r.returncode == 0
                else f"build failed: {r.stderr.strip()[:160]}")
            # a rebuild is a housekeeping ACTION, not a site change:
            # its output lives outside the repo, so it is recorded in
            # the checks above but never counts toward CHANGES (a
            # no-op pass must read "checked, nothing to change").
        except Exception as ex:
            results["mirrorPackage"] = f"failed: {ex}"
    else:
        results["mirrorPackage"] = (
            "skipped — the previous package lives outside the repo "
            "(~/workspace/expansion-mirrors/lowsquad-trimmed); not "
            "present on this machine/runner")
        PROPOSALS.append((
            "mirror-package:source-absent",
            "Mirror package rebuild — source paths live outside the repo",
            "scripts/build-mirror-package.py starts from the previous "
            "package in ~/workspace/expansion-mirrors/, which is not "
            "part of this repo, so the GitHub Actions run of "
            "self-improve cannot rebuild the mirror package. Options "
            "for the crew: vendor the previous package into the repo, "
            "or keep mirror rebuilds on the house box (where the step "
            "runs today). Named, not faked."))
    note(f"  mirror package: {results['mirrorPackage']}")
    CHECKS["housekeeping"] = results
    return


# ---------------------------------------------------------------- e. changelog
def step_changelog(root, no_commit):
    note("== e. CHANGELOG ==")
    rel = "changelog.json"
    path = os.path.join(root, rel)
    data = {"title": "LOW SQUAD — self-improvement changelog",
            "law": "Every self-improve pass prepends one dated entry: "
                   "what changed, or that it checked and changed "
                   "nothing. Nothing is ever deleted from this log.",
            "entries": []}
    if os.path.exists(path):
        try:
            with open(path, encoding="utf-8") as f:
                data = json.load(f)
        except Exception as ex:
            note(f"  existing changelog unreadable ({ex}) — starting "
                 f"fresh would lose history; aborting changelog step")
            return
    entry = {
        "date": today(),
        "runAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "engine": "scripts/self-improve.py",
        "result": "changed" if CHANGES else "checked, nothing to change",
        "changes": list(CHANGES),
        "proposalsFiled": [t for _, t, _ in PROPOSALS],
        "checks": CHECKS,
    }
    data.setdefault("entries", []).insert(0, entry)
    if write_guarded(root, rel, dump_json(data)) == "written":
        commit_paths(root, [rel],
                     f"Self-improve: changelog {entry['date']} — "
                     f"{entry['result']}", no_commit)
        note(f"  changelog entry prepended: {entry['result']} "
             f"({len(CHANGES)} change(s))")
    else:
        note("  changelog write aborted by guard")
    return


# ---------------------------------------------------------------- f. proposals
def step_proposals(root, no_commit):
    note("== f. PROPOSALS ==")
    if not PROPOSALS:
        note("  no proposals this pass")
        return
    rel = "improvement-proposals.md"
    path = os.path.join(root, rel)
    existing = ""
    if os.path.exists(path):
        with open(path, encoding="utf-8") as f:
            existing = f.read()
    fresh = []
    for key, title, body in PROPOSALS:
        if key == "numbers:true-ups":
            # dedupe on the STABLE content: the YouTube RSS window
            # lines are volatile (a 503 at probe time drops them), so
            # they are stripped from both sides before comparing —
            # otherwise the section would re-file every time YouTube
            # rate-limits a probe.
            def fingerprint(body):
                return "\n".join(
                    ln for ln in body.splitlines()
                    if "YouTube RSS window" not in ln and ln.strip())
            sections = existing.split("## NUMBER TRUE-UPS")
            if len(sections) > 1:
                last = sections[-1]
                # drop the remainder of the section's title line
                # (" — printed counts vs wired sources") — it is not
                # part of the recorded body
                last = last.split("\n", 1)[1] if "\n" in last else ""
                # cut at the next section header — "\n## " only, so
                # the "### filed" stamp line is not mistaken for one
                last = last.split("\n## ", 1)[0]
                last_body = fingerprint("\n".join(
                    ln for ln in last.splitlines()
                    if not ln.startswith("### ")))
                if last_body == fingerprint(body):
                    note(f"  proposal unchanged, not re-filed: {title}")
                    continue
            fresh.append((key, title, body))
        elif key in existing:
            note(f"  proposal already on file, not duplicated: {title}")
        else:
            fresh.append((key, title, body))
    if not fresh:
        note("  nothing new to file")
        return
    if not existing:
        existing = ("# IMPROVEMENT PROPOSALS — for crew review\n\n"
                    "Written by scripts/self-improve.py. These are "
                    "PROPOSALS, NOT ACTIONS: the self-improvement pass "
                    "never applies copy, layout, new-page or hard-coded "
                    "number changes itself. A human (or the crew's "
                    "agent, on Torrion's word) reviews and lands them. "
                    "Entries are never deleted.\n")
    stamp = today()
    block = ""
    for key, title, body in fresh:
        block += (f"\n## {title}\n### filed {stamp} by self-improve "
                  f"<!-- key:{key} -->\n\n{body}\n")
    if write_guarded(root, rel, existing + block) == "written":
        commit_paths(root, [rel],
                     f"Self-improve: file {len(fresh)} crew proposal(s)",
                     no_commit)
        note(f"  filed {len(fresh)} proposal(s)")
    else:
        note("  proposals write aborted by guard")
    return


# ---------------------------------------------------------------------- main
def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    no_commit = "--no-commit" in sys.argv
    mirror_out = None
    if "--mirror-out" in sys.argv:
        mirror_out = sys.argv[sys.argv.index("--mirror-out") + 1]
    root = (os.path.abspath(args[0]) if args else os.path.dirname(
        os.path.dirname(os.path.abspath(__file__))))
    if not os.path.isdir(root):
        print(f"ERROR: site root not found: {root}")
        return 1
    note(f"SELF-IMPROVE PASS — root: {root} — {today()}")
    step_antenna(root, no_commit)
    step_dead_cards(root, no_commit)
    step_numbers(root)
    step_housekeeping(root, no_commit, mirror_out)
    step_changelog(root, no_commit)
    step_proposals(root, no_commit)
    note(f"PASS COMPLETE — {len(CHANGES)} change(s), "
         f"{len(PROPOSALS)} proposal item(s) considered")
    for c in CHANGES:
        note(f"  changed: {c}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

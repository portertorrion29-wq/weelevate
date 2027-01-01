#!/usr/bin/env python3
"""build-mirror-package.py — build the LOW SQUAD mirror package.

Rebuilds the trimmed mirror package from the current site build with
the Dec 23, 2026 mirror wiring re-applied (the wiring that makes a
mirror follow the house instead of freezing at its bake):

  1. Start from the PREVIOUS package (it carries the hand-verified
     wiring); overlay the current build tree — never --delete, files
     over 24 MiB are skipped and logged (host upload limits).
  2. Gate reads go HOME: relative fetches of live.html in gate code
     (spotlight poll, auto-update gateUrl, live-banner STATE_PAGE,
     live-feed gateUrl, alerts fetch) are rewritten to the absolute
     main-domain URL (the main site serves CORS *, verified Dec 23).
  3. Baked gates in index.html + live.html are neutralized to
     confirmed:false / embedUrl:"" — a mirror never prints LIVE from
     a stale bake; its pollers flip it within ~60s of load.
  4. Twitch parent fix: index.html gets the verified
     window.__lsFixParent helper (extracted from the previous
     package) and its two gate-application calls are wrapped with it,
     so a Twitch embed names the mirror's own hostname as parent.
  5. live.html gets the MIRROR LIVE POLLER block transplanted from
     the previous package when absent.
  6. self-update.js data URLs are absolutized to the main domain, so
     a mirror's freshness chips read the house's live data files
     instead of the mirror's frozen copies.
  7. Stage intro videos are repointed to the main domain (they play
     from home; the package stays small).
  8. Last-good rule: for the wiring files (embed pages, portal,
     auto-update.js, live-feed.html), if the overlaid build version
     LOST the lsFixParent wiring the previous package had, the
     previous package's version is kept and the decision is logged.
  9. PACKAGE-README.md records counts, size, skips, every transform
     result, and the approved face poster hash — a state is only
     printed for a mirror after its own public check, never assumed.

Usage:
    python3 scripts/build-mirror-package.py [build-dir] [prev-package] [out-dir]
Defaults: ~/workspace/home-base-build,
~/workspace/expansion-mirrors/lowsquad-trimmed,
~/workspace/expansion-mirrors/lowsquad-trimmed-next.
Stdlib only. No credentials.
"""
import hashlib
import os
import re
import shutil
import sys

HOME = os.path.expanduser("~")
MAIN = "https://www.low-squad-website.com"
MAX_BYTES = 24 * 1024 * 1024
SKIP_DIRS = {".git", "scripts"}
SKIP_SUFFIXES = (".proposed",)
# The Dec 23 trim carries NO media files at all (0 mp4/mp3 in the
# verified package): on a mirror, media plays from the main domain or
# the platforms — that is what keeps the package at ~78 MB.
SKIP_EXTS = {".mp4", ".mp3", ".webm", ".mov", ".wav", ".m4a", ".ogg"}

log = []


def note(msg):
    log.append(msg)
    print(msg)


def read(path):
    with open(path, encoding="utf-8", errors="replace") as f:
        return f.read()


def write(path, text):
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)


def overlay(build, prev, out):
    if os.path.exists(out):
        shutil.rmtree(out)
    shutil.copytree(prev, out)
    note(f"base: previous package copied ({sum(len(f) for _, _, f in os.walk(out))} files)")
    skipped_big, copied = [], 0
    for dirpath, dirnames, filenames in os.walk(build):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        for name in filenames:
            if name.endswith(SKIP_SUFFIXES):
                continue
            if os.path.splitext(name)[1].lower() in SKIP_EXTS:
                continue
            src = os.path.join(dirpath, name)
            rel = os.path.relpath(src, build)
            if os.path.getsize(src) > MAX_BYTES:
                skipped_big.append(rel)
                continue
            dst = os.path.join(out, rel)
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            if not os.path.exists(dst) or os.path.getsize(dst) != os.path.getsize(src):
                shutil.copy2(src, dst)
                copied += 1
    note(f"overlay: {copied} files copied from current build; "
         f"{len(skipped_big)} skipped over 24 MiB: {skipped_big[:8]}")


def sub_file(path, pattern, repl, label, count=0):
    if not os.path.exists(path):
        note(f"  ! {label}: file missing")
        return False
    text = read(path)
    new, n = re.subn(pattern, repl, text, count=count)
    if n:
        write(path, new)
        note(f"  ✓ {label} ({n} replacement{'s' if n != 1 else ''})")
        return True
    note(f"  · {label}: pattern not present (already wired or changed)")
    return False


def transforms(out, prev):
    note("transforms:")
    # 2. gate reads go home (all html/js in the package)
    gate_patterns = [
        (r"fetch\('live\.html\?", f"fetch('{MAIN}/live.html?"),
        (r'fetch\("live\.html\?', f'fetch("{MAIN}/live.html?'),
        (r"gateUrl:\s*'live\.html'", f"gateUrl: '{MAIN}/live.html'"),
        (r'gateUrl:\s*"\./live\.html"', f'gateUrl: "{MAIN}/live.html"'),
        (r"var STATE_PAGE = 'live\.html';", f"var STATE_PAGE = '{MAIN}/live.html';"),
    ]
    changed_files = 0
    for dirpath, _dirs, filenames in os.walk(out):
        for name in filenames:
            if not name.endswith((".html", ".js")):
                continue
            p = os.path.join(dirpath, name)
            text = read(p)
            new = text
            for pat, repl in gate_patterns:
                new = re.sub(pat, repl, new)
            if new != text:
                write(p, new)
                changed_files += 1
    note(f"  ✓ gate reads absolutized in {changed_files} file(s)")

    # 3. baked gates neutralized
    for name in ("index.html", "live.html"):
        sub_file(os.path.join(out, name),
                 r'LOW_SQUAD_LIVE = \{ confirmed: true, embedUrl: "[^"]*" \}',
                 'LOW_SQUAD_LIVE = { confirmed: false, embedUrl: "" }',
                 f"{name} baked gate neutralized")

    # 4. Twitch parent fix on index.html
    idx = os.path.join(out, "index.html")
    text = read(idx)
    if "lsFixParent" not in text:
        prev_idx = read(os.path.join(prev, "index.html"))
        m = re.search(r"<script>window\.__lsFixParent=.*?</script>", prev_idx)
        if m:
            helper = m.group(0)
            text = text.replace(
                "applyGate(LOW_SQUAD_LIVE.confirmed, LOW_SQUAD_LIVE.embedUrl, null);",
                "applyGate(LOW_SQUAD_LIVE.confirmed, window.__lsFixParent(LOW_SQUAD_LIVE.embedUrl), null);")
            text = text.replace(
                "applyGate(m[1] === 'true', m[2], platform);",
                "applyGate(m[1] === 'true', window.__lsFixParent(m[2]), platform);")
            text = text.replace("</body>", helper + "</body>", 1)
            write(idx, text)
            note("  ✓ index.html __lsFixParent helper + call wraps transplanted")
        else:
            note("  ! index.html: helper not found in previous package — NOT applied")
    else:
        note("  · index.html: lsFixParent already present")

    # 5. live.html mirror poller transplant
    live = os.path.join(out, "live.html")
    text = read(live)
    if "MIRROR LIVE POLLER" not in text:
        prev_live = read(os.path.join(prev, "live.html"))
        m = re.search(r"<script>\s*/\* MIRROR LIVE POLLER.*?</script>",
                      prev_live, re.S)
        if m:
            text = text.replace("</body>", m.group(0) + "\n</body>", 1)
            write(live, text)
            note("  ✓ live.html MIRROR LIVE POLLER transplanted")
        else:
            note("  ! live.html: poller block not found in previous package")
    else:
        note("  · live.html: mirror poller already present")

    # 6. self-update.js data URLs absolutized (mirror copy only)
    su = os.path.join(out, "self-update.js")
    if os.path.exists(su):
        sub_file(su, r"url: '([a-z0-9.\-]+\.(?:json|html))'",
                 lambda m: f"url: '{MAIN}/{m.group(1)}'",
                 "self-update.js data URLs absolutized")

    # 7. stage intro videos repointed home
    n_intro = 0
    for dirpath, _dirs, filenames in os.walk(out):
        for name in filenames:
            if name.endswith(".html"):
                p = os.path.join(dirpath, name)
                t = read(p)
                t2 = t.replace('src="assets-intro-cards/',
                               f'src="{MAIN}/assets-intro-cards/')
                if t2 != t:
                    write(p, t2)
                    n_intro += 1
    note(f"  ✓ intro video srcs repointed in {n_intro} file(s)")

    # 8. last-good rule for wiring files
    for name in ("embed-live.html", "feed-embed.html", "live-embed.html",
                 "portal.html", "auto-update.js", "live-feed.html"):
        p = os.path.join(out, name)
        pp = os.path.join(prev, name)
        if os.path.exists(p) and os.path.exists(pp):
            if "lsFixParent" not in read(p) and "lsFixParent" in read(pp):
                shutil.copy2(pp, p)
                note(f"  ✓ {name}: build version lost lsFixParent — "
                     "previous package version kept (last-good)")


def main():
    build = sys.argv[1] if len(sys.argv) > 1 else f"{HOME}/workspace/home-base-build"
    prev = sys.argv[2] if len(sys.argv) > 2 else f"{HOME}/workspace/expansion-mirrors/lowsquad-trimmed"
    out = sys.argv[3] if len(sys.argv) > 3 else f"{HOME}/workspace/expansion-mirrors/lowsquad-trimmed-next"
    overlay(build, prev, out)
    transforms(out, prev)

    total, size = 0, 0
    for dirpath, _dirs, filenames in os.walk(out):
        for name in filenames:
            total += 1
            size += os.path.getsize(os.path.join(dirpath, name))
    poster = os.path.join(out, "assets", "ceo-face-poster-v2.jpg")
    ph = ""
    if os.path.exists(poster):
        ph = hashlib.sha256(open(poster, "rb").read()).hexdigest()
    note(f"package: {total} files, {size/1e6:.1f} MB; poster-v2 sha256 {ph[:16]}…")
    readme = ["# MIRROR PACKAGE — built by scripts/build-mirror-package.py",
              "", f"Files: {total} · Size: {size/1e6:.1f} MB",
              f"Approved face poster (ceo-face-poster-v2.jpg) sha256: {ph}",
              "", "## Build log", ""] + [f"- {l}" for l in log] + [
              "", "A mirror's state is only ever printed after its own",
              "public check — this package being built proves nothing",
              "about any mirror's live state on its own."]
    write(os.path.join(out, "PACKAGE-README.md"), "\n".join(readme) + "\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())

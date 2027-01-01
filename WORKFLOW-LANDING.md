# WORKFLOW LANDING — the one remaining setup step for repo-CI self-updating

*Dec 26, 2026. Everything below was verified from this VM.*

## The blocker, exactly
GitHub requires the **`workflow` scope** to create or update files under
`.github/workflows/`. Both write routes on this VM lack it:

- the server **git credential** — a workflow-file push was rejected on
  Dec 23, 2026;
- the **gh CLI token** (account `portertorrion29-wq`, scopes
  `gist, read:org, repo` — no `workflow`) — on Dec 26, 2026 an
  `gh api` PUT creating `.github/workflows/update-house-data.yml`
  returned **404**, while GET reads of the same folder succeed. That
  404 is GitHub's refusal for a workflow write without the scope.

So the four workflow files are finished, tested-by-hand (the
generator scripts they call were run for real on Dec 26 — see
SELF-UPDATE-INVENTORY.md), and staged in this folder as
`*.yml.proposed`. They land through **one** of these routes:

## Route A — GitHub web UI (2 minutes per file, signed-in session)
For each of `update-house-data.yml.proposed`,
`update-feed-data.yml.proposed`, `update-podcast-feeds.yml.proposed`,
`self-improve.yml.proposed`:

1. Open the repo: github.com/portertorrion29-wq/low-squad-website
2. **Add file → Create new file**
3. Name it exactly: `.github/workflows/<name>.yml`
   (e.g. `.github/workflows/update-feed-data.yml`)
4. Paste the full contents of the matching `.proposed` file.
5. **Commit changes** (direct to `main`).
6. Open the **Actions** tab → the new workflow → **Run workflow** once
   to prove the cycle, then let the schedule carry it.

## Route B — refresh the gh token with the workflow scope
On any machine: `gh auth refresh -h github.com -s workflow` and
complete the browser sign-in as `portertorrion29-wq`. After that, the
files can be pushed normally (`git push` of `.github/workflows/*`, or
`gh api` PUT) from that machine. On this VM the same command works
once the sign-in is completed in a browser.

## What each workflow moves when it lands
| Workflow | Legs moved to repo/host-scheduled |
|---|---|
| update-house-data.yml | search-index.json regeneration (find.html stays current) |
| update-feed-data.yml | feed-data.json auto section (legs 1, 2, 10) — curated entries untouched |
| update-podcast-feeds.yml | podcast.xml + lowsquad-channel-feed.json (legs 12, 13) — manifest-driven adds only |
| self-improve.yml | the self-CHANGING pass (new leg 16): antenna re-pins, dead-card swaps, number true-up proposals, housekeeping (search index + sitemap lastmod), changelog.json — each improvement its own bot commit |

Until a workflow lands, its leg stays agent-dependent in the
inventory — the class changes only after a real agent-free cycle is
observed (a bot commit on the data file with no agent run before it).

## Cost check (free tier)
The repo is **private** (verified Dec 26 via `gh api`: `"private":
true`; unauthenticated web fetch returns 404). GitHub Free private
repos include 2,000 Actions minutes/month. Measured/estimated use:
update-feed.yml ≈ 2 min × 24/day ≈ 1,440 min/mo at hourly cadence —
that is the existing job's real appetite and the number to watch. The
feed-data job is therefore set to every 2 hours (≈ 1 min × 12/day ≈
360 min/mo) and the podcast job is push-triggered + daily (≈ 50
min/mo): combined ≈ 1,850 min/mo, inside the allotment with a small
margin. The self-improve job is daily at ≈ 4 min/run (large-repo
checkout with full history + ~90 public probes) ≈ 120 min/mo, which
brings the combined set to ≈ 1,970 min/mo — inside 2,000, but the
margin is now ≈ 30 min, i.e. effectively none. Two honest flags:
(1) the 1,850 figure does not separately price update-house-data —
at GitHub's 1-minute billing floor its hourly cadence could add
≈ 720 min/mo on its own, which would put the full set over the
allotment; watch the first month's Actions usage page. (2) First
levers if minutes bite, in order: drop update-feed.yml to every
2 hours (frees ≈ 720 min/mo), drop self-improve's search-index step
(update-house-data already regenerates it hourly), or make the repo
public (unlimited standard-runner minutes) — Torrion's call. If
minutes ever run out anyway, the jobs pause until the cycle resets
and the site keeps serving last-good data (the engine labels it
STALE, never LIVE).

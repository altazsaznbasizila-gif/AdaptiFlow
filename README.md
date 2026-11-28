# AdaptiFlow — v0.2.0 (backend overhaul)

## What changed from the MVP, and why

The MVP had a content script running inside every page, directly
manipulating the DOM. This version removes that entirely. Since all
3 current modules are pure CSS, `background.js` now applies styles
from the outside using `chrome.scripting.insertCSS()` — which fixes
several reliability problems at once:

- The page's own JavaScript can no longer see or strip our styling
  (a `<style>` tag in the DOM could be found and removed; an
  `insertCSS` call cannot)
- Styling survives single-page-app re-renders automatically, since
  it's a live stylesheet, not a one-time DOM edit
- One place (`background.js`) now owns all enforcement, instead of
  logic being split between a content script and the popup

Folder changes:
- `content/` is gone (`content.js`, `modules.js`, `base.css`)
- `styles/modules.js` replaces it — same idea as the old `modules.js`,
  but each module now returns a CSS **string** instead of directly
  manipulating the DOM (it has to: this file runs inside the
  background service worker, which has no `document`/`window` at all)
- `lib/log.js` is new — a one-line-per-call shared logger
- `lib/storage.js` now stores everything in `chrome.storage.local`
  (not `sync`), and tracks a `schemaVersion` + a `disabledSites` list

## New: per-site kill switch

Below the profile buttons in the popup there's now a checkbox:
**"Disable on [current site]"**. This exists because any tool that
rewrites arbitrary CSS on arbitrary sites WILL eventually collide with
something — a slider that needs its transition to actually function,
a canvas app that breaks under forced contrast. For a tool meant for
disabled users specifically, an unreachable escape hatch would be a
real problem, not just an annoyance — so this is one click, always
visible, no digging through settings.

## How to test the reliability fixes specifically

1. **Icon fonts**: turn on "Dyslexia" on a site that uses icon fonts
   (most sites with a hamburger menu or social icons — e.g. many news
   sites). Icons should mostly stay intact instead of turning into
   random letters/boxes. Not perfect on every site, but much better
   than before.
2. **SPA navigation**: turn on "High Contrast", then navigate around a
   single-page app (Twitter/X, YouTube, Gmail) without a full page
   reload. Styling should persist on newly-loaded content without you
   doing anything.
3. **Page can't remove it**: open DevTools Elements panel while a
   profile is active — you won't find an AdaptiFlow `<style>` tag in
   the DOM anymore, because the CSS isn't a DOM node at all.
4. **Kill switch**: turn on any profile, then check "Disable on this
   site". That site should revert to normal immediately, while other
   open tabs keep the profile applied.
5. **Error isolation**: temporarily break one module on purpose (e.g.
   add `undefinedVariable` inside `dyslexiaFont.getCss` in
   `styles/modules.js`), reload the extension, pick a profile that
   uses it. Check the service worker console (see below) — you should
   see an error logged for that one module, while any other active
   module in the same profile still applies normally.

## How to see background.js's console output

Content script `console.log`s show up in a page's own DevTools, but
`background.js` is a service worker — its logs live elsewhere:

1. Go to `chrome://extensions`
2. Find AdaptiFlow, click **"service worker"** (a blue link on the card)
3. This opens a dedicated DevTools window for `background.js` — all
   `AdaptiFlowLog` output appears here

## Loading it

Same as before:
1. `chrome://extensions` -> enable Developer mode -> "Load unpacked"
2. Select this folder (the one with `manifest.json` in it)
3. Reload any tabs you want to test on

## Merging this into your existing git repo

Since this restructures the project (removes `content/`, adds
`styles/` and `lib/log.js`), copy these files over your existing
project folder, **delete the old `content/` folder** if it's still
there, then:

```bash
git add -A
git commit -m "Backend overhaul: background-driven styling, kill switch, error isolation"
git push
```

`git add -A` (not just `git add .`) matters here specifically because
it also stages the *deletion* of `content/` — plain `git add .` won't
notice files that were removed from the working directory.

## What's still a known limitation (deliberately out of scope here)

- **Shadow DOM**: `insertCSS` can't reach inside shadow roots (used by
  YouTube, GitHub, and others for parts of their UI). This needs a
  content script that specifically walks shadow roots — a bigger
  change, planned alongside future "behavior" modules like a reading
  ruler or focus mode, which need live DOM access anyway.
- **Hostname matching is exact**: `www.example.com` and `example.com`
  are treated as different sites for the kill switch. Fine for now,
  worth revisiting once this gets real-world use.
- **No custom profiles or options page yet** — out of scope for this
  pass on purpose; this was a backend-only reliability pass.

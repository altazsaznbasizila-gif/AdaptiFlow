# AdaptiFlow — MVP

## What's in this MVP (on purpose, nothing more)

- 3 modules: dyslexia font, high contrast, reduce motion
- 4 profiles: Off, Dyslexia, High Contrast, Reduce Motion
- A popup with one button per profile
- No background.js, no options page, no custom fonts, no SVG filters yet

This is the smallest version that proves the full loop works:
popup writes storage -> content script reacts -> page visibly changes.
Everything else from the bigger architecture plan gets added on top of
this once it's confirmed working.

## How to load it in Chrome / Edge

1. Open `chrome://extensions`
2. Turn on "Developer mode" (top right toggle)
3. Click "Load unpacked"
4. Select the `adaptiflow` folder (the one with `manifest.json` in it)
5. Pin the extension icon to your toolbar if you want quick access

## How to test it

1. Open any normal website in a new tab (e.g. a news site or Wikipedia)
2. Click the AdaptiFlow icon in the toolbar
3. Click "Dyslexia" — the open tab's font/spacing should change almost
   instantly
4. Click "High Contrast" — colors should flip to black-on-white
5. Click "Off" — the page should go back to normal

If nothing happens on click:
- Make sure you reloaded the tab AFTER loading the extension (the content
  script only injects on page load, so tabs opened before you loaded the
  extension won't have it yet)
- Open DevTools (F12) -> Console on that tab, check for red errors
- Check `chrome://extensions` for a red "Errors" button on the extension card

## When you change code

Every time you edit a file:
1. Go to `chrome://extensions`
2. Click the refresh icon on the AdaptiFlow card
3. Refresh any open tab you're testing on (content scripts don't
   auto-reinject into already-open tabs)

Popup/options files don't need step 1-2 as strictly, since they're
reloaded fresh every time you open the popup — but refreshing the
extension after editing is a safe habit regardless.

## Known limitations (by design, for now)

- Picking a profile applies it to EVERY open tab's page content globally
  (via storage), but only tabs that are open/reloaded AFTER the change
  will show it — there's no "re-inject into all open tabs instantly" yet
  (that needs `scripting` permission + a background script, planned next)
- No per-site overrides yet
- No keyboard shortcuts yet
- No real dyslexia-friendly font file bundled yet — using Verdana as a
  reasonable fallback for now

## Suggested next steps, in order

1. Confirm this MVP works end-to-end as described above
2. Add `background.js` + `scripting` permission so changing a profile
   applies instantly to all open tabs, not just future page loads
3. Add `options/` page for creating custom profiles
4. Bundle OpenDyslexic/Lexend fonts properly (`web_accessible_resources`)
5. Add the colorblind SVG filter module
6. Add keyboard shortcuts (`commands` in manifest)
# AdaptiFlow

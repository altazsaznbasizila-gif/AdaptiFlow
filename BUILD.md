# Building lib/theme-engine.js

lib/theme-engine.js is a placeholder. It's built locally from the
"darkreader" npm package (MIT License) rather than downloaded or typed in.

## Steps

npm init -y
npm install darkreader
npm install --save-dev esbuild

Create src/theme-engine-entry.js:

import * as DarkReader from "darkreader";
window.AFThemeEngine = DarkReader;

Build it:

npx esbuild src/theme-engine-entry.js --bundle --format=iife --outfile=lib/theme-engine.js

Re-run whenever the darkreader package is updated. See NOTICE.md for the
license obligation that comes with it.

## Known rough edges

- Cross-origin stylesheets: the library normally proxies cross-origin CSS
  fetches through its own background script to get around CORS. Here it runs
  directly in the page, so some sites with heavy cross-origin styling may be
  only partially themed. background.js already holds the <all_urls> host
  permission if you need to proxy those fetches through it instead.
- Bundle size: a few hundred KB, injected into every http(s) page.
- Already-open tabs: background.js injects the content script into tabs that
  were open before install/update, so a page refresh shouldn't be necessary —
  worth confirming on a couple of tabs regardless.

## Test checklist

1. Build lib/theme-engine.js as above.
2. Load the extension unpacked.
3. Switch to Light Sensitivity (Photophobia) in the popup — the page should
   darken, with no placeholder warning in the console.
4. Toggle "Disable on this site" and confirm it reverts just that tab.
5. Switch profile or to Off and confirm it reverts.

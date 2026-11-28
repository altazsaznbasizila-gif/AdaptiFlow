# Building lib/theme-engine.js

lib/theme-engine.js is a placeholder. It's built locally from the
"darkreader" npm package (MIT License) rather than downloaded or typed in.

## Steps

npm init -y
npm install darkreader
npm install --save-dev esbuild

Create src/theme-engine-entry.js:

import * as DarkReader from "darkreader";
window.AdaptiFlowThemeEngine = DarkReader;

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
- Bundle size: a few hundred KB. It is injected only into tabs where the
  "Тъмна тема" option is on (background.js loads it on request).
- After rebuilding, check that the last line of lib/theme-engine.js assigns
  window.AdaptiFlowThemeEngine, because content/light-sensitivity.js uses that name.
- Shortcut: npm run build:theme-engine

## Test checklist

1. Build lib/theme-engine.js as above.
2. Load the extension unpacked.
3. In the popup turn on "Фотофобия и мигрена" and tick "Тъмна тема за ярките сайтове".
   The page should turn dark.
4. Tick "Изключи на ..." and confirm only that site reverts.
5. Press "Изключи всичко" and confirm everything reverts.

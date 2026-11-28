importScripts("lib/log.js", "lib/storage.js", "profiles.js", "styles/modules.js");

function af_buildCssForProfile(profileId) {
  const profile = AdaptiFlowProfiles[profileId];
  if (!profile) return "";

  let combinedCss = "";

  for (const moduleId in profile.modules) {
    const module = AdaptiFlowModules[moduleId];
    if (!module) {
      AdaptiFlowLog.warn(`Profile "${profileId}" references unknown module "${moduleId}"`);
      continue;
    }
    if (module.dynamic) continue;
    try {
      combinedCss += module.getCss(profile.modules[moduleId]) + "\n";
    } catch (err) {
      AdaptiFlowLog.error(`Module "${moduleId}" failed to build CSS:`, err);
    }
  }

  return combinedCss;
}

async function af_getLastCssForTab(tabId) {
  const key = `tabCss:${tabId}`;
  const data = await chrome.storage.session.get(key);
  return data[key] || "";
}

async function af_setLastCssForTab(tabId, css) {
  await chrome.storage.session.set({ [`tabCss:${tabId}`]: css });
}

async function af_clearLastCssForTab(tabId) {
  await chrome.storage.session.remove(`tabCss:${tabId}`);
}

function af_isHttpUrl(url) {
  return typeof url === "string" && (url.startsWith("http://") || url.startsWith("https://"));
}

function af_hostnameFromUrl(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

async function af_applyToTab(tabId, url) {
  if (!af_isHttpUrl(url)) return;

  const hostname = af_hostnameFromUrl(url);
  const [activeProfileId, disabledSites] = await Promise.all([
    AdaptiFlowStorage.getActiveProfileId(),
    AdaptiFlowStorage.getDisabledSites()
  ]);

  const isDisabledHere = hostname && disabledSites.includes(hostname);
  const targetCss = isDisabledHere ? "" : af_buildCssForProfile(activeProfileId);
  const previousCss = await af_getLastCssForTab(tabId);

  if (previousCss === targetCss) return;

  try {
    if (previousCss) {
      await chrome.scripting.removeCSS({ target: { tabId }, css: previousCss });
    }
    if (targetCss) {
      await chrome.scripting.insertCSS({ target: { tabId }, css: targetCss });
    }
    await af_setLastCssForTab(tabId, targetCss);
  } catch (err) {
    AdaptiFlowLog.warn(`Could not apply styles to tab ${tabId}:`, err.message);
  }
}

async function af_applyToAllOpenTabs() {
  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) {
    if (tab.id !== undefined) {
      af_applyToTab(tab.id, tab.url);
    }
  }
}

const AF_THEME_ENGINE_FILES = [
  "lib/log.js",
  "profiles.js",
  "lib/theme-engine.js",
  "content/photosensitivity.js"
];

async function af_injectThemeEngineScript(tabId) {
  try {
    await chrome.scripting.executeScript({ target: { tabId }, files: AF_THEME_ENGINE_FILES });
  } catch (err) {
  }
}

async function af_injectIntoAllOpenTabs() {
  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) {
    if (tab.id !== undefined && af_isHttpUrl(tab.url)) {
      af_injectThemeEngineScript(tab.id);
    }
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  await AdaptiFlowStorage.ensureInitialized();
  af_applyToAllOpenTabs();
  af_injectIntoAllOpenTabs();
});

chrome.runtime.onStartup.addListener(async () => {
  await AdaptiFlowStorage.ensureInitialized();
  af_applyToAllOpenTabs();
  af_injectIntoAllOpenTabs();
});

AdaptiFlowStorage.onChange((changes) => {
  if (changes.activeProfileId || changes.disabledSites) {
    af_applyToAllOpenTabs();
  }
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status === "complete") {
    await af_clearLastCssForTab(tabId);
    af_applyToTab(tabId, tab.url);
  }
});

chrome.tabs.onRemoved.addListener((tabId) => {
  af_clearLastCssForTab(tabId);
});

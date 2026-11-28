importScripts("shared/log.js", "shared/settings.js", "background/stylesheet-builder.js");

const contentScriptGroups = chrome.runtime.getManifest().content_scripts;
const tabTaskQueues = new Map();

function queueForTab(tabIdentifier, task) {
  const previousTask = tabTaskQueues.get(tabIdentifier) ?? Promise.resolve();
  const nextTask = previousTask.then(task, task);
  tabTaskQueues.set(tabIdentifier, nextTask.catch(() => {}));
  return nextTask;
}

function appliedStylesheetKey(tabIdentifier) {
  return `appliedStylesheet:${tabIdentifier}`;
}

async function readAppliedStylesheet(tabIdentifier) {
  const key = appliedStylesheetKey(tabIdentifier);
  const stored = await chrome.storage.session.get(key);
  return stored[key] ?? "";
}

async function saveAppliedStylesheet(tabIdentifier, stylesheet) {
  await chrome.storage.session.set({ [appliedStylesheetKey(tabIdentifier)]: stylesheet });
}

async function forgetAppliedStylesheet(tabIdentifier) {
  await chrome.storage.session.remove(appliedStylesheetKey(tabIdentifier));
}

async function buildStylesheetForUrl(url) {
  const { features, disabledSites } = await AdaptiFlowSettings.readState();
  const hostname = AdaptiFlowSettings.hostnameFromUrl(url);
  if (AdaptiFlowSettings.isSiteDisabled(disabledSites, hostname)) {
    return "";
  }
  return AdaptiFlowStylesheetBuilder.build(features);
}

function applyStylesheetToTab(tabIdentifier, url) {
  if (!AdaptiFlowSettings.isWebUrl(url)) {
    return Promise.resolve();
  }
  return queueForTab(tabIdentifier, async () => {
    const targetStylesheet = await buildStylesheetForUrl(url);
    const appliedStylesheet = await readAppliedStylesheet(tabIdentifier);
    if (appliedStylesheet === targetStylesheet) {
      return;
    }
    const target = { tabId: tabIdentifier };
    try {
      if (appliedStylesheet) {
        await chrome.scripting.removeCSS({ target, css: appliedStylesheet, origin: "USER" });
      }
      if (targetStylesheet) {
        await chrome.scripting.removeCSS({ target, css: targetStylesheet, origin: "USER" });
        await chrome.scripting.insertCSS({ target, css: targetStylesheet, origin: "USER" });
      }
      await saveAppliedStylesheet(tabIdentifier, targetStylesheet);
    } catch (error) {
      AdaptiFlowLog.warning(`Could not apply styles to tab ${tabIdentifier}:`, error.message);
    }
  });
}

async function applyStylesheetToAllTabs() {
  const tabs = await chrome.tabs.query({});
  await Promise.all(tabs.filter((tab) => tab.id !== undefined).map((tab) => applyStylesheetToTab(tab.id, tab.url)));
}

async function injectContentScriptsIntoOpenTabs() {
  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) {
    if (tab.id === undefined || !AdaptiFlowSettings.isWebUrl(tab.url)) {
      continue;
    }
    for (const group of contentScriptGroups) {
      chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: group.js,
        world: group.world ?? "ISOLATED"
      }).catch(() => {});
    }
  }
}

const voiceActiveKey = "voiceActive";
const voiceStartPageUrl = "https://www.google.com/";

async function isVoiceActive() {
  const stored = await chrome.storage.session.get(voiceActiveKey);
  return Boolean(stored[voiceActiveKey]);
}

async function setVoiceActive(isActive) {
  await chrome.storage.session.set({ [voiceActiveKey]: Boolean(isActive) });
}

async function voiceCommandsAllowed() {
  const { features } = await AdaptiFlowSettings.readState();
  return features.motorAssist.enabled && features.motorAssist.voiceCommands;
}

async function startVoiceOnStartPage(tabIdentifier) {
  if (!(await voiceCommandsAllowed())) {
    return false;
  }
  await setVoiceActive(true);
  await chrome.tabs.update(tabIdentifier, { url: voiceStartPageUrl });
  return true;
}

async function openVoiceTab(besideTab) {
  await setVoiceActive(true);
  await chrome.tabs.create({ url: voiceStartPageUrl, index: besideTab ? besideTab.index + 1 : undefined });
}

function speakForTab(tabIdentifier, message, useLanguage = true) {
  chrome.tts.speak(message.text, {
    lang: useLanguage ? message.language : undefined,
    rate: message.rate,
    enqueue: false,
    onEvent: (event) => {
      if (event.type === "error" && useLanguage && message.language) {
        speakForTab(tabIdentifier, message, false);
        return;
      }
      if (["end", "interrupted", "cancelled", "error"].includes(event.type)) {
        chrome.tabs.sendMessage(tabIdentifier, {
          type: "speechEvent",
          requestIdentifier: message.requestIdentifier,
          eventType: event.type
        }).catch(() => {});
      }
    }
  });
}

function controlSpeech(action) {
  if (action === "pause") {
    chrome.tts.pause();
  } else if (action === "resume") {
    chrome.tts.resume();
  } else if (action === "stop") {
    chrome.tts.stop();
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  await AdaptiFlowSettings.ensureInitialized();
  await applyStylesheetToAllTabs();
  await injectContentScriptsIntoOpenTabs();
});

chrome.runtime.onStartup.addListener(async () => {
  await AdaptiFlowSettings.ensureInitialized();
  await applyStylesheetToAllTabs();
});

AdaptiFlowSettings.onChange(() => {
  applyStylesheetToAllTabs();
});

chrome.tabs.onUpdated.addListener(async (tabIdentifier, changeInformation, tab) => {
  if (changeInformation.status === "loading" && changeInformation.url) {
    await forgetAppliedStylesheet(tabIdentifier);
  }
  if (changeInformation.status === "complete") {
    applyStylesheetToTab(tabIdentifier, tab.url);
  }
});

chrome.tabs.onRemoved.addListener((tabIdentifier) => {
  tabTaskQueues.delete(tabIdentifier);
  forgetAppliedStylesheet(tabIdentifier);
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const tabIdentifier = sender.tab?.id;
  if (message?.type === "loadThemeEngine" && tabIdentifier !== undefined) {
    chrome.scripting.executeScript({
      target: { tabId: tabIdentifier, frameIds: [sender.frameId ?? 0] },
      files: ["lib/theme-engine.js"]
    }).then(
      () => sendResponse({ loaded: true }),
      (error) => sendResponse({ loaded: false, reason: error.message })
    );
    return true;
  }
  if (message?.type === "speak" && tabIdentifier !== undefined) {
    speakForTab(tabIdentifier, message);
    return false;
  }
  if (message?.type === "voiceListeningChanged") {
    setVoiceActive(message.listening);
    return false;
  }
  if (message?.type === "voiceShouldListen") {
    isVoiceActive().then((active) => sendResponse({ listening: active }));
    return true;
  }
  if (message?.type === "openVoiceTab") {
    openVoiceTab(sender.tab).then(() => sendResponse({ opened: true }));
    return true;
  }
  if (message?.type === "startVoiceOnStartPage" && Number.isInteger(message.tabIdentifier)) {
    startVoiceOnStartPage(message.tabIdentifier).then((started) => sendResponse({ started }));
    return true;
  }
  if (message?.type === "speechControl") {
    controlSpeech(message.action);
    return false;
  }
  return false;
});

chrome.commands.onCommand.addListener(async (command) => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) {
    return;
  }
  const messages = {
    "toggle-read-aloud": { type: "readAloud", action: "toggle" },
    "show-summary": { type: "showSummary" },
    "toggle-number-hints": { type: "toggleNumberHints" },
    "toggle-voice-commands": { type: "toggleVoiceCommands" }
  };
  if (command === "toggle-voice-commands" && !AdaptiFlowSettings.isWebUrl(tab.url)) {
    await startVoiceOnStartPage(tab.id);
    return;
  }
  if (messages[command]) {
    chrome.tabs.sendMessage(tab.id, messages[command]).catch(() => {
      if (command === "toggle-voice-commands") {
        startVoiceOnStartPage(tab.id);
      }
    });
  }
});

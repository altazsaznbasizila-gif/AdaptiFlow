(() => {
  const schemaVersion = 2;

  const defaultFeatures = {
    colorVision: { enabled: false, type: "protanopia", strength: 100 },
    lightSensitivity: { enabled: false, tint: 20, brightness: 80, darkTheme: false },
    motionReduction: { enabled: false, pauseVideos: true, freezeAnimations: true, flashProtection: true, flashReaction: "smooth", flashStrength: 2 },
    dyslexia: { enabled: false, fontScale: 110, wordSpacing: 16, letterSpacing: 5, lineHeight: 18, readableFont: true, readingRuler: true },
    hemianopia: { enabled: false, seeingSide: "left", columnWidth: 60 },
    lowContrast: { enabled: false, targetRatio: 4.5 },
    diplopia: { enabled: false, lineMask: true },
    distractionFree: { enabled: false },
    readingHighlight: { enabled: false, unit: "sentence" },
    progressiveDisplay: { enabled: false, unit: "paragraph" },
    motorAssist: { enabled: false, largerTargets: true, targetSize: 44, keyboardHelp: true, controlPanel: true, voiceCommands: false, voiceLanguage: "bg" },
    readAloud: { rate: 100 }
  };

  function mergeWithDefaults(storedFeatures) {
    const merged = structuredClone(defaultFeatures);
    for (const featureName of Object.keys(merged)) {
      Object.assign(merged[featureName], storedFeatures?.[featureName] ?? {});
    }
    return merged;
  }

  async function ensureInitialized() {
    const stored = await chrome.storage.local.get(null);
    if (stored.schemaVersion === schemaVersion) {
      return;
    }
    const disabledSites = Array.isArray(stored.disabledSites) ? stored.disabledSites : [];
    await chrome.storage.local.clear();
    await chrome.storage.local.set({
      schemaVersion,
      features: mergeWithDefaults(stored.features),
      disabledSites
    });
  }

  async function readState() {
    const stored = await chrome.storage.local.get(["features", "disabledSites"]);
    return {
      features: mergeWithDefaults(stored.features),
      disabledSites: Array.isArray(stored.disabledSites) ? stored.disabledSites : []
    };
  }

  async function updateFeature(featureName, changes) {
    const { features } = await readState();
    Object.assign(features[featureName], changes);
    await chrome.storage.local.set({ features });
  }

  async function turnEverythingOff() {
    const { features } = await readState();
    for (const feature of Object.values(features)) {
      if ("enabled" in feature) {
        feature.enabled = false;
      }
    }
    await chrome.storage.local.set({ features });
  }

  function normalizeHostname(hostname) {
    return (hostname ?? "").toLowerCase().replace(/^www\./, "");
  }

  function hostnameFromUrl(url) {
    try {
      return new URL(url).hostname;
    } catch {
      return null;
    }
  }

  function isWebUrl(url) {
    return typeof url === "string" && (url.startsWith("http://") || url.startsWith("https://"));
  }

  function isSiteDisabled(disabledSites, hostname) {
    if (!hostname) {
      return false;
    }
    const normalized = normalizeHostname(hostname);
    return disabledSites.some((site) => normalizeHostname(site) === normalized);
  }

  async function setSiteDisabled(hostname, disabled) {
    const { disabledSites } = await readState();
    const normalized = normalizeHostname(hostname);
    const remaining = disabledSites.filter((site) => normalizeHostname(site) !== normalized);
    await chrome.storage.local.set({ disabledSites: disabled ? [...remaining, normalized] : remaining });
  }

  function onChange(callback) {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === "local" && (changes.features || changes.disabledSites)) {
        callback(changes);
      }
    });
  }

  globalThis.AdaptiFlowSettings = {
    schemaVersion,
    defaultFeatures,
    ensureInitialized,
    readState,
    updateFeature,
    turnEverythingOff,
    hostnameFromUrl,
    isWebUrl,
    isSiteDisabled,
    setSiteDisabled,
    onChange
  };
})();

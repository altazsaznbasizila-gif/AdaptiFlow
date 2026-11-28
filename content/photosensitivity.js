(function () {
  function af_currentHostname() {
    try {
      return new URL(location.href).hostname;
    } catch {
      return null;
    }
  }

  async function af_readProfileState() {
    const stored = await chrome.storage.local.get(["activeProfileId", "disabledSites"]);
    return {
      activeProfileId: stored.activeProfileId || "none",
      disabledSites: stored.disabledSites || []
    };
  }

  function af_lightSensitivitySettings(profileId) {
    const profiles = self.AdaptiFlowProfiles || {};
    const profile = profiles[profileId];
    return profile?.modules?.lightSensitivity || null;
  }

  async function af_syncThemeEngine() {
    if (!self.AFThemeEngine) return;

    const { activeProfileId, disabledSites } = await af_readProfileState();
    const hostname = af_currentHostname();
    const isDisabledHere = Boolean(hostname && disabledSites.includes(hostname));
    const settings = isDisabledHere ? null : af_lightSensitivitySettings(activeProfileId);

    try {
      if (settings) {
        self.AFThemeEngine.enable(settings);
      } else if (self.AFThemeEngine.isEnabled && self.AFThemeEngine.isEnabled()) {
        self.AFThemeEngine.disable();
      }
    } catch (err) {
      if (self.AdaptiFlowLog) {
        AdaptiFlowLog.warn("Theme engine sync failed:", err.message);
      }
    }
  }

  af_syncThemeEngine();

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && (changes.activeProfileId || changes.disabledSites)) {
      af_syncThemeEngine();
    }
  });
})();

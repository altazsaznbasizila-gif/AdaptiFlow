const AdaptiFlowStorage = {
  SCHEMA_VERSION: 1,
  DEFAULT_PROFILE_ID: "none",

  _defaults() {
    return {
      schemaVersion: this.SCHEMA_VERSION,
      activeProfileId: this.DEFAULT_PROFILE_ID,
      disabledSites: []
    };
  },

  async ensureInitialized() {
    const stored = await chrome.storage.local.get(null);

    if (stored.schemaVersion === this.SCHEMA_VERSION) {
      return;
    }

    const merged = { ...this._defaults(), ...stored, schemaVersion: this.SCHEMA_VERSION };
    await chrome.storage.local.set(merged);
  },

  async getActiveProfileId() {
    const data = await chrome.storage.local.get("activeProfileId");
    return data.activeProfileId || this.DEFAULT_PROFILE_ID;
  },

  async setActiveProfileId(profileId) {
    await chrome.storage.local.set({ activeProfileId: profileId });
  },

  async getDisabledSites() {
    const data = await chrome.storage.local.get("disabledSites");
    return data.disabledSites || [];
  },

  async isSiteDisabled(hostname) {
    const disabledSites = await this.getDisabledSites();
    return disabledSites.includes(hostname);
  },

  async setSiteDisabled(hostname, disabled) {
    const disabledSites = await this.getDisabledSites();
    const next = disabled
      ? Array.from(new Set([...disabledSites, hostname]))
      : disabledSites.filter((h) => h !== hostname);
    await chrome.storage.local.set({ disabledSites: next });
  },


  onChange(callback) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local") callback(changes);
    });
  }
};

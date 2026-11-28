// lib/storage.js
//
// Small wrapper around chrome.storage so popup.js and content.js
// read/write the active profile the exact same way, without each
// one re-typing the chrome.storage calls and risking a typo.
//
// Loaded directly (no import/export) so it works as a plain content
// script AND as a plain <script> tag in popup.html.

const AdaptiFlowStorage = {
  DEFAULT_PROFILE_ID: "none",

  // Reads which profile is currently active. Defaults to "none" the
  // very first time the extension runs, before the user picks anything.
  async getActiveProfileId() {
    const data = await chrome.storage.sync.get("activeProfileId");
    return data.activeProfileId || this.DEFAULT_PROFILE_ID;
  },

  // Writes the chosen profile. This is the ONLY thing popup.js does —
  // it never touches the page directly.
  async setActiveProfileId(profileId) {
    await chrome.storage.sync.set({ activeProfileId: profileId });
  },

  // content.js calls this once, on load, to react whenever the popup
  // (or anything else) changes the active profile.
  onActiveProfileChange(callback) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "sync" && changes.activeProfileId) {
        callback(changes.activeProfileId.newValue);
      }
    });
  }
};

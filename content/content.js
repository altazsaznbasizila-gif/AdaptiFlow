// content/content.js
//
// Runs inside every webpage. Reads which profile is active and calls
// the matching modules. This is the only file that touches the real
// page DOM — popup.js never does, it only writes to storage.

async function af_applyProfile(profileId) {
  const profile = AdaptiFlowProfiles[profileId];
  if (!profile) return;

  // Simple-but-reliable approach for the MVP: turn everything off first,
  // then turn on only what this profile wants. Avoids leftover styles
  // from a previously-active profile.
  for (const moduleId in AdaptiFlowModules) {
    AdaptiFlowModules[moduleId].disable();
  }

  for (const moduleId in profile.modules) {
    const module = AdaptiFlowModules[moduleId];
    if (!module) {
      console.warn(`AdaptiFlow: profile "${profileId}" references unknown module "${moduleId}"`);
      continue;
    }
    module.enable(profile.modules[moduleId]);
  }
}

// Run once when the page loads.
(async function af_init() {
  const activeId = await AdaptiFlowStorage.getActiveProfileId();
  af_applyProfile(activeId);
})();

// Re-run whenever the popup (or anything else) changes the active profile.
AdaptiFlowStorage.onActiveProfileChange((newProfileId) => {
  af_applyProfile(newProfileId);
});

function af_hostnameFromUrl(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

async function af_getCurrentTabHostname() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab ? af_hostnameFromUrl(tab.url) : null;
}

async function af_renderProfileList() {
  const container = document.getElementById("profile-list");
  container.innerHTML = "";

  const activeId = await AdaptiFlowStorage.getActiveProfileId();

  for (const profileId in AdaptiFlowProfiles) {
    const profile = AdaptiFlowProfiles[profileId];

    const button = document.createElement("button");
    button.textContent = profile.name;
    button.className = "profile-button";
    if (profileId === activeId) button.classList.add("active");

    button.addEventListener("click", async () => {
      await AdaptiFlowStorage.setActiveProfileId(profileId);
      af_renderProfileList();
    });

    container.appendChild(button);
  }
}

async function af_renderSiteToggle() {
  const checkbox = document.getElementById("site-disable-checkbox");
  const label = document.getElementById("site-disable-label");

  const hostname = await af_getCurrentTabHostname();

  if (!hostname) {
    // chrome:// pages, the extension's own popup, etc. — nothing to toggle
    checkbox.disabled = true;
    label.textContent = "Not available on this page";
    return;
  }

  label.textContent = `Disable on ${hostname}`;
  checkbox.checked = await AdaptiFlowStorage.isSiteDisabled(hostname);

  checkbox.addEventListener("change", async () => {
    await AdaptiFlowStorage.setSiteDisabled(hostname, checkbox.checked);
  });
}

af_renderProfileList();
af_renderSiteToggle();

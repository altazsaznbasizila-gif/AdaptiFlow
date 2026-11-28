// popup/popup.js
//
// This file's variables disappear the instant the popup closes — it has
// no memory between openings. So every time it opens, it re-reads storage
// from scratch to know what's currently active.

async function af_renderProfileList() {
  const container = document.getElementById("profile-list");
  container.innerHTML = "";

  const activeId = await AdaptiFlowStorage.getActiveProfileId();

  for (const profileId in AdaptiFlowProfiles) {
    const profile = AdaptiFlowProfiles[profileId];

    const button = document.createElement("button");
    button.textContent = profile.name;
    button.className = "profile-button";
    if (profileId === activeId) {
      button.classList.add("active");
    }

    button.addEventListener("click", async () => {
      await AdaptiFlowStorage.setActiveProfileId(profileId);
      af_renderProfileList(); // redraw so the "active" highlight updates
    });

    container.appendChild(button);
  }
}

af_renderProfileList();

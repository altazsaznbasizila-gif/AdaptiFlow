const settingInputs = [...document.querySelectorAll("[data-setting]")];
const siteCheckbox = document.getElementById("site-disabled");
const siteLabel = document.getElementById("site-disabled-label");
const readAloudToggle = document.getElementById("read-aloud-toggle");
const readAloudStop = document.getElementById("read-aloud-stop");
const summaryButton = document.getElementById("summary-show");
const pageMessage = document.getElementById("page-message");

const outputFormats = {
  percent: (value) => `${value}%`,
  hundredths: (value) => `${(value / 100).toFixed(2)} em`,
  tenths: (value) => (value / 10).toFixed(1),
  characters: (value) => `${value} знака`,
  rate: (value) => `${(value / 100).toFixed(1)}×`,
  strength: (value) => ({ 1: "лека", 2: "средна", 3: "силна" })[value] ?? String(value)
};

let activeTab = null;

const preferenceStyle = document.createElement("style");
document.head.append(preferenceStyle);

function popupPreferenceCss(features) {
  const rules = [AdaptiFlowInterfaceStyle.build(features, { zoomSelector: null })];
  const filters = [];
  if (features.colorVision.enabled && features.colorVision.type === "achromatopsia") {
    filters.push("grayscale(1) contrast(1.15)");
  } else if (features.colorVision.enabled) {
    const values = AdaptiFlowColorMatrices.valuesFor(features.colorVision.type, features.colorVision.strength);
    if (values) {
      AdaptiFlowColorMatrices.ensureFilterDefinition(document, "popup-color-correction", values, "data-popup-filter");
      filters.push("url(#popup-color-correction)");
    }
  }
  if (features.lightSensitivity.enabled) {
    if (features.lightSensitivity.brightness < 100) {
      filters.push(`brightness(${features.lightSensitivity.brightness / 100})`);
    }
    rules.push(`
html::after {
  content: "";
  position: fixed;
  inset: 0;
  z-index: 10;
  pointer-events: none;
  mix-blend-mode: multiply;
  background: rgba(255, 180, 100, ${features.lightSensitivity.tint / 100});
}`);
    if (features.lightSensitivity.darkTheme) {
      rules.push(`
:root {
  --color-background: #1e1d1a;
  --color-surface: #2d2a25;
  --color-text: #f1ebe0;
  --color-accent: #e07a45;
}`);
    }
  }
  if (filters.length > 0) {
    rules.push(`html { filter: ${filters.join(" ")}; }`);
  }
  if (features.dyslexia.enabled && features.dyslexia.fontScale !== 100) {
    const scale = features.dyslexia.fontScale / 100;
    rules.push(`body { zoom: ${scale}; width: calc(370px / ${scale}); }`);
  }
  return rules.join("\n");
}

function splitPath(path) {
  const [featureName, optionName] = path.split(".");
  return { featureName, optionName };
}

function readInputValue(input) {
  if (input.type === "checkbox") {
    return input.checked;
  }
  if (input.type === "range" || input.dataset.valueType === "number") {
    return Number(input.value);
  }
  return input.value;
}

function writeInputValue(input, value) {
  if (input.type === "checkbox") {
    input.checked = Boolean(value);
  } else {
    input.value = String(value);
  }
}

function updateOutput(path, value) {
  const output = document.querySelector(`[data-output-for="${path}"]`);
  if (output) {
    output.textContent = outputFormats[output.dataset.format]?.(value) ?? String(value);
  }
}

function updateConditionalOptions(features) {
  for (const option of document.querySelectorAll("[data-hidden-when]")) {
    const [path, expectedValue] = option.dataset.hiddenWhen.split("=");
    const { featureName, optionName } = splitPath(path);
    option.hidden = String(features[featureName][optionName]) === expectedValue;
  }
}

function renderFeatures(features) {
  for (const input of settingInputs) {
    const { featureName, optionName } = splitPath(input.dataset.setting);
    const value = features[featureName][optionName];
    writeInputValue(input, value);
    updateOutput(input.dataset.setting, value);
  }
  for (const feature of document.querySelectorAll("[data-feature]")) {
    feature.classList.toggle("is-enabled", Boolean(features[feature.dataset.feature]?.enabled));
  }
  updateConditionalOptions(features);
  preferenceStyle.textContent = popupPreferenceCss(features);
  if (!(features.colorVision.enabled && features.colorVision.type !== "achromatopsia")) {
    document.querySelector("svg[data-popup-filter]")?.remove();
  }
}

async function renderSiteSwitch(disabledSites) {
  const hostname = activeTab && AdaptiFlowSettings.isWebUrl(activeTab.url) ? AdaptiFlowSettings.hostnameFromUrl(activeTab.url) : null;
  if (!hostname) {
    siteCheckbox.disabled = true;
    siteLabel.textContent = "Тази страница не може да се променя";
    return;
  }
  siteCheckbox.disabled = false;
  siteCheckbox.checked = AdaptiFlowSettings.isSiteDisabled(disabledSites, hostname);
  siteLabel.textContent = `Изключи на ${hostname.replace(/^www\./, "")}`;
}

async function render() {
  const { features, disabledSites } = await AdaptiFlowSettings.readState();
  renderFeatures(features);
  renderSiteSwitch(disabledSites);
}

function showPageMessage(text) {
  pageMessage.textContent = text;
  pageMessage.hidden = !text;
}

async function sendToPage(message) {
  if (!activeTab?.id || !AdaptiFlowSettings.isWebUrl(activeTab.url)) {
    showPageMessage("Тази функция работи само на обикновени уеб страници.");
    return null;
  }
  try {
    const response = await chrome.tabs.sendMessage(activeTab.id, message);
    showPageMessage("");
    return response;
  } catch {
    showPageMessage("Презареди страницата и опитай отново.");
    return null;
  }
}

function renderReadAloudStatus(response) {
  const labels = { idle: "Започни", speaking: "Пауза", paused: "Продължи" };
  readAloudToggle.textContent = labels[response?.status ?? "idle"];
}

for (const input of settingInputs) {
  input.addEventListener("input", () => {
    updateOutput(input.dataset.setting, readInputValue(input));
  });
  input.addEventListener("change", async () => {
    const { featureName, optionName } = splitPath(input.dataset.setting);
    await AdaptiFlowSettings.updateFeature(featureName, { [optionName]: readInputValue(input) });
  });
}

siteCheckbox.addEventListener("change", async () => {
  const hostname = AdaptiFlowSettings.hostnameFromUrl(activeTab.url);
  await AdaptiFlowSettings.setSiteDisabled(hostname, siteCheckbox.checked);
});

document.getElementById("turn-everything-off").addEventListener("click", async () => {
  await AdaptiFlowSettings.turnEverythingOff();
  renderReadAloudStatus(await sendToPage({ type: "readAloud", action: "stop" }));
});

readAloudToggle.addEventListener("click", async () => {
  renderReadAloudStatus(await sendToPage({ type: "readAloud", action: "toggle" }));
});

readAloudStop.addEventListener("click", async () => {
  renderReadAloudStatus(await sendToPage({ type: "readAloud", action: "stop" }));
});

async function startVoiceOnStartPage() {
  const response = await chrome.runtime.sendMessage({ type: "startVoiceOnStartPage", tabIdentifier: activeTab.id });
  if (response?.started) {
    window.close();
  }
}

document.getElementById("voice-toggle").addEventListener("click", async () => {
  if (!activeTab?.id) {
    return;
  }
  if (!AdaptiFlowSettings.isWebUrl(activeTab.url)) {
    await startVoiceOnStartPage();
    return;
  }
  try {
    const response = await chrome.tabs.sendMessage(activeTab.id, { type: "toggleVoiceCommands" });
    document.getElementById("voice-toggle").textContent = response?.listening ? "Изключи микрофона" : "Включи микрофона";
  } catch {
    await startVoiceOnStartPage();
  }
});

summaryButton.addEventListener("click", async () => {
  const response = await sendToPage({ type: "showSummary" });
  if (response?.shown) {
    window.close();
  }
});

AdaptiFlowSettings.onChange(() => render());

async function initialize() {
  [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
  await render();
  if (activeTab?.id && AdaptiFlowSettings.isWebUrl(activeTab.url)) {
    try {
      renderReadAloudStatus(await chrome.tabs.sendMessage(activeTab.id, { type: "readAloudStatus" }));
    } catch {
      renderReadAloudStatus(null);
    }
  }
}

initialize();

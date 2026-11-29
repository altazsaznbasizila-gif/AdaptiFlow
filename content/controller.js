(() => {
  const AdaptiFlow = globalThis.AdaptiFlow;
  const runningModules = new Map();
  const pageDependentModules = new Set(["distractionFree", "progressiveDisplay", "readingTime"]);
  let synchronization = Promise.resolve();

  const baseCss = `
::highlight(adaptiflow-speaking) {
  background-color: rgba(120, 190, 255, 0.55);
}

[${AdaptiFlow.interfaceAttribute}="reading-time"],
[${AdaptiFlow.interfaceAttribute}="progressive-display"] {
  display: block !important;
}`;

  function planModules(features) {
    const plan = new Map();
    const colorVision = features.colorVision;
    const achromatopsia = colorVision.enabled && colorVision.type === "achromatopsia";

    if (achromatopsia) {
      plan.set("monochromeFilter", {});
      plan.set("contrastEnforcer", { mode: "monochrome" });
    } else if (colorVision.enabled) {
      plan.set("colorCorrection", { type: colorVision.type, strength: colorVision.strength });
    }
    if (!achromatopsia && features.lowContrast.enabled) {
      plan.set("contrastEnforcer", { mode: "minimum", targetRatio: features.lowContrast.targetRatio });
    }
    if (features.lightSensitivity.enabled) {
      plan.set("warmOverlay", { tint: features.lightSensitivity.tint, brightness: features.lightSensitivity.brightness });
      if (features.lightSensitivity.darkTheme) {
        plan.set("darkTheme", {});
      }
    }
    if (features.motionReduction.enabled) {
      plan.set("mediaGuard", {
        pauseVideos: features.motionReduction.pauseVideos,
        freezeAnimations: features.motionReduction.freezeAnimations
      });
      if (features.motionReduction.flashProtection) {
        plan.set("videoFlashGuard", { reaction: features.motionReduction.flashReaction, strength: features.motionReduction.flashStrength });
      }
    }
    const ruler = features.dyslexia.enabled && features.dyslexia.readingRuler;
    const mask = features.diplopia.enabled && features.diplopia.lineMask;
    if (ruler || mask) {
      plan.set("readingGuide", { ruler, mask });
    }
    if (features.readingHighlight.enabled) {
      plan.set("readingHighlight", { unit: features.readingHighlight.unit });
    }
    if (features.distractionFree.enabled) {
      plan.set("distractionFree", {});
    }
    if (features.progressiveDisplay.enabled) {
      plan.set("progressiveDisplay", { unit: features.progressiveDisplay.unit });
    }
    if (features.distractionFree.enabled || features.progressiveDisplay.enabled) {
      plan.set("readingTime", {});
    }
    const motorAssist = features.motorAssist;
    if (motorAssist.enabled && motorAssist.keyboardHelp) {
      plan.set("keyboardHelp", {});
    }
    if (motorAssist.enabled && motorAssist.controlPanel) {
      plan.set("motorPanel", { voice: motorAssist.voiceCommands, language: motorAssist.voiceLanguage, targetSize: motorAssist.largerTargets ? Math.max(motorAssist.targetSize, 48) : 48 });
    }
    return plan;
  }

  function stopModule(moduleName) {
    try {
      AdaptiFlow.modules[moduleName]?.stop();
    } catch (error) {
      AdaptiFlowLog.error(`Module "${moduleName}" failed to stop:`, error);
    }
    runningModules.delete(moduleName);
  }

  function applyModule(moduleName, options) {
    const module = AdaptiFlow.modules[moduleName];
    if (!module) {
      AdaptiFlowLog.warning(`Unknown module "${moduleName}"`);
      return;
    }
    const optionsKey = JSON.stringify(options);
    if (runningModules.get(moduleName) === optionsKey) {
      return;
    }
    runningModules.set(moduleName, optionsKey);
    try {
      const result = module.apply(options);
      if (result instanceof Promise) {
        result.catch((error) => AdaptiFlowLog.error(`Module "${moduleName}" failed:`, error));
      }
    } catch (error) {
      AdaptiFlowLog.error(`Module "${moduleName}" failed:`, error);
    }
  }

  async function synchronizeNow() {
    const { features, disabledSites } = await AdaptiFlowSettings.readState();
    AdaptiFlow.currentFeatures = features;
    AdaptiFlow.updateInterfacePreferences(features);
    const disabledHere = AdaptiFlowSettings.isSiteDisabled(disabledSites, location.hostname);
    const plan = disabledHere ? new Map() : planModules(features);
    AdaptiFlow.voiceAllowed = !disabledHere && features.motorAssist.enabled && features.motorAssist.voiceCommands;
    if (!AdaptiFlow.voiceAllowed && AdaptiFlow.voice.isListening()) {
      AdaptiFlow.voice.stopListening();
    }
    AdaptiFlow.voice.useLanguage(AdaptiFlow.motor.language());
    for (const moduleName of [...runningModules.keys()]) {
      if (!plan.has(moduleName)) {
        stopModule(moduleName);
      }
    }
    for (const [moduleName, options] of plan) {
      applyModule(moduleName, options);
    }
  }

  function synchronize() {
    synchronization = synchronization.then(synchronizeNow, synchronizeNow).catch((error) => {
      AdaptiFlowLog.error("Synchronization failed:", error);
    });
    return synchronization;
  }

  function refreshPageDependentModules() {
    for (const moduleName of pageDependentModules) {
      if (runningModules.has(moduleName)) {
        runningModules.set(moduleName, "");
      }
    }
    synchronize();
  }

  function handleMessage(message, sender, sendResponse) {
    if (message?.type === "readAloud") {
      AdaptiFlow.readAloud.handleAction(message.action);
      sendResponse(AdaptiFlow.readAloud.getStatus());
      return false;
    }
    if (message?.type === "readAloudStatus") {
      sendResponse(AdaptiFlow.readAloud.getStatus());
      return false;
    }
    if (message?.type === "showSummary") {
      AdaptiFlow.summary.show();
      sendResponse({ shown: true });
      return false;
    }
    if (message?.type === "toggleNumberHints") {
      AdaptiFlow.motor.toggleHints();
      sendResponse({ shown: true });
      return false;
    }
    if (message?.type === "toggleVoiceCommands") {
      AdaptiFlow.voice.toggleListening();
      sendResponse({ listening: AdaptiFlow.voice.isListening() });
      return false;
    }
    if (message?.type === "speechEvent") {
      AdaptiFlow.readAloud.handleSpeechEvent(message);
      return false;
    }
    return false;
  }

  function start() {
    AdaptiFlow.removeInterfaceElements();
    AdaptiFlow.setStyleSection("base", baseCss);
    chrome.runtime.onMessage.addListener(handleMessage);
    AdaptiFlowSettings.onChange(() => synchronize());
    if (window.navigation) {
      let lastUrl = location.href;
      window.navigation.addEventListener("navigatesuccess", () => {
        if (location.href !== lastUrl) {
          lastUrl = location.href;
          setTimeout(refreshPageDependentModules, 600);
        }
      });
    }
    synchronize().then(() => AdaptiFlow.voice.resumeIfNeeded());
  }

  start();
})();

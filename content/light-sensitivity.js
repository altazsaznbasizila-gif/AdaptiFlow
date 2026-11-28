(() => {
  const AdaptiFlow = globalThis.AdaptiFlow;
  let overlayLayer = null;

  AdaptiFlow.modules.warmOverlay = {
    apply(options) {
      if (!overlayLayer || !overlayLayer.host.isConnected) {
        overlayLayer = AdaptiFlow.createInterfaceLayer("warm-overlay", `
:host {
  position: fixed !important;
  inset: 0 !important;
  pointer-events: none !important;
  z-index: 2147483646 !important;
  mix-blend-mode: multiply !important;
}`);
      }
      overlayLayer.host.style.setProperty("background", `rgba(255, 180, 100, ${options.tint / 100})`, "important");
      AdaptiFlow.setFilterPart("brightness", options.brightness < 100 ? `brightness(${options.brightness / 100})` : null);
    },

    stop() {
      overlayLayer?.host.remove();
      overlayLayer = null;
      AdaptiFlow.setFilterPart("brightness", null);
    }
  };

  async function loadThemeEngine() {
    if (globalThis.AdaptiFlowThemeEngine) {
      return globalThis.AdaptiFlowThemeEngine;
    }
    const response = await chrome.runtime.sendMessage({ type: "loadThemeEngine" });
    if (!response?.loaded || !globalThis.AdaptiFlowThemeEngine) {
      throw new Error(`Theme engine did not load: ${response?.reason ?? "unknown reason"}`);
    }
    return globalThis.AdaptiFlowThemeEngine;
  }

  let darkThemeWanted = false;

  AdaptiFlow.modules.darkTheme = {
    async apply() {
      darkThemeWanted = true;
      const themeEngine = await loadThemeEngine();
      if (!darkThemeWanted) {
        return;
      }
      themeEngine.setFetchMethod(window.fetch.bind(window));
      themeEngine.enable({ brightness: 100, contrast: 95, sepia: 10 });
    },

    stop() {
      darkThemeWanted = false;
      const themeEngine = globalThis.AdaptiFlowThemeEngine;
      if (themeEngine?.isEnabled()) {
        themeEngine.disable();
      }
    }
  };
})();

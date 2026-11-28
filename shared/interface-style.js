(() => {
  const readableFontFamily = 'Verdana, Tahoma, "Segoe UI", Arial, sans-serif';

  function build(features, options = {}) {
    const zoomSelector = options.zoomSelector ?? "body";
    const rules = [];
    if (features.dyslexia.enabled) {
      const dyslexia = features.dyslexia;
      rules.push(`
* {
  letter-spacing: ${dyslexia.letterSpacing / 100}em !important;
  word-spacing: ${dyslexia.wordSpacing / 100}em !important;
  line-height: ${Math.max(dyslexia.lineHeight / 10, 1.3)} !important;
}`);
      if (dyslexia.readableFont) {
        rules.push(`
* {
  font-family: ${readableFontFamily} !important;
}`);
      }
      if (dyslexia.fontScale !== 100 && zoomSelector && options.applyZoom !== false) {
        rules.push(`
${zoomSelector} {
  zoom: ${dyslexia.fontScale / 100};
}`);
      }
    }
    if (features.diplopia.enabled) {
      rules.push(`
* {
  font-family: ${readableFontFamily} !important;
  letter-spacing: 0.04em !important;
}

p, span, label, output, li, a {
  font-weight: 600 !important;
}`);
    }
    if (features.lowContrast.enabled) {
      rules.push(`
p, span, label, output, li {
  font-weight: 600 !important;
}`);
    }
    if (features.motionReduction.enabled) {
      rules.push(`
*, *::before, *::after {
  transition: none !important;
  animation: none !important;
  scroll-behavior: auto !important;
}`);
    }
    if (features.motorAssist?.enabled && features.motorAssist.largerTargets) {
      const size = features.motorAssist.targetSize;
      rules.push(`
button, select, input[type="range"] {
  min-height: ${size}px !important;
}

button {
  min-width: ${size}px !important;
}

input[type="checkbox"] {
  min-width: 24px !important;
  min-height: 24px !important;
}`);
    }
    return rules.join("\n");
  }

  globalThis.AdaptiFlowInterfaceStyle = { build };
})();

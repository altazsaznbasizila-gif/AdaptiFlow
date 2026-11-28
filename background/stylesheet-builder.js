(() => {
  const iconExclusion = ':not(:where([class*="ico" i], [class*="fa-"], [class~="fa"], [class*="material-symbols"], [class*="material-icons"], [class*="glyph" i], [aria-hidden="true"], i, svg, svg *, code, pre, kbd, samp))';
  const readableTextSelector = `:where(body, p, li, dd, dt, td, th, blockquote, figcaption, caption, label, summary, h1, h2, h3, h4, h5, h6, a, button, input, textarea, select, span, div, article, section, main)${iconExclusion}`;
  const bodyTextList = "p, li, dd, dt, td, th, blockquote, figcaption, label";
  const textBlockList = "p, li, dd, dt, blockquote, figcaption, td, th, h1, h2, h3, h4, h5, h6, label";
  const outermostTextBlockSelector = `:where(${textBlockList}):not(:where(${textBlockList}) *)`;
  const readableFontFamily = 'Verdana, Tahoma, "Segoe UI", Arial, sans-serif';

  function buildMotionReductionCss() {
    return `
*, *::before, *::after {
  animation-duration: 0.001ms !important;
  animation-iteration-count: 1 !important;
  animation-delay: 0s !important;
  transition-duration: 0.001ms !important;
  transition-delay: 0s !important;
  scroll-behavior: auto !important;
  background-attachment: scroll !important;
}`;
  }

  function buildDyslexiaCss(options) {
    const rules = [`
${readableTextSelector} {
  letter-spacing: ${options.letterSpacing / 100}em !important;
  word-spacing: ${options.wordSpacing / 100}em !important;
  line-height: ${options.lineHeight / 10} !important;
}`];
    if (options.readableFont) {
      rules.push(`
${readableTextSelector} {
  font-family: ${readableFontFamily} !important;
}`);
    }
    if (options.fontScale !== 100) {
      rules.push(`
${outermostTextBlockSelector} {
  zoom: ${options.fontScale / 100} !important;
}`);
    }
    return rules.join("\n");
  }

  function buildDiplopiaCss() {
    return `
${readableTextSelector} {
  font-family: ${readableFontFamily} !important;
  letter-spacing: 0.06em !important;
  word-spacing: 0.2em !important;
  line-height: 2 !important;
}

:where(${bodyTextList}) {
  font-weight: 600 !important;
}`;
  }

  function buildHemianopiaCss(options) {
    const textOnLeft = options.seeingSide === "left";
    const blockSelector = ":where(p, blockquote, dd, figcaption, :where(article, main, [role=\"main\"]) li):not(:where(p, blockquote, dd, figcaption, li) *)";
    return `
${blockSelector} {
  max-width: ${options.columnWidth}ch !important;
  margin-left: ${textOnLeft ? "0" : "auto"} !important;
  margin-right: ${textOnLeft ? "auto" : "0"} !important;
  padding-left: 0.7em !important;
  padding-right: 0.7em !important;
  border-left: 5px solid #d9480f !important;
  border-right: 5px solid #d9480f !important;
  box-sizing: content-box !important;
  text-align: left !important;
}`;
  }

  function buildControlOutlineCss() {
    return `
input:not([type="hidden"]), textarea, select, button, [role="button"], [contenteditable="true"] {
  border: 2px solid currentColor !important;
}

a:not(:where([class*="ico" i], [class*="logo" i])) {
  text-decoration: underline !important;
  text-underline-offset: 0.15em !important;
}

:focus-visible {
  outline: 3px solid currentColor !important;
  outline-offset: 2px !important;
}`;
  }

  function buildLowContrastTextCss() {
    return `
:where(${bodyTextList}) {
  font-weight: 500 !important;
}

::placeholder {
  opacity: 1 !important;
}`;
  }

  function buildDistractionFreeCss() {
    return `
html[data-adaptiflow-quiet] body *:not([data-adaptiflow-main], [data-adaptiflow-main] *, :has([data-adaptiflow-main])) {
  display: none !important;
}

html[data-adaptiflow-quiet] [data-adaptiflow-main] :where(aside, iframe, ins, [class*="advert" i], [id*="advert" i], [class*="sponsor" i], [class*="newsletter" i], [class*="share" i], [class*="social" i], [class*="popup" i], [class*="modal" i]) {
  display: none !important;
}

html[data-adaptiflow-quiet] [data-adaptiflow-main] {
  max-width: 75ch !important;
  margin-left: auto !important;
  margin-right: auto !important;
  float: none !important;
}

html[data-adaptiflow-quiet], html[data-adaptiflow-quiet] body {
  overflow: auto !important;
}`;
  }

  const stylesheetParts = [
    {
      name: "motionReduction",
      isActive: (features) => features.motionReduction.enabled,
      build: () => buildMotionReductionCss()
    },
    {
      name: "dyslexia",
      isActive: (features) => features.dyslexia.enabled,
      build: (features) => buildDyslexiaCss(features.dyslexia)
    },
    {
      name: "diplopia",
      isActive: (features) => features.diplopia.enabled,
      build: () => buildDiplopiaCss()
    },
    {
      name: "hemianopia",
      isActive: (features) => features.hemianopia.enabled,
      build: (features) => buildHemianopiaCss(features.hemianopia)
    },
    {
      name: "controlOutlines",
      isActive: (features) => features.lowContrast.enabled || (features.colorVision.enabled && features.colorVision.type === "achromatopsia"),
      build: () => buildControlOutlineCss()
    },
    {
      name: "lowContrast",
      isActive: (features) => features.lowContrast.enabled,
      build: () => buildLowContrastTextCss()
    },
    {
      name: "distractionFree",
      isActive: (features) => features.distractionFree.enabled,
      build: () => buildDistractionFreeCss()
    }
  ];

  function build(features) {
    const stylesheets = [];
    for (const part of stylesheetParts) {
      try {
        if (part.isActive(features)) {
          stylesheets.push(part.build(features));
        }
      } catch (error) {
        AdaptiFlowLog.error(`Stylesheet part "${part.name}" failed:`, error);
      }
    }
    return stylesheets.join("\n").trim();
  }

  globalThis.AdaptiFlowStylesheetBuilder = { build };
})();

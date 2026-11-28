(() => {
  const AdaptiFlow = globalThis.AdaptiFlow;
  const mainAttribute = "data-adaptiflow-main";
  const quietAttribute = "data-adaptiflow-quiet";
  const hiddenAttribute = "data-adaptiflow-progressive-hidden";
  const wordsPerMinute = 200;

  function markMainContent() {
    const mainContent = AdaptiFlow.findMainContent();
    for (const element of document.querySelectorAll(`[${mainAttribute}]`)) {
      if (element !== mainContent) {
        element.removeAttribute(mainAttribute);
      }
    }
    mainContent?.setAttribute(mainAttribute, "");
    return mainContent;
  }

  AdaptiFlow.modules.distractionFree = {
    apply() {
      const mainContent = markMainContent();
      if (!mainContent) {
        document.documentElement.removeAttribute(quietAttribute);
        return;
      }
      document.documentElement.setAttribute(quietAttribute, "");
      for (const media of document.querySelectorAll("video, audio")) {
        if (!mainContent.contains(media) && !media.paused) {
          media.pause();
        }
      }
    },

    stop() {
      document.documentElement.removeAttribute(quietAttribute);
      for (const element of document.querySelectorAll(`[${mainAttribute}]`)) {
        element.removeAttribute(mainAttribute);
      }
    }
  };

  const readingTimeCss = `
.reading-time {
  display: inline-block;
  margin: 0 0 16px;
  padding: 6px 12px;
  font-family: "Segoe UI", system-ui, Roboto, Arial, sans-serif;
  font-size: 15px;
  font-weight: 700;
  color: #1b1a17;
  background: #e7decf;
  border-left: 4px solid #a8380b;
}`;

  let readingTimeElement = null;

  AdaptiFlow.modules.readingTime = {
    apply() {
      const mainContent = AdaptiFlow.findMainContent();
      readingTimeElement?.host.remove();
      readingTimeElement = null;
      if (!mainContent) {
        return;
      }
      const text = AdaptiFlow.getTextBlocks(mainContent).map((block) => block.textContent).join(" ");
      const words = AdaptiFlow.countWords(text);
      if (words < 60) {
        return;
      }
      const minutes = Math.max(1, Math.round(words / wordsPerMinute));
      readingTimeElement = AdaptiFlow.createInterfaceElement("reading-time", readingTimeCss);
      const label = document.createElement("p");
      label.className = "reading-time";
      label.textContent = `Около ${minutes} мин. четене · ${words.toLocaleString("bg-BG")} думи`;
      readingTimeElement.shadowRoot.append(label);
      readingTimeElement.host.style.setProperty("display", "block", "important");
      mainContent.prepend(readingTimeElement.host);
    },

    stop() {
      readingTimeElement?.host.remove();
      readingTimeElement = null;
    }
  };

  const progressCss = `
.progress {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin: 18px 0;
  padding: 12px 14px;
}

.progress-label {
  flex-basis: 100%;
  margin: 0;
  font-weight: 700;
}`;

  let steps = [];
  let visibleStepCount = 1;
  let progressElement = null;
  let progressUnit = null;
  let progressRoot = null;

  function hideEverythingAfter(lastVisibleElement) {
    let current = lastVisibleElement;
    while (current && current !== progressRoot && current !== document.body) {
      let sibling = current.nextElementSibling;
      while (sibling) {
        if (!AdaptiFlow.isInsideInterface(sibling)) {
          sibling.setAttribute(hiddenAttribute, "");
        }
        sibling = sibling.nextElementSibling;
      }
      current = current.parentElement;
    }
  }

  function isHeading(block) {
    return /^h[1-6]$/.test(block.localName);
  }

  function buildSteps(blocks, unit) {
    const grouped = [];
    if (unit === "paragraph") {
      let waitingHeadings = [];
      for (const block of blocks) {
        if (isHeading(block)) {
          waitingHeadings.push(block);
        } else {
          grouped.push([...waitingHeadings, block]);
          waitingHeadings = [];
        }
      }
      if (waitingHeadings.length > 0) {
        grouped.push(waitingHeadings);
      }
      return grouped;
    }
    for (const block of blocks) {
      if (isHeading(block) || grouped.length === 0) {
        grouped.push([block]);
      } else {
        grouped.at(-1).push(block);
      }
    }
    return grouped;
  }

  function renderProgress() {
    progressElement?.host.remove();
    progressElement = null;
    for (const element of document.querySelectorAll(`[${hiddenAttribute}]`)) {
      element.removeAttribute(hiddenAttribute);
    }
    if (visibleStepCount >= steps.length) {
      return;
    }
    const lastVisibleBlock = steps[visibleStepCount - 1].at(-1);
    hideEverythingAfter(lastVisibleBlock);
    progressElement = AdaptiFlow.createInterfaceElement("progressive-display", progressCss);
    progressElement.host.style.setProperty("display", "block", "important");
    const panel = document.createElement("div");
    panel.className = "panel progress";
    const label = document.createElement("p");
    label.className = "progress-label";
    const unitWord = progressUnit === "paragraph" ? "Абзац" : "Част";
    label.textContent = `${unitWord} ${visibleStepCount} от ${steps.length}`;
    const nextButton = document.createElement("button");
    nextButton.type = "button";
    nextButton.textContent = progressUnit === "paragraph" ? "Покажи следващия абзац" : "Покажи следващата част";
    nextButton.addEventListener("click", () => {
      visibleStepCount += 1;
      renderProgress();
      progressElement?.shadowRoot.querySelector("button")?.focus();
    });
    const allButton = document.createElement("button");
    allButton.type = "button";
    allButton.className = "secondary";
    allButton.textContent = "Покажи всичко";
    allButton.addEventListener("click", () => {
      visibleStepCount = steps.length;
      renderProgress();
    });
    panel.append(label, nextButton, allButton);
    progressElement.shadowRoot.append(panel);
    lastVisibleBlock.after(progressElement.host);
  }

  function revealAll() {
    for (const element of document.querySelectorAll(`[${hiddenAttribute}]`)) {
      element.removeAttribute(hiddenAttribute);
    }
    progressElement?.host.remove();
    progressElement = null;
  }

  AdaptiFlow.modules.progressiveDisplay = {
    apply(options) {
      revealAll();
      AdaptiFlow.setStyleSection("progressiveDisplay", `[${hiddenAttribute}] { display: none !important; }`);
      const mainContent = AdaptiFlow.findMainContent();
      const blocks = AdaptiFlow.getTextBlocks(mainContent);
      progressRoot = mainContent;
      progressUnit = options.unit;
      steps = buildSteps(blocks, options.unit);
      visibleStepCount = 1;
      if (steps.length > 1) {
        renderProgress();
      }
    },

    stop() {
      revealAll();
      steps = [];
      AdaptiFlow.setStyleSection("progressiveDisplay", null);
    }
  };
})();

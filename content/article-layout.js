(() => {
  const AdaptiFlow = globalThis.AdaptiFlow;
  const mainAttribute = "data-adaptiflow-main";
  const articleAttribute = "data-adaptiflow-article";
  const quietAttribute = "data-adaptiflow-quiet";
  const hiddenAttribute = "data-adaptiflow-progressive-hidden";
  const wordsPerMinute = 200;
  const minimumMainWords = 40;
  const headingPattern = /^h[1-6]$/;
  const nonContentElements = new Set(["script", "style", "link", "meta", "noscript", "template", "br", "hr"]);
  const attachmentElements = new Set(["table", "figure", "img", "picture", "video", "audio", "iframe", "svg", "canvas", "aside", "form"]);
  const paragraphElements = new Set(["p", "ul", "ol", "dl", "blockquote", "pre"]);
  const minimumParagraphWords = 12;

  function markMainContent() {
    const mainContent = AdaptiFlow.findMainContent();
    for (const element of document.querySelectorAll(`[${mainAttribute}]`)) {
      if (element !== mainContent) {
        element.removeAttribute(mainAttribute);
      }
    }
    if (!mainContent || AdaptiFlow.countWords(mainContent.innerText) < minimumMainWords) {
      mainContent?.removeAttribute(mainAttribute);
      return null;
    }
    mainContent.setAttribute(mainAttribute, "");
    mainContent.toggleAttribute(articleAttribute, AdaptiFlow.isArticleLike(mainContent));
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
        element.removeAttribute(articleAttribute);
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
      readingTimeElement?.host.remove();
      readingTimeElement = null;
      const mainContent = AdaptiFlow.findMainContent();
      if (!mainContent) {
        return;
      }
      const text = AdaptiFlow.getTextBlocks(mainContent, { forReading: true }).map((block) => block.textContent).join(" ");
      const words = AdaptiFlow.countWords(text);
      if (words < 60) {
        return;
      }
      const minutes = Math.max(1, Math.round(words / wordsPerMinute));
      readingTimeElement = AdaptiFlow.createInterfaceElement("reading-time", readingTimeCss);
      const label = document.createElement("p");
      label.className = "reading-time";
      label.textContent = `Около ${minutes} мин. четене · ${words.toLocaleString("bg-BG")} думи`;
      readingTimeElement.root.append(label);
      readingTimeElement.host.style.setProperty("display", "block", "important");
      const firstHeading = [...mainContent.querySelectorAll("h1")].find((heading) => AdaptiFlow.isRendered(heading));
      if (firstHeading) {
        firstHeading.after(readingTimeElement.host);
      } else {
        AdaptiFlow.findFlowRoot(mainContent).prepend(readingTimeElement.host);
      }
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

  const atomicSelector = ".infobox, .navbox, .wikitable, .reflist, .references, nav, aside, figure, [role='navigation']";
  const blockSelector = "p, ul, ol, dl, blockquote, pre, h1, h2, h3, h4, h5, h6, table";
  const tableInsertionDisplays = /^(table$|table-row|table-header|table-footer|table-column|inline|contents)/;

  let steps = [];
  let containers = [];
  let visibleStepCount = 1;
  let progressElement = null;
  let progressUnit = null;
  let progressRoot = null;

  function isHeadingElement(element) {
    if (headingPattern.test(element.localName)) {
      return true;
    }
    const firstChild = element.firstElementChild;
    return Boolean(firstChild) &&
      headingPattern.test(firstChild.localName) &&
      !element.querySelector("p") &&
      element.textContent.trim().length <= firstChild.textContent.trim().length + 60;
  }

  function isLayoutTable(element) {
    return element.localName === "table" && !element.matches(atomicSelector) && Boolean(element.querySelector("p, h2, h3, h4, div > ul"));
  }

  function shouldExpand(element) {
    if (element.matches(atomicSelector) || paragraphElements.has(element.localName) || isHeadingElement(element)) {
      return false;
    }
    if (element.localName === "table") {
      return isLayoutTable(element);
    }
    if (attachmentElements.has(element.localName)) {
      return false;
    }
    return element.querySelectorAll(blockSelector).length >= 2;
  }

  function classifyLeaf(element) {
    if (isHeadingElement(element)) {
      return "heading";
    }
    if (attachmentElements.has(element.localName) || element.matches(atomicSelector) || getComputedStyle(element).float !== "none") {
      return "attachment";
    }
    const words = AdaptiFlow.countWords(element.innerText ?? element.textContent);
    if (words >= minimumParagraphWords || (paragraphElements.has(element.localName) && words >= 3)) {
      return "text";
    }
    return words > 0 ? "note" : "attachment";
  }

  function collectLeaves(element, leaves, expanded, depth) {
    for (const child of element.children) {
      if (nonContentElements.has(child.localName) || AdaptiFlow.isInsideInterface(child) || !AdaptiFlow.isRendered(child)) {
        continue;
      }
      if (depth < 10 && shouldExpand(child)) {
        expanded.push(child);
        collectLeaves(child, leaves, expanded, depth + 1);
      } else {
        leaves.push({ element: child, kind: classifyLeaf(child) });
      }
    }
  }

  function lowestCommonAncestor(first, second) {
    let ancestor = first;
    while (ancestor && !ancestor.contains(second)) {
      ancestor = ancestor.parentElement;
    }
    return ancestor;
  }

  function closerText(element, previousText, nextText) {
    if (!previousText) {
      return nextText;
    }
    if (!nextText) {
      return previousText;
    }
    const withPrevious = lowestCommonAncestor(element, previousText);
    const withNext = lowestCommonAncestor(element, nextText);
    if (withPrevious !== withNext && withNext.contains(withPrevious)) {
      return previousText;
    }
    return nextText;
  }

  function buildParagraphSteps(children) {
    const texts = children.filter((child) => child.kind === "text").map((child) => child.element);
    if (texts.length === 0) {
      return [children.map((child) => child.element)];
    }
    const owners = new Map(texts.map((text) => [text, []]));
    let previousText = null;
    children.forEach((child, index) => {
      if (child.kind === "text") {
        previousText = child.element;
        owners.get(child.element).push(child.element);
        return;
      }
      const nextText = children.slice(index + 1).find((candidate) => candidate.kind === "text")?.element ?? null;
      const owner = child.kind === "heading" ? (nextText ?? previousText) : closerText(child.element, previousText, nextText);
      owners.get(owner).push(child.element);
    });
    return texts.map((text) => owners.get(text));
  }

  function buildSectionSteps(children) {
    const grouped = [];
    for (const { element, kind } of children) {
      if (kind === "heading" || grouped.length === 0) {
        grouped.push([element]);
      } else {
        grouped.at(-1).push(element);
      }
    }
    return grouped;
  }

  function countTextSteps(stepList, children) {
    const textElements = new Set(children.filter((child) => child.kind === "text").map((child) => child.element));
    return stepList.filter((step) => step.some((element) => textElements.has(element))).length;
  }

  function insertionPointAfter(element) {
    let target = element;
    const link = target.closest("a");
    if (link && progressRoot.contains(link)) {
      target = link;
    }
    while (target.parentElement && target !== progressRoot && tableInsertionDisplays.test(getComputedStyle(target.parentElement).display)) {
      target = target.parentElement;
    }
    return target;
  }

  function lastVisibleElement() {
    const step = steps[visibleStepCount - 1];
    for (let index = step.length - 1; index >= 0; index -= 1) {
      if (getComputedStyle(step[index]).float === "none") {
        return step[index];
      }
    }
    return step.at(-1);
  }

  function hideEmptyContainers() {
    const visibleLeaves = steps.slice(0, visibleStepCount).flat();
    for (const container of containers) {
      const hasVisibleLeaf = visibleLeaves.some((element) => container.contains(element));
      container.toggleAttribute(hiddenAttribute, !hasVisibleLeaf);
    }
  }

  function renderProgress() {
    progressElement?.host.remove();
    progressElement = null;
    steps.forEach((step, stepIndex) => {
      for (const element of step) {
        element.toggleAttribute(hiddenAttribute, stepIndex >= visibleStepCount);
      }
    });
    hideEmptyContainers();
    if (visibleStepCount >= steps.length) {
      return;
    }
    progressElement = AdaptiFlow.createInterfaceElement("progressive-display", progressCss);
    progressElement.host.style.setProperty("display", "block", "important");
    progressElement.host.style.setProperty("clear", "both", "important");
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
      progressElement?.root.querySelector("button")?.focus();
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
    progressElement.root.append(panel);
    insertionPointAfter(lastVisibleElement()).after(progressElement.host);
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
      steps = [];
      AdaptiFlow.setStyleSection("progressiveDisplay", `[${hiddenAttribute}] { display: none !important; }`);
      const mainContent = AdaptiFlow.findMainContent();
      if (!mainContent) {
        return;
      }
      progressRoot = AdaptiFlow.findFlowRoot(mainContent);
      const children = [];
      containers = [];
      collectLeaves(progressRoot, children, containers, 0);
      containers.reverse();
      progressUnit = options.unit;
      const stepList = options.unit === "paragraph" ? buildParagraphSteps(children) : buildSectionSteps(children);
      if (countTextSteps(stepList, children) < 2) {
        return;
      }
      steps = stepList;
      visibleStepCount = 1;
      renderProgress();
    },

    stop() {
      revealAll();
      steps = [];
      containers = [];
      AdaptiFlow.setStyleSection("progressiveDisplay", null);
    }
  };
})();

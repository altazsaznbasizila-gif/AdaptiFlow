(() => {
  const AdaptiFlow = (globalThis.AdaptiFlow ??= {});
  AdaptiFlow.modules ??= {};

  const interfaceAttribute = "data-adaptiflow-interface";
  const interfaceSelector = `[${interfaceAttribute}]`;
  const textBlockSelector = "p, li, h1, h2, h3, h4, h5, h6, blockquote, dd, dt, figcaption, td, th, pre";
  const blockDisplays = new Set(["block", "list-item", "table-cell", "flex", "grid", "flow-root"]);

  const interfaceBaseCss = `
:host {
  all: initial;
}

.panel {
  font-family: "Segoe UI", system-ui, Roboto, Arial, sans-serif;
  font-size: 15px;
  line-height: 1.5;
  color: #1b1a17;
  background: #f4efe6;
  border: 2px solid #1b1a17;
  box-shadow: 0 8px 24px rgba(27, 26, 23, 0.25);
}

button {
  font: inherit;
  font-weight: 700;
  min-height: 36px;
  padding: 6px 14px;
  border: 2px solid #1b1a17;
  background: #1b1a17;
  color: #f4efe6;
  cursor: pointer;
}

button.secondary {
  background: transparent;
  color: #1b1a17;
}

button:hover {
  background: #a8380b;
  border-color: #a8380b;
  color: #f4efe6;
}

button:focus-visible {
  outline: 3px solid #a8380b;
  outline-offset: 2px;
}`;

  const interfaceShadowRoots = new Set();
  let interfacePreferenceCss = "";

  function preferenceStyleFor(shadowRoot) {
    let style = shadowRoot.querySelector("style[data-preferences]");
    if (!style) {
      style = document.createElement("style");
      style.setAttribute("data-preferences", "");
      shadowRoot.append(style);
    }
    return style;
  }

  function updateInterfacePreferences(features) {
    interfacePreferenceCss = AdaptiFlowInterfaceStyle.build(features, { zoomSelector: ".panel" });
    for (const shadowRoot of [...interfaceShadowRoots]) {
      if (!shadowRoot.host.isConnected) {
        interfaceShadowRoots.delete(shadowRoot);
        continue;
      }
      preferenceStyleFor(shadowRoot).textContent = interfacePreferenceCss;
    }
  }

  function createInterfaceElement(name, cssText = "") {
    const host = document.createElement("adaptiflow-layer");
    host.setAttribute(interfaceAttribute, name);
    const shadowRoot = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = `${interfaceBaseCss}\n${cssText}`;
    shadowRoot.append(style);
    preferenceStyleFor(shadowRoot).textContent = interfacePreferenceCss;
    interfaceShadowRoots.add(shadowRoot);
    const root = document.createElement("div");
    root.setAttribute("data-adaptiflow-ui", "");
    root.style.display = "contents";
    shadowRoot.append(root);
    return { host, root };
  }

  AdaptiFlow.interfaceTargets ??= new Set();

  function createInterfaceLayer(name, cssText = "") {
    const layer = createInterfaceElement(name, cssText);
    document.documentElement.append(layer.host);
    return layer;
  }

  function removeInterfaceElements() {
    for (const element of document.querySelectorAll(interfaceSelector)) {
      element.remove();
    }
    document.getElementById("adaptiflow-page-style")?.remove();
  }

  function isInsideInterface(node) {
    const element = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
    return Boolean(element?.closest(interfaceSelector));
  }

  const styleSections = new Map();

  function writePageStyle() {
    let styleElement = document.getElementById("adaptiflow-page-style");
    if (!styleElement) {
      styleElement = document.createElement("style");
      styleElement.id = "adaptiflow-page-style";
      styleElement.setAttribute(interfaceAttribute, "page-style");
    }
    if (styleElement.parentNode !== document.documentElement) {
      document.documentElement.append(styleElement);
    }
    styleElement.textContent = [...styleSections.values()].join("\n");
  }

  function setStyleSection(name, cssText) {
    if (cssText) {
      styleSections.set(name, cssText);
    } else {
      styleSections.delete(name);
    }
    writePageStyle();
  }

  const filterOrder = ["colorVision", "brightness"];
  const filterParts = new Map();

  function setFilterPart(name, value) {
    if (value) {
      filterParts.set(name, value);
    } else {
      filterParts.delete(name);
    }
    const filters = filterOrder.filter((partName) => filterParts.has(partName)).map((partName) => filterParts.get(partName));
    setStyleSection("pageFilter", filters.length ? `html { filter: ${filters.join(" ")} !important; }` : null);
  }

  function pageLanguage() {
    const declared = document.documentElement.lang?.trim();
    if (declared) {
      return declared;
    }
    const sample = document.body?.innerText?.slice(0, 3000) ?? "";
    return /[Ѐ-ӿ]/.test(sample) ? "bg" : "en";
  }

  function speechLanguage() {
    const language = pageLanguage().toLowerCase();
    if (language.startsWith("bg")) {
      return "bg-BG";
    }
    if (language.startsWith("en")) {
      return "en-US";
    }
    return pageLanguage();
  }

  function createSegmenter(granularity) {
    try {
      return new Intl.Segmenter(pageLanguage(), { granularity });
    } catch {
      return new Intl.Segmenter(undefined, { granularity });
    }
  }

  function countWords(text) {
    let total = 0;
    for (const segment of createSegmenter("word").segment(text)) {
      if (segment.isWordLike) {
        total += 1;
      }
    }
    return total;
  }

  function isRendered(element) {
    return element.getClientRects().length > 0;
  }

  const contentCandidateSelector = "p, h1, h2, h3, h4, li, blockquote, pre, dd";
  const boilerplateSelector = "nav, header, footer, aside, [role='navigation'], [role='banner'], [role='contentinfo'], [role='complementary']";
  const semanticContainerSelector = "article, main, [role='main']";
  const readingExclusionSelector = "nav, aside, footer, [role='navigation'], [role='tablist'], [role='menu'], [role='menubar'], [class*='toolbar' i], [class*='breadcrumb' i], .navbox, .reflist, .references, .mw-references-wrap, .infobox, .wikitable, .mw-editsection";
  const tableInternalElements = new Set(["tbody", "thead", "tfoot", "tr", "td", "th", "caption", "colgroup", "col"]);
  const skippedTextSelector = "script, style, noscript, template, sup.reference, .mw-editsection, [aria-hidden='true']";

  function isBoilerplate(element) {
    const boilerplate = element.closest(boilerplateSelector);
    return Boolean(boilerplate) && !boilerplate.parentElement?.closest(semanticContainerSelector);
  }

  function includePageHeading(container, coverage) {
    const heading = [...document.querySelectorAll("h1")].find((element) => isRendered(element) && !isInsideInterface(element));
    if (!heading || container.contains(heading)) {
      return container;
    }
    let ancestor = container.parentElement;
    for (let level = 0; level < 4 && ancestor && ancestor !== document.body; level += 1) {
      if (ancestor.contains(heading)) {
        return (coverage.get(ancestor) ?? 0) <= (coverage.get(container) ?? 0) * 1.5 ? ancestor : container;
      }
      ancestor = ancestor.parentElement;
    }
    return container;
  }

  function escapeLayoutInternals(element) {
    let current = element;
    while (current && current !== document.body) {
      const display = getComputedStyle(current).display;
      if (tableInternalElements.has(current.localName) || display.startsWith("table-")) {
        current = current.parentElement?.closest("table") ?? current.parentElement;
      } else if (display === "contents" || display.startsWith("inline")) {
        current = current.parentElement;
      } else {
        break;
      }
    }
    return current === document.body ? null : current;
  }

  function isArticleLike(container) {
    const root = findFlowRoot(container);
    const paragraphs = [...root.children].filter((child) => child.localName === "p" && countWords(child.textContent) >= 12);
    return paragraphs.length >= 3;
  }

  function findMainContent() {
    const coverage = new Map();
    let totalLength = 0;
    for (const element of document.body?.querySelectorAll(contentCandidateSelector) ?? []) {
      if (element.querySelector(contentCandidateSelector) || isInsideInterface(element) || isBoilerplate(element)) {
        continue;
      }
      const length = element.textContent.trim().length;
      if (length < 25 || !isRendered(element)) {
        continue;
      }
      totalLength += length;
      for (let ancestor = element.parentElement; ancestor && ancestor !== document.documentElement; ancestor = ancestor.parentElement) {
        coverage.set(ancestor, (coverage.get(ancestor) ?? 0) + length);
      }
    }
    if (totalLength < 200) {
      return document.querySelector(semanticContainerSelector);
    }
    const candidates = [...coverage].filter(([, covered]) => covered >= totalLength * 0.6).map(([element]) => element);
    let container = candidates.find((candidate) => !candidates.some((other) => other !== candidate && candidate.contains(other)));
    if (!container || container === document.body) {
      return document.querySelector("main, [role='main']");
    }
    const semanticContainer = container.closest(semanticContainerSelector);
    if (semanticContainer && semanticContainer !== container && (coverage.get(semanticContainer) ?? 0) <= (coverage.get(container) ?? 0) * 1.5) {
      container = semanticContainer;
    }
    return escapeLayoutInternals(includePageHeading(container, coverage));
  }

  const nonVisualElements = new Set(["script", "style", "noscript", "template", "link", "meta"]);

  function visibleTextLength(element) {
    return (element.innerText ?? element.textContent ?? "").trim().length;
  }

  function findFlowRoot(container) {
    let root = container;
    for (let level = 0; level < 8 && root; level += 1) {
      const rootLength = visibleTextLength(root);
      const dominantChild = [...root.children].find((child) =>
        !nonVisualElements.has(child.localName) &&
        !isInsideInterface(child) &&
        visibleTextLength(child) >= rootLength * 0.8
      );
      if (!dominantChild || /^(p|ul|ol|dl|table|h[1-6]|blockquote|pre|figure)$/.test(dominantChild.localName)) {
        break;
      }
      root = dominantChild;
    }
    return root;
  }

  function isShortLinkItem(element) {
    if (element.localName !== "li") {
      return false;
    }
    const links = element.querySelectorAll("a");
    const text = element.textContent.trim();
    return links.length === 1 && links[0].textContent.trim() === text && countWords(text) <= 4;
  }

  function getTextBlocks(root, options = {}) {
    if (!root) {
      return [];
    }
    return [...root.querySelectorAll(textBlockSelector)].filter((element) =>
      !isInsideInterface(element) &&
      !element.querySelector(textBlockSelector) &&
      element.textContent.trim().length > 0 &&
      !(options.forReading && (element.closest(readingExclusionSelector) || isShortLinkItem(element) || element.localName === "td" || element.localName === "th")) &&
      isRendered(element)
    );
  }

  function findTextBlock(node) {
    let element = node?.nodeType === Node.TEXT_NODE ? node.parentElement : node;
    if (!element || isInsideInterface(element)) {
      return null;
    }
    const block = element.closest(textBlockSelector);
    if (block) {
      return block;
    }
    while (element && element !== document.body && element !== document.documentElement) {
      if (blockDisplays.has(getComputedStyle(element).display)) {
        return element;
      }
      element = element.parentElement;
    }
    return null;
  }

  function collectTextNodes(block) {
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (node.parentElement?.closest(skippedTextSelector) || isInsideInterface(node)) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const textNodes = [];
    while (walker.nextNode()) {
      textNodes.push(walker.currentNode);
    }
    return textNodes;
  }

  function locateOffset(nodeStarts, offset, isEnd) {
    for (let position = nodeStarts.length - 1; position >= 0; position -= 1) {
      const { node, start } = nodeStarts[position];
      const fits = isEnd ? start < offset : start <= offset;
      if (fits) {
        return { node, offset: Math.min(offset - start, node.data.length) };
      }
    }
    return { node: nodeStarts[0].node, offset: 0 };
  }

  const sentenceCache = new WeakMap();

  function getSentences(block) {
    const textNodes = collectTextNodes(block);
    if (textNodes.length === 0) {
      return [];
    }
    const nodeStarts = [];
    let combinedText = "";
    for (const node of textNodes) {
      nodeStarts.push({ node, start: combinedText.length });
      combinedText += node.data;
    }
    const cached = sentenceCache.get(block);
    if (cached && cached.text === combinedText && cached.sentences.every((sentence) => block.contains(sentence.range.startContainer))) {
      return cached.sentences;
    }
    const sentences = [];
    for (const segment of createSegmenter("sentence").segment(combinedText)) {
      const trimmed = segment.segment.trim();
      if (!trimmed) {
        continue;
      }
      const leadingSpace = segment.segment.length - segment.segment.trimStart().length;
      const start = segment.index + leadingSpace;
      const end = start + trimmed.length;
      const startPoint = locateOffset(nodeStarts, start, false);
      const endPoint = locateOffset(nodeStarts, end, true);
      const range = document.createRange();
      range.setStart(startPoint.node, startPoint.offset);
      range.setEnd(endPoint.node, endPoint.offset);
      sentences.push({ range, text: trimmed.replace(/\s+/g, " ") });
    }
    sentenceCache.set(block, { text: combinedText, sentences });
    return sentences;
  }

  function getSentenceRanges(block) {
    return getSentences(block).map((sentence) => sentence.range);
  }

  function caretPointAt(horizontal, vertical) {
    if (document.caretPositionFromPoint) {
      const position = document.caretPositionFromPoint(horizontal, vertical);
      return position ? { node: position.offsetNode, offset: position.offset } : null;
    }
    const range = document.caretRangeFromPoint?.(horizontal, vertical);
    return range ? { node: range.startContainer, offset: range.startOffset } : null;
  }

  function scrollRangeIntoView(range) {
    const rectangle = range.getBoundingClientRect();
    if (rectangle.height === 0 && rectangle.width === 0) {
      return;
    }
    const margin = window.innerHeight * 0.2;
    if (rectangle.top < margin || rectangle.bottom > window.innerHeight - margin) {
      window.scrollBy({ top: rectangle.top - window.innerHeight / 2 + rectangle.height / 2, behavior: "auto" });
    }
  }

  function isTypingTarget(target) {
    return Boolean(target?.closest?.("input, textarea, select, [contenteditable=''], [contenteditable='true']"));
  }

  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = 1;
  colorCanvas.height = 1;
  const colorContext = colorCanvas.getContext("2d", { willReadFrequently: true });
  const parsedColors = new Map();

  function parseColor(value) {
    if (parsedColors.has(value)) {
      return parsedColors.get(value);
    }
    let color = null;
    if (value && value !== "transparent") {
      colorContext.clearRect(0, 0, 1, 1);
      colorContext.fillStyle = "#000000";
      colorContext.fillStyle = value;
      colorContext.fillRect(0, 0, 1, 1);
      const [red, green, blue, alpha] = colorContext.getImageData(0, 0, 1, 1).data;
      color = { red, green, blue, alpha: alpha / 255 };
    } else {
      color = { red: 0, green: 0, blue: 0, alpha: 0 };
    }
    parsedColors.set(value, color);
    return color;
  }

  function linearChannel(channel) {
    const scaled = channel / 255;
    return scaled <= 0.04045 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
  }

  function relativeLuminance(color) {
    return 0.2126 * linearChannel(color.red) + 0.7152 * linearChannel(color.green) + 0.0722 * linearChannel(color.blue);
  }

  function contrastRatio(firstColor, secondColor) {
    const first = relativeLuminance(firstColor);
    const second = relativeLuminance(secondColor);
    return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
  }

  function mixColors(color, target, amount) {
    return {
      red: Math.round(color.red + (target.red - color.red) * amount),
      green: Math.round(color.green + (target.green - color.green) * amount),
      blue: Math.round(color.blue + (target.blue - color.blue) * amount),
      alpha: 1
    };
  }

  function colorToCss(color) {
    return `rgb(${color.red}, ${color.green}, ${color.blue})`;
  }

  Object.assign(AdaptiFlow, {
    interfaceAttribute,
    interfaceSelector,
    textBlockSelector,
    createInterfaceElement,
    updateInterfacePreferences,
    createInterfaceLayer,
    removeInterfaceElements,
    isInsideInterface,
    setStyleSection,
    setFilterPart,
    pageLanguage,
    speechLanguage,
    createSegmenter,
    countWords,
    findMainContent,
    findFlowRoot,
    isArticleLike,
    nonVisualElements,
    getTextBlocks,
    findTextBlock,
    getSentences,
    getSentenceRanges,
    caretPointAt,
    scrollRangeIntoView,
    isTypingTarget,
    isRendered,
    parseColor,
    relativeLuminance,
    contrastRatio,
    mixColors,
    colorToCss
  });
})();

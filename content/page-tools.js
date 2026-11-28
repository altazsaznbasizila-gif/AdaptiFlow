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

  function createInterfaceElement(name, cssText = "") {
    const host = document.createElement("adaptiflow-layer");
    host.setAttribute(interfaceAttribute, name);
    const shadowRoot = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = `${interfaceBaseCss}\n${cssText}`;
    shadowRoot.append(style);
    return { host, shadowRoot };
  }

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

  function findMainContent() {
    const scores = new Map();
    for (const paragraph of document.querySelectorAll("p")) {
      if (isInsideInterface(paragraph)) {
        continue;
      }
      const length = paragraph.textContent.trim().length;
      if (length < 40) {
        continue;
      }
      const parent = paragraph.parentElement;
      const grandparent = parent?.parentElement;
      if (parent) {
        scores.set(parent, (scores.get(parent) ?? 0) + length);
      }
      if (grandparent) {
        scores.set(grandparent, (scores.get(grandparent) ?? 0) + length / 2);
      }
    }
    let bestElement = null;
    let bestScore = 0;
    for (const [element, score] of scores) {
      if (score > bestScore) {
        bestElement = element;
        bestScore = score;
      }
    }
    if (bestElement) {
      const semanticContainer = bestElement.closest("article, main, [role='main']");
      if (semanticContainer && semanticContainer !== document.body && semanticContainer.textContent.length < bestElement.textContent.length * 3) {
        return semanticContainer;
      }
      return bestElement === document.body ? null : bestElement;
    }
    return document.querySelector("article, main, [role='main']");
  }

  function getTextBlocks(root) {
    if (!root) {
      return [];
    }
    return [...root.querySelectorAll(textBlockSelector)].filter((element) =>
      !isInsideInterface(element) &&
      !element.querySelector(textBlockSelector) &&
      element.textContent.trim().length > 0 &&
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
        const parentName = node.parentElement?.localName;
        if (parentName === "script" || parentName === "style" || parentName === "noscript" || isInsideInterface(node)) {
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

  function getSentenceRanges(block) {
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
    if (cached && cached.text === combinedText && cached.ranges.every((range) => block.contains(range.startContainer))) {
      return cached.ranges;
    }
    const ranges = [];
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
      ranges.push(range);
    }
    sentenceCache.set(block, { text: combinedText, ranges });
    return ranges;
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
    getTextBlocks,
    findTextBlock,
    getSentenceRanges,
    caretPointAt,
    scrollRangeIntoView,
    isTypingTarget,
    parseColor,
    relativeLuminance,
    contrastRatio,
    mixColors,
    colorToCss
  });
})();

(() => {
  const AdaptiFlow = globalThis.AdaptiFlow;
  const black = { red: 0, green: 0, blue: 0, alpha: 1 };
  const white = { red: 255, green: 255, blue: 255, alpha: 1 };
  const skippedElements = new Set(["script", "style", "noscript", "template", "svg", "canvas", "video", "img", "iframe"]);
  const batchSize = 250;

  let currentOptions = null;
  let mutationObserver = null;
  let pendingElements = new Set();
  let processingScheduled = false;
  const originalColors = new Map();

  function hasOwnText(element) {
    for (const child of element.childNodes) {
      if (child.nodeType === Node.TEXT_NODE && child.data.trim()) {
        return true;
      }
    }
    return element.localName === "input" || element.localName === "textarea" || element.localName === "select" || element.localName === "button";
  }

  function effectiveBackground(element) {
    let current = element;
    while (current && current.nodeType === Node.ELEMENT_NODE) {
      const background = AdaptiFlow.parseColor(getComputedStyle(current).backgroundColor);
      if (background.alpha >= 0.5) {
        return background;
      }
      current = current.parentElement;
    }
    return white;
  }

  function rememberOriginal(element) {
    if (!originalColors.has(element)) {
      originalColors.set(element, {
        value: element.style.getPropertyValue("color"),
        priority: element.style.getPropertyPriority("color")
      });
    }
  }

  function restoreElement(element) {
    const original = originalColors.get(element);
    if (!original) {
      return;
    }
    if (original.value) {
      element.style.setProperty("color", original.value, original.priority);
    } else {
      element.style.removeProperty("color");
    }
  }

  function restoreAll() {
    for (const element of originalColors.keys()) {
      restoreElement(element);
    }
    originalColors.clear();
  }

  function improvedColor(textColor, background, targetRatio) {
    const towards = AdaptiFlow.relativeLuminance(background) > 0.18 ? black : white;
    for (let amount = 0.15; amount < 1; amount += 0.15) {
      const candidate = AdaptiFlow.mixColors(textColor, towards, amount);
      if (AdaptiFlow.contrastRatio(candidate, background) >= targetRatio) {
        return candidate;
      }
    }
    return towards;
  }

  function processElement(element) {
    if (!element.isConnected || skippedElements.has(element.localName) || AdaptiFlow.isInsideInterface(element) || !hasOwnText(element)) {
      return;
    }
    if (originalColors.has(element)) {
      restoreElement(element);
    }
    const style = getComputedStyle(element);
    if (style.display === "none" || style.visibility === "hidden") {
      return;
    }
    const textColor = AdaptiFlow.parseColor(style.color);
    const background = effectiveBackground(element);
    let replacement = null;
    if (currentOptions.mode === "monochrome") {
      replacement = AdaptiFlow.contrastRatio(black, background) >= AdaptiFlow.contrastRatio(white, background) ? black : white;
    } else if (AdaptiFlow.contrastRatio(textColor, background) < currentOptions.targetRatio) {
      replacement = improvedColor(textColor, background, currentOptions.targetRatio);
    }
    if (replacement) {
      rememberOriginal(element);
      element.style.setProperty("color", AdaptiFlow.colorToCss(replacement), "important");
    }
  }

  function processPending() {
    processingScheduled = false;
    if (!currentOptions) {
      return;
    }
    const batch = [...pendingElements].slice(0, batchSize);
    for (const element of batch) {
      pendingElements.delete(element);
      processElement(element);
    }
    if (pendingElements.size > 0) {
      scheduleProcessing();
    }
  }

  function scheduleProcessing() {
    if (processingScheduled) {
      return;
    }
    processingScheduled = true;
    if ("requestIdleCallback" in window) {
      requestIdleCallback(processPending, { timeout: 500 });
    } else {
      setTimeout(processPending, 50);
    }
  }

  function queueSubtree(root) {
    if (!(root instanceof Element) || AdaptiFlow.isInsideInterface(root)) {
      return;
    }
    pendingElements.add(root);
    for (const element of root.querySelectorAll("*")) {
      pendingElements.add(element);
    }
    scheduleProcessing();
  }

  function startObserving() {
    if (mutationObserver) {
      return;
    }
    mutationObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (node.nodeType === Node.TEXT_NODE && node.parentElement) {
            queueSubtree(node.parentElement);
          } else {
            queueSubtree(node);
          }
        }
      }
    });
    mutationObserver.observe(document.body ?? document.documentElement, { childList: true, subtree: true });
  }

  AdaptiFlow.modules.contrastEnforcer = {
    apply(options) {
      currentOptions = options;
      restoreAll();
      pendingElements = new Set();
      startObserving();
      queueSubtree(document.body ?? document.documentElement);
    },

    stop() {
      currentOptions = null;
      mutationObserver?.disconnect();
      mutationObserver = null;
      pendingElements = new Set();
      restoreAll();
    }
  };
})();

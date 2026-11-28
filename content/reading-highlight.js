(() => {
  const AdaptiFlow = globalThis.AdaptiFlow;
  const highlightName = "adaptiflow-reading";

  let currentOptions = null;
  let lastPointer = null;
  let frameRequested = false;
  let currentRange = null;

  function setHighlight(range) {
    currentRange = range;
    if (!globalThis.CSS?.highlights) {
      return;
    }
    if (range) {
      CSS.highlights.set(highlightName, new Highlight(range));
    } else {
      CSS.highlights.delete(highlightName);
    }
  }

  function paragraphRange(block) {
    const range = document.createRange();
    range.selectNodeContents(block);
    return range;
  }

  function rangeContainsPoint(range, node, offset) {
    try {
      return range.comparePoint(node, offset) === 0;
    } catch {
      return false;
    }
  }

  function unitRangeAt(node, offset) {
    const block = AdaptiFlow.findTextBlock(node);
    if (!block) {
      return null;
    }
    if (currentOptions.unit === "paragraph") {
      return paragraphRange(block);
    }
    const sentences = AdaptiFlow.getSentenceRanges(block);
    return sentences.find((range) => rangeContainsPoint(range, node, offset)) ?? sentences.at(-1) ?? null;
  }

  function highlightAtPointer() {
    frameRequested = false;
    if (!currentOptions || !lastPointer) {
      return;
    }
    const caret = AdaptiFlow.caretPointAt(lastPointer.horizontal, lastPointer.vertical);
    if (!caret || caret.node.nodeType !== Node.TEXT_NODE || !caret.node.data.trim()) {
      return;
    }
    const range = unitRangeAt(caret.node, caret.offset);
    if (range) {
      setHighlight(range);
    }
  }

  function handlePointerMove(event) {
    lastPointer = { horizontal: event.clientX, vertical: event.clientY };
    if (!frameRequested) {
      frameRequested = true;
      requestAnimationFrame(highlightAtPointer);
    }
  }

  function allUnits() {
    const blocks = AdaptiFlow.getTextBlocks(AdaptiFlow.findMainContent() ?? document.body, { forReading: true });
    if (currentOptions.unit === "paragraph") {
      return blocks.map(paragraphRange);
    }
    return blocks.flatMap((block) => AdaptiFlow.getSentenceRanges(block));
  }

  function moveCursor(step) {
    const units = allUnits();
    if (units.length === 0) {
      return;
    }
    let nextIndex = step > 0 ? 0 : units.length - 1;
    if (currentRange) {
      const exactIndex = units.findIndex((range) => range.compareBoundaryPoints(Range.START_TO_START, currentRange) === 0);
      if (exactIndex !== -1) {
        nextIndex = exactIndex + step;
      } else {
        const firstAfterIndex = units.findIndex((range) => range.compareBoundaryPoints(Range.START_TO_START, currentRange) > 0);
        if (firstAfterIndex === -1) {
          nextIndex = units.length - 1;
        } else {
          nextIndex = step > 0 ? firstAfterIndex : firstAfterIndex - 1;
        }
      }
    }
    nextIndex = Math.min(Math.max(nextIndex, 0), units.length - 1);
    setHighlight(units[nextIndex]);
    AdaptiFlow.scrollRangeIntoView(units[nextIndex]);
  }

  function handleKeyDown(event) {
    if (!event.altKey || event.ctrlKey || event.metaKey || AdaptiFlow.isTypingTarget(event.target)) {
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      moveCursor(event.key === "ArrowDown" ? 1 : -1);
    }
  }

  AdaptiFlow.modules.readingHighlight = {
    apply(options) {
      const firstStart = !currentOptions;
      currentOptions = options;
      AdaptiFlow.setStyleSection("readingHighlight", `::highlight(${highlightName}) { background-color: rgba(255, 200, 60, 0.55); }`);
      if (firstStart) {
        document.addEventListener("pointermove", handlePointerMove, { passive: true });
        document.addEventListener("keydown", handleKeyDown, true);
      }
      setHighlight(null);
    },

    stop() {
      currentOptions = null;
      document.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("keydown", handleKeyDown, true);
      setHighlight(null);
      AdaptiFlow.setStyleSection("readingHighlight", null);
    }
  };
})();

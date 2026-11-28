(() => {
  const AdaptiFlow = globalThis.AdaptiFlow;

  const guideCss = `
:host {
  position: fixed !important;
  inset: 0 !important;
  pointer-events: none !important;
  z-index: 2147483645 !important;
}

.shade {
  position: absolute;
  left: 0;
  right: 0;
  background: rgba(27, 26, 23, 0.8);
  display: none;
}

.top-shade {
  top: 0;
}

.bottom-shade {
  bottom: 0;
}

.band {
  position: absolute;
  left: 0;
  right: 0;
  display: none;
  box-sizing: border-box;
}

.ruler .band {
  display: block;
  background: rgba(255, 200, 60, 0.22);
  border-top: 2px solid rgba(168, 56, 11, 0.75);
  border-bottom: 2px solid rgba(168, 56, 11, 0.75);
}

.mask .shade {
  display: block;
}

.mask .band {
  display: block;
}

.hidden {
  display: none;
}`;

  let guideLayer = null;
  let pointerPosition = null;
  let pointerTarget = null;
  let frameRequested = false;

  function lineHeightOf(element) {
    if (!(element instanceof Element)) {
      return 28;
    }
    const style = getComputedStyle(element);
    const fontSize = parseFloat(style.fontSize) || 16;
    const lineHeight = parseFloat(style.lineHeight);
    return Number.isFinite(lineHeight) ? lineHeight : fontSize * 1.4;
  }

  function lineAtPointer() {
    const caret = AdaptiFlow.caretPointAt(pointerPosition.horizontal, pointerPosition.vertical);
    if (!caret || caret.node.nodeType !== Node.TEXT_NODE || caret.node.data.length === 0) {
      return null;
    }
    const start = Math.min(caret.offset, caret.node.data.length - 1);
    const range = document.createRange();
    range.setStart(caret.node, start);
    range.setEnd(caret.node, start + 1);
    const rectangle = range.getBoundingClientRect();
    if (rectangle.height === 0 || Math.abs(rectangle.top + rectangle.height / 2 - pointerPosition.vertical) > rectangle.height * 1.5) {
      return null;
    }
    return { center: rectangle.top + rectangle.height / 2, height: Math.max(rectangle.height * 1.35, lineHeightOf(caret.node.parentElement) * 0.9) };
  }

  function render() {
    frameRequested = false;
    if (!guideLayer || !pointerPosition) {
      return;
    }
    const root = guideLayer.shadowRoot;
    const container = root.querySelector(".guide");
    const line = lineAtPointer();
    const bandHeight = Math.min(Math.max(line?.height ?? lineHeightOf(pointerTarget) * 1.15, 20), 90);
    const bandCenter = line?.center ?? pointerPosition.vertical;
    const bandTop = Math.max(bandCenter - bandHeight / 2, 0);
    container.classList.remove("hidden");
    root.querySelector(".band").style.top = `${bandTop}px`;
    root.querySelector(".band").style.height = `${bandHeight}px`;
    root.querySelector(".top-shade").style.height = `${bandTop}px`;
    root.querySelector(".bottom-shade").style.top = `${bandTop + bandHeight}px`;
  }

  function handlePointerMove(event) {
    pointerPosition = { horizontal: event.clientX, vertical: event.clientY };
    pointerTarget = event.target;
    if (!frameRequested) {
      frameRequested = true;
      requestAnimationFrame(render);
    }
  }

  function handlePointerLeave() {
    guideLayer?.shadowRoot.querySelector(".guide").classList.add("hidden");
  }

  AdaptiFlow.modules.readingGuide = {
    apply(options) {
      if (!guideLayer || !guideLayer.host.isConnected) {
        guideLayer = AdaptiFlow.createInterfaceLayer("reading-guide", guideCss);
        const container = document.createElement("div");
        container.className = "guide hidden";
        container.innerHTML = '<div class="shade top-shade"></div><div class="band"></div><div class="shade bottom-shade"></div>';
        guideLayer.shadowRoot.append(container);
        document.addEventListener("pointermove", handlePointerMove, { passive: true });
        document.documentElement.addEventListener("pointerleave", handlePointerLeave);
      }
      const container = guideLayer.shadowRoot.querySelector(".guide");
      container.classList.toggle("mask", Boolean(options.mask));
      container.classList.toggle("ruler", Boolean(options.ruler) && !options.mask);
      render();
    },

    stop() {
      document.removeEventListener("pointermove", handlePointerMove);
      document.documentElement.removeEventListener("pointerleave", handlePointerLeave);
      guideLayer?.host.remove();
      guideLayer = null;
      pointerPosition = null;
    }
  };
})();

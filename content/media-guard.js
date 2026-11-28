(() => {
  const AdaptiFlow = globalThis.AdaptiFlow;
  const frozenAttribute = "data-adaptiflow-frozen";
  const userGestureWindow = 1500;

  let currentOptions = null;
  let lastUserGesture = 0;
  let mutationObserver = null;
  const frozenCopies = new Map();
  const allowedElements = new WeakSet();
  const checkedCanvases = new WeakSet();

  function rememberUserGesture() {
    lastUserGesture = Date.now();
  }

  function handlePlay(event) {
    const media = event.target;
    if (!currentOptions?.pauseVideos || !(media instanceof HTMLVideoElement) || allowedElements.has(media)) {
      return;
    }
    if (Date.now() - lastUserGesture < userGestureWindow) {
      allowedElements.add(media);
      return;
    }
    media.pause();
  }

  function pauseVideo(video) {
    if (allowedElements.has(video)) {
      return;
    }
    video.autoplay = false;
    if (!video.paused) {
      video.pause();
    }
  }

  function isAnimatedImage(image) {
    const source = image.currentSrc || image.src || "";
    return /\.gif($|[?#])/i.test(source) || source.startsWith("data:image/gif");
  }

  function freezeElement(element) {
    if (frozenCopies.has(element) || allowedElements.has(element) || !element.isConnected) {
      return;
    }
    const sourceWidth = element instanceof HTMLImageElement ? element.naturalWidth : element.width;
    const sourceHeight = element instanceof HTMLImageElement ? element.naturalHeight : element.height;
    const displayWidth = element.offsetWidth;
    const displayHeight = element.offsetHeight;
    if (!sourceWidth || !sourceHeight || !displayWidth || !displayHeight) {
      return;
    }
    const still = document.createElement("canvas");
    still.width = sourceWidth;
    still.height = sourceHeight;
    try {
      still.getContext("2d").drawImage(element, 0, 0, sourceWidth, sourceHeight);
    } catch {
      return;
    }
    still.className = element.className;
    still.style.cssText = element.style.cssText;
    still.style.setProperty("width", `${displayWidth}px`, "important");
    still.style.setProperty("height", `${displayHeight}px`, "important");
    still.style.setProperty("cursor", "pointer", "important");
    still.title = "Анимацията е спряна. Натисни, за да я пуснеш.";
    still.setAttribute("role", "img");
    still.setAttribute("aria-label", element.getAttribute("alt") || "Спряна анимация");
    still.setAttribute("data-adaptiflow-still", "");
    still.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      allowedElements.add(element);
      unfreezeElement(element);
    }, { once: true });
    element.after(still);
    element.setAttribute(frozenAttribute, "");
    frozenCopies.set(element, still);
  }

  function unfreezeElement(element) {
    frozenCopies.get(element)?.remove();
    frozenCopies.delete(element);
    element.removeAttribute(frozenAttribute);
  }

  function freezeImage(image) {
    if (!isAnimatedImage(image)) {
      return;
    }
    if (image.complete && image.naturalWidth) {
      freezeElement(image);
    } else {
      image.addEventListener("load", () => {
        if (currentOptions?.freezeAnimations) {
          freezeElement(image);
        }
      }, { once: true });
    }
  }

  function sampleCanvas(canvas) {
    try {
      const sample = document.createElement("canvas");
      sample.width = 24;
      sample.height = 24;
      const context = sample.getContext("2d", { willReadFrequently: true });
      context.drawImage(canvas, 0, 0, 24, 24);
      return context.getImageData(0, 0, 24, 24).data.join(",");
    } catch {
      return null;
    }
  }

  function checkCanvas(canvas) {
    if (checkedCanvases.has(canvas) || canvas.hasAttribute("data-adaptiflow-still") || canvas.width * canvas.height === 0) {
      return;
    }
    checkedCanvases.add(canvas);
    const firstSample = sampleCanvas(canvas);
    if (firstSample === null) {
      return;
    }
    setTimeout(() => {
      if (!currentOptions?.freezeAnimations) {
        return;
      }
      const secondSample = sampleCanvas(canvas);
      if (secondSample !== null && secondSample !== firstSample) {
        freezeElement(canvas);
      }
    }, 700);
  }

  function processNode(root) {
    if (!(root instanceof Element) || AdaptiFlow.isInsideInterface(root)) {
      return;
    }
    const elements = root.matches("video, img, canvas") ? [root] : [];
    elements.push(...root.querySelectorAll("video, img, canvas"));
    for (const element of elements) {
      if (element instanceof HTMLVideoElement && currentOptions.pauseVideos) {
        pauseVideo(element);
      } else if (element instanceof HTMLImageElement && currentOptions.freezeAnimations) {
        freezeImage(element);
      } else if (element instanceof HTMLCanvasElement && currentOptions.freezeAnimations && !element.hasAttribute("data-adaptiflow-still")) {
        checkCanvas(element);
      }
    }
  }

  function startObserving() {
    if (mutationObserver) {
      return;
    }
    mutationObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          processNode(node);
        }
      }
    });
    mutationObserver.observe(document.documentElement, { childList: true, subtree: true });
    document.addEventListener("pointerdown", rememberUserGesture, true);
    document.addEventListener("keydown", rememberUserGesture, true);
    document.addEventListener("play", handlePlay, true);
  }

  AdaptiFlow.modules.mediaGuard = {
    apply(options) {
      currentOptions = options;
      AdaptiFlow.setStyleSection("mediaGuard", `[${frozenAttribute}] { display: none !important; }`);
      if (!options.freezeAnimations) {
        for (const element of [...frozenCopies.keys()]) {
          unfreezeElement(element);
        }
      }
      startObserving();
      processNode(document.documentElement);
    },

    stop() {
      currentOptions = null;
      mutationObserver?.disconnect();
      mutationObserver = null;
      document.removeEventListener("pointerdown", rememberUserGesture, true);
      document.removeEventListener("keydown", rememberUserGesture, true);
      document.removeEventListener("play", handlePlay, true);
      for (const element of [...frozenCopies.keys()]) {
        unfreezeElement(element);
      }
      AdaptiFlow.setStyleSection("mediaGuard", null);
    }
  };
})();

(() => {
  const AdaptiFlow = globalThis.AdaptiFlow;
  const sampleWidth = 32;
  const sampleHeight = 16;
  const gridColumns = 4;
  const gridRows = 4;
  const cellCount = gridColumns * gridRows;
  const transitionThreshold = 0.1;
  const darkerLimit = 0.8;
  const strengthLevels = {
    1: { transitionLimit: 4, motionLimit: 0.12, motionShare: 0.8, smoothingTime: 220, neighborShare: 0.7 },
    2: { transitionLimit: 3, motionLimit: 0.08, motionShare: 0.7, smoothingTime: 350, neighborShare: 0.85 },
    3: { transitionLimit: 2, motionLimit: 0.06, motionShare: 0.6, smoothingTime: 600, neighborShare: 1 }
  };
  const minimumFramesForMotion = 12;
  const hotHoldTime = 1500;
  const weightRise = 0.25;
  const weightFall = 0.02;
  const maximumOverlayWidth = 640;
  const minimumFrameGap = 30;
  const noticeInterval = 30000;
  const gentleFilter = "contrast(0.85) brightness(0.9)";
  const allowPlayAttribute = "data-adaptiflow-allow-play";

  const linearLookup = new Float32Array(256);
  for (let value = 0; value < 256; value += 1) {
    const scaled = value / 255;
    linearLookup[value] = scaled <= 0.04045 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
  }

  const noticeCss = `
:host {
  position: fixed !important;
  z-index: 2147483647 !important;
}

.notice {
  max-width: 360px;
  padding: 10px 12px;
  font-size: 14px;
}

.notice p {
  margin: 0 0 8px;
  font-weight: 600;
}

.notice p:last-child {
  margin-bottom: 0;
}

.actions {
  display: flex;
  gap: 8px;
}`;

  let currentOptions = null;
  let mutationObserver = null;
  let scanTimer = null;
  let scanPending = false;
  const monitors = new Map();

  function createSampler() {
    const canvas = document.createElement("canvas");
    canvas.width = sampleWidth;
    canvas.height = sampleHeight;
    return canvas.getContext("2d", { willReadFrequently: true });
  }

  function readFrame(monitor) {
    const context = monitor.sampler;
    context.drawImage(monitor.video, 0, 0, sampleWidth, sampleHeight);
    const pixels = context.getImageData(0, 0, sampleWidth, sampleHeight).data;
    const luminance = new Float32Array(sampleWidth * sampleHeight);
    const cellLuminance = new Float32Array(cellCount);
    const cellRed = new Float32Array(cellCount);
    const cellTotal = new Float32Array(cellCount);
    const cellPixels = (sampleWidth / gridColumns) * (sampleHeight / gridRows);
    let brightest = 0;
    for (let pixel = 0; pixel < luminance.length; pixel += 1) {
      const offset = pixel * 4;
      const red = linearLookup[pixels[offset]];
      const green = linearLookup[pixels[offset + 1]];
      const blue = linearLookup[pixels[offset + 2]];
      const value = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
      luminance[pixel] = value;
      brightest = Math.max(brightest, pixels[offset], pixels[offset + 1], pixels[offset + 2]);
      const column = Math.floor((pixel % sampleWidth) / (sampleWidth / gridColumns));
      const row = Math.floor(Math.floor(pixel / sampleWidth) / (sampleHeight / gridRows));
      const cell = row * gridColumns + column;
      cellLuminance[cell] += value / cellPixels;
      cellRed[cell] += red;
      cellTotal[cell] += red + green + blue;
    }
    const saturatedRed = new Uint8Array(cellCount);
    for (let cell = 0; cell < cellCount; cell += 1) {
      saturatedRed[cell] = cellTotal[cell] > 0.05 && cellRed[cell] / cellTotal[cell] >= 0.8 ? 1 : 0;
    }
    return { luminance, cellLuminance, saturatedRed, brightest };
  }

  function trackTransitions(monitor, frame, now) {
    let transitions = 0;
    for (let cell = 0; cell < cellCount; cell += 1) {
      const value = frame.cellLuminance[cell];
      const state = monitor.cells[cell];
      if (state.extreme === null) {
        state.extreme = value;
        state.red = frame.saturatedRed[cell];
        continue;
      }
      const darker = Math.min(value, state.extreme);
      let changed = false;
      if (value - state.extreme >= transitionThreshold && darker < darkerLimit && state.direction !== 1) {
        state.direction = 1;
        changed = true;
      } else if (state.extreme - value >= transitionThreshold && darker < darkerLimit && state.direction !== -1) {
        state.direction = -1;
        changed = true;
      }
      if (changed) {
        state.extreme = value;
      } else if ((state.direction === 1 && value > state.extreme) || (state.direction === -1 && value < state.extreme) || state.direction === 0) {
        state.extreme = value;
      }
      if (frame.saturatedRed[cell] !== state.red) {
        state.red = frame.saturatedRed[cell];
        changed = true;
      }
      if (changed) {
        state.transitions.push(now);
        transitions += 1;
      }
      state.transitions = state.transitions.filter((time) => now - time <= 1000);
    }
    return transitions;
  }

  function trackMotion(monitor, frame, now) {
    const previous = monitor.previousLuminance;
    monitor.previousLuminance = frame.luminance;
    if (!previous) {
      return;
    }
    const differences = new Float32Array(cellCount);
    const cellPixels = (sampleWidth / gridColumns) * (sampleHeight / gridRows);
    for (let pixel = 0; pixel < frame.luminance.length; pixel += 1) {
      const column = Math.floor((pixel % sampleWidth) / (sampleWidth / gridColumns));
      const row = Math.floor(Math.floor(pixel / sampleWidth) / (sampleHeight / gridRows));
      differences[row * gridColumns + column] += Math.abs(frame.luminance[pixel] - previous[pixel]) / cellPixels;
    }
    for (let cell = 0; cell < cellCount; cell += 1) {
      const state = monitor.cells[cell];
      state.motion.push({ time: now, moving: differences[cell] > level().motionLimit });
      state.motion = state.motion.filter((entry) => now - entry.time <= 1000);
    }
  }

  function cellIsHot(state) {
    if (state.transitions.length >= level().transitionLimit) {
      return "flash";
    }
    if (state.motion.length >= minimumFramesForMotion) {
      const moving = state.motion.filter((entry) => entry.moving).length;
      if (moving / state.motion.length >= level().motionShare) {
        return "motion";
      }
    }
    return null;
  }

  function videoRectangle(video) {
    const rectangle = video.getBoundingClientRect();
    return rectangle.width > 0 ? rectangle : null;
  }

  function level() {
    return strengthLevels[currentOptions?.strength] ?? strengthLevels[2];
  }

  function removeNotice(monitor) {
    monitor.notice?.host.remove();
    monitor.notice = null;
    clearTimeout(monitor.noticeTimer);
    for (const button of monitor.noticeButtons ?? []) {
      AdaptiFlow.interfaceTargets.delete(button);
    }
    monitor.noticeButtons = [];
    monitor.primaryAction = null;
  }

  function resumePausedVideo() {
    for (const monitor of monitors.values()) {
      if (monitor.primaryAction) {
        const run = monitor.primaryAction;
        removeNotice(monitor);
        run();
        return true;
      }
    }
    return false;
  }

  function showNotice(monitor, lines, actions = [], duration = 5000) {
    removeNotice(monitor);
    const rectangle = videoRectangle(monitor.video);
    const layer = AdaptiFlow.createInterfaceLayer("flash-notice", noticeCss);
    layer.host.style.setProperty("left", `${Math.max((rectangle?.left ?? 0) + 12, 8)}px`, "important");
    layer.host.style.setProperty("top", `${Math.max((rectangle?.top ?? 0) + 12, 8)}px`, "important");
    const panel = document.createElement("div");
    panel.className = "panel notice";
    panel.setAttribute("role", "alert");
    for (const line of lines) {
      const paragraph = document.createElement("p");
      paragraph.textContent = line;
      panel.append(paragraph);
    }
    if (actions.length > 0) {
      const row = document.createElement("div");
      row.className = "actions";
      for (const action of actions) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = action.label;
        if (action.secondary) {
          button.className = "secondary";
        }
        button.addEventListener("click", () => {
          removeNotice(monitor);
          action.run();
        });
        row.append(button);
        AdaptiFlow.interfaceTargets.add(button);
        monitor.noticeButtons = [...(monitor.noticeButtons ?? []), button];
      }
      monitor.primaryAction = actions[0].run;
      panel.append(row);
    }
    layer.root.append(panel);
    monitor.notice = layer;
    if (duration) {
      monitor.noticeTimer = setTimeout(() => removeNotice(monitor), duration);
    }
  }

  function applyGentleFilter(monitor) {
    if (monitor.filtered) {
      return;
    }
    monitor.originalFilter = {
      value: monitor.video.style.getPropertyValue("filter"),
      priority: monitor.video.style.getPropertyPriority("filter")
    };
    monitor.video.style.setProperty("filter", gentleFilter, "important");
    monitor.filtered = true;
  }

  function removeGentleFilter(monitor) {
    if (!monitor.filtered) {
      return;
    }
    const original = monitor.originalFilter;
    if (original?.value) {
      monitor.video.style.setProperty("filter", original.value, original.priority);
    } else {
      monitor.video.style.removeProperty("filter");
    }
    monitor.filtered = false;
  }

  function createCanvas(width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return { canvas, context: canvas.getContext("2d") };
  }

  function createOverlay(monitor) {
    if (monitor.overlay || !monitor.video.parentElement) {
      return Boolean(monitor.overlay);
    }
    const overlay = document.createElement("canvas");
    overlay.setAttribute("aria-hidden", "true");
    overlay.setAttribute("data-adaptiflow-flash-overlay", "");
    const zIndex = getComputedStyle(monitor.video).zIndex;
    overlay.style.cssText = `position: absolute !important; pointer-events: none !important; display: none !important; margin: 0 !important; padding: 0 !important; border: 0 !important; z-index: ${zIndex} !important;`;
    monitor.video.after(overlay);
    monitor.overlay = overlay;
    monitor.overlayContext = overlay.getContext("2d");
    monitor.buffer = createCanvas(1, 1);
    monitor.blend = createCanvas(1, 1);
    monitor.mask = createCanvas(gridColumns, gridRows);
    monitor.maskPixels = monitor.mask.context.createImageData(gridColumns, gridRows);
    return true;
  }

  function removeOverlay(monitor) {
    monitor.overlay?.remove();
    monitor.overlay = null;
    monitor.overlayContext = null;
    monitor.showing = false;
  }

  function sizeOverlay(monitor) {
    const video = monitor.video;
    const overlay = monitor.overlay;
    overlay.style.setProperty("left", `${video.offsetLeft}px`, "important");
    overlay.style.setProperty("top", `${video.offsetTop}px`, "important");
    overlay.style.setProperty("width", `${video.offsetWidth}px`, "important");
    overlay.style.setProperty("height", `${video.offsetHeight}px`, "important");
    const scale = Math.min(1, maximumOverlayWidth / Math.max(video.offsetWidth, 1));
    const width = Math.max(Math.round(video.offsetWidth * scale), 1);
    const height = Math.max(Math.round(video.offsetHeight * scale), 1);
    if (overlay.width !== width || overlay.height !== height) {
      for (const canvas of [overlay, monitor.buffer.canvas, monitor.blend.canvas]) {
        canvas.width = width;
        canvas.height = height;
      }
      monitor.bufferFresh = true;
    }
  }

  function videoArea(monitor) {
    const canvas = monitor.overlay;
    const videoWidth = monitor.video.videoWidth || canvas.width;
    const videoHeight = monitor.video.videoHeight || canvas.height;
    const scale = Math.min(canvas.width / videoWidth, canvas.height / videoHeight);
    const width = videoWidth * scale;
    const height = videoHeight * scale;
    return { x: (canvas.width - width) / 2, y: (canvas.height - height) / 2, width, height };
  }

  function showOverlay(monitor) {
    if (monitor.showing) {
      return;
    }
    monitor.overlay.style.setProperty("display", "block", "important");
    monitor.showing = true;
    monitor.bufferFresh = true;
  }

  function hideOverlay(monitor) {
    if (!monitor.showing) {
      return;
    }
    monitor.overlay.style.setProperty("display", "none", "important");
    monitor.showing = false;
  }

  function anyWeight(monitor) {
    return monitor.weights.some((weight) => weight > 0);
  }

  function spreadWeights(weights) {
    const spread = new Float32Array(cellCount);
    for (let row = 0; row < gridRows; row += 1) {
      for (let column = 0; column < gridColumns; column += 1) {
        let strongest = weights[row * gridColumns + column];
        for (let rowOffset = -1; rowOffset <= 1; rowOffset += 1) {
          for (let columnOffset = -1; columnOffset <= 1; columnOffset += 1) {
            const neighborRow = row + rowOffset;
            const neighborColumn = column + columnOffset;
            if (neighborRow >= 0 && neighborRow < gridRows && neighborColumn >= 0 && neighborColumn < gridColumns) {
              strongest = Math.max(strongest, weights[neighborRow * gridColumns + neighborColumn] * level().neighborShare);
            }
          }
        }
        spread[row * gridColumns + column] = strongest;
      }
    }
    return spread;
  }

  function drawSmoothedFrame(monitor, now) {
    if (!monitor.overlay || !monitor.showing) {
      return;
    }
    sizeOverlay(monitor);
    const video = monitor.video;
    const area = videoArea(monitor);
    const buffer = monitor.buffer.context;
    const elapsed = Math.min(Math.max(now - monitor.lastDraw, 1), 200);
    monitor.lastDraw = now;
    if (monitor.bufferFresh) {
      buffer.clearRect(0, 0, buffer.canvas.width, buffer.canvas.height);
      buffer.globalAlpha = 1;
      monitor.bufferFresh = false;
    } else {
      buffer.globalAlpha = 1 - Math.exp(-elapsed / level().smoothingTime);
    }
    buffer.drawImage(video, area.x, area.y, area.width, area.height);
    const pixels = monitor.maskPixels.data;
    const spread = spreadWeights(monitor.weights);
    for (let cell = 0; cell < cellCount; cell += 1) {
      pixels[cell * 4 + 3] = Math.round(spread[cell] * 255);
    }
    monitor.mask.context.putImageData(monitor.maskPixels, 0, 0);
    const blend = monitor.blend.context;
    blend.globalCompositeOperation = "copy";
    blend.drawImage(monitor.buffer.canvas, 0, 0);
    blend.globalCompositeOperation = "destination-in";
    blend.imageSmoothingEnabled = true;
    blend.drawImage(monitor.mask.canvas, area.x, area.y, area.width, area.height);
    blend.globalCompositeOperation = "source-over";
    const context = monitor.overlayContext;
    context.clearRect(0, 0, monitor.overlay.width, monitor.overlay.height);
    context.drawImage(video, area.x, area.y, area.width, area.height);
    context.drawImage(monitor.blend.canvas, 0, 0);
  }

  function announceSmoothing(monitor, reason, now) {
    if (now - monitor.lastNotice < noticeInterval) {
      return;
    }
    monitor.lastNotice = now;
    const reasonText = reason === "motion" ? "Открити са много бързи движения." : "Открити са бързи проблясъци.";
    showNotice(monitor, [reasonText, "Само това място във видеото се показва по-плавно, докато отминат."], [], 3500);
  }

  function pauseForSafety(monitor, reason) {
    monitor.video.pause();
    const reasonText = reason === "motion" ? "Открити са много бързи движения." : "Открити са бързи проблясъци.";
    showNotice(monitor, [reasonText, "Видеото е спряно, за да те предпази."], [
      {
        label: "Пусни изгладено",
        run: () => {
          monitor.userAccepted = true;
          monitor.video.setAttribute(allowPlayAttribute, "");
          monitor.video.play().catch(() => {});
        }
      },
      { label: "Остави спряно", secondary: true, run: () => {} }
    ], 0);
  }

  function updateWeights(monitor, now) {
    let reason = null;
    for (let cell = 0; cell < cellCount; cell += 1) {
      const state = monitor.cells[cell];
      const hot = cellIsHot(state);
      if (hot) {
        state.hotUntil = now + hotHoldTime;
        reason = reason === "flash" ? reason : hot;
      }
      if (now <= state.hotUntil) {
        monitor.weights[cell] = Math.min(1, monitor.weights[cell] + weightRise);
      } else {
        monitor.weights[cell] = Math.max(0, monitor.weights[cell] - weightFall);
      }
    }
    return reason;
  }

  function resetMonitor(monitor) {
    for (const state of monitor.cells) {
      Object.assign(state, { extreme: null, direction: 0, red: 0, transitions: [], motion: [], hotUntil: 0 });
    }
    monitor.weights.fill(0);
    monitor.previousLuminance = null;
    if (monitor.overlay) {
      hideOverlay(monitor);
    }
  }

  function markUnreadable(monitor) {
    if (monitor.unreadable) {
      return;
    }
    monitor.unreadable = true;
    removeOverlay(monitor);
    applyGentleFilter(monitor);
    showNotice(monitor, ["Това видео е защитено и AdaptiFlow не може да провери за проблясъци.", "Затова контрастът му е леко намален."], [], 7000);
  }

  function analyze(monitor, now) {
    const video = monitor.video;
    monitor.lastAnalysis = now;
    let frame = null;
    try {
      frame = readFrame(monitor);
    } catch {
      markUnreadable(monitor);
      return;
    }
    if (frame.brightest === 0 && video.currentTime > 0) {
      monitor.blackSince ??= now;
      if (now - monitor.blackSince > 2500) {
        markUnreadable(monitor);
        return;
      }
    } else {
      monitor.blackSince = null;
    }
    trackTransitions(monitor, frame, now);
    trackMotion(monitor, frame, now);
    const reason = updateWeights(monitor, now);
    if (!anyWeight(monitor)) {
      if (monitor.overlay) {
        hideOverlay(monitor);
      }
      return;
    }
    if (!createOverlay(monitor)) {
      return;
    }
    const startingEpisode = !monitor.showing;
    showOverlay(monitor);
    if (startingEpisode && reason) {
      if (currentOptions.reaction === "pause" && !monitor.userAccepted) {
        pauseForSafety(monitor, reason);
      } else {
        announceSmoothing(monitor, reason, now);
      }
    }
  }

  function handleFrame(monitor) {
    const video = monitor.video;
    const now = performance.now();
    if (monitor.unreadable || video.readyState < 2 || !video.isConnected) {
      return;
    }
    if (video.paused) {
      if (monitor.overlay) {
        hideOverlay(monitor);
      }
      return;
    }
    if (now - monitor.lastAnalysis >= minimumFrameGap) {
      analyze(monitor, now);
    }
    if (document.fullscreenElement === video && monitor.showing) {
      applyGentleFilter(monitor);
    } else if (!monitor.unreadable) {
      removeGentleFilter(monitor);
    }
    drawSmoothedFrame(monitor, now);
  }

  function scheduleAnalysis(monitor) {
    if (monitor.scheduled || !currentOptions) {
      return;
    }
    monitor.scheduled = true;
    const next = () => {
      monitor.scheduled = false;
      if (!currentOptions || !monitors.has(monitor.video)) {
        return;
      }
      handleFrame(monitor);
      if (!monitor.video.paused && !monitor.video.ended) {
        scheduleAnalysis(monitor);
      }
    };
    if (typeof monitor.video.requestVideoFrameCallback === "function") {
      monitor.video.requestVideoFrameCallback(next);
    } else {
      requestAnimationFrame(next);
    }
  }

  function watchVideo(video) {
    if (monitors.has(video) || AdaptiFlow.isInsideInterface(video)) {
      return;
    }
    const monitor = {
      video,
      sampler: createSampler(),
      cells: Array.from({ length: cellCount }, () => ({ extreme: null, direction: 0, red: 0, transitions: [], motion: [], hotUntil: 0 })),
      weights: new Float32Array(cellCount),
      previousLuminance: null,
      lastAnalysis: 0,
      lastDraw: 0,
      lastNotice: -Infinity,
      filtered: false,
      unreadable: false,
      userAccepted: false,
      overlay: null,
      showing: false,
      bufferFresh: true,
      notice: null,
      blackSince: null,
      scheduled: false
    };
    monitor.handlePlay = () => scheduleAnalysis(monitor);
    monitor.handlePause = () => {
      video.removeAttribute(allowPlayAttribute);
      if (monitor.overlay) {
        hideOverlay(monitor);
      }
    };
    monitor.handleJump = () => resetMonitor(monitor);
    video.addEventListener("play", monitor.handlePlay);
    video.addEventListener("playing", monitor.handlePlay);
    video.addEventListener("pause", monitor.handlePause);
    video.addEventListener("seeked", monitor.handleJump);
    video.addEventListener("emptied", monitor.handleJump);
    monitors.set(video, monitor);
    if (!video.paused) {
      scheduleAnalysis(monitor);
    }
  }

  function forgetVideo(monitor) {
    monitor.video.removeEventListener("play", monitor.handlePlay);
    monitor.video.removeEventListener("playing", monitor.handlePlay);
    monitor.video.removeEventListener("pause", monitor.handlePause);
    monitor.video.removeEventListener("seeked", monitor.handleJump);
    monitor.video.removeEventListener("emptied", monitor.handleJump);
    monitor.video.removeAttribute(allowPlayAttribute);
    removeOverlay(monitor);
    removeGentleFilter(monitor);
    removeNotice(monitor);
    monitors.delete(monitor.video);
  }

  function scanForVideos() {
    for (const video of document.querySelectorAll("video")) {
      watchVideo(video);
    }
    for (const monitor of [...monitors.values()]) {
      if (!monitor.video.isConnected) {
        forgetVideo(monitor);
      }
    }
  }

  AdaptiFlow.flashGuard = { resumePausedVideo };

  AdaptiFlow.modules.videoFlashGuard = {
    apply(options) {
      currentOptions = options;
      scanForVideos();
      if (!mutationObserver) {
        mutationObserver = new MutationObserver(() => {
          if (scanPending) {
            return;
          }
          scanPending = true;
          setTimeout(() => {
            scanPending = false;
            if (currentOptions) {
              scanForVideos();
            }
          }, 300);
        });
        mutationObserver.observe(document.documentElement, { childList: true, subtree: true });
        scanTimer = setInterval(scanForVideos, 2000);
      }
      for (const monitor of monitors.values()) {
        if (!monitor.video.paused) {
          scheduleAnalysis(monitor);
        }
      }
    },

    stop() {
      currentOptions = null;
      mutationObserver?.disconnect();
      mutationObserver = null;
      clearInterval(scanTimer);
      scanTimer = null;
      for (const monitor of [...monitors.values()]) {
        forgetVideo(monitor);
      }
    }
  };
})();

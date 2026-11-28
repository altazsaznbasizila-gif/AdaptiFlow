(() => {
  const AdaptiFlow = globalThis.AdaptiFlow;
  const highlightName = "adaptiflow-speaking";

  const controlsCss = `
:host {
  position: fixed !important;
  right: 20px !important;
  bottom: 20px !important;
  z-index: 2147483647 !important;
}

.controls {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
}

.status {
  margin: 0 6px 0 0;
  font-weight: 700;
}`;

  let queue = [];
  let position = 0;
  let status = "idle";
  let requestIdentifier = 0;
  let controlsLayer = null;
  let consecutiveErrors = 0;
  let sentenceFinishedWhilePaused = false;
  let problemMessage = "";

  function setSpeakingHighlight(range) {
    if (!globalThis.CSS?.highlights) {
      return;
    }
    if (range) {
      CSS.highlights.set(highlightName, new Highlight(range));
    } else {
      CSS.highlights.delete(highlightName);
    }
  }

  function renderControls() {
    if (status === "idle" && !problemMessage) {
      controlsLayer?.host.remove();
      controlsLayer = null;
      return;
    }
    if (!controlsLayer || !controlsLayer.host.isConnected) {
      controlsLayer = AdaptiFlow.createInterfaceLayer("read-aloud-controls", controlsCss);
      const panel = document.createElement("div");
      panel.className = "panel controls";
      panel.setAttribute("role", "region");
      panel.setAttribute("aria-label", "Четене на глас");
      panel.innerHTML = '<p class="status"></p><button type="button" class="pause-button"></button><button type="button" class="secondary stop-button">Спри</button>';
      panel.querySelector(".pause-button").addEventListener("click", () => handleAction("toggle"));
      panel.querySelector(".stop-button").addEventListener("click", () => handleAction("stop"));
      controlsLayer.shadowRoot.append(panel);
    }
    const root = controlsLayer.shadowRoot;
    const statusTexts = { paused: "На пауза", speaking: `Чете ${position + 1} от ${queue.length}`, idle: problemMessage };
    root.querySelector(".status").textContent = statusTexts[status];
    root.querySelector(".pause-button").textContent = status === "paused" ? "Продължи" : "Пауза";
    root.querySelector(".pause-button").hidden = status === "idle";
    root.querySelector(".stop-button").textContent = status === "idle" ? "Затвори" : "Спри";
  }

  function currentRate() {
    return (AdaptiFlow.currentFeatures?.readAloud?.rate ?? 100) / 100;
  }

  function speakCurrent() {
    const item = queue[position];
    if (!item) {
      finish();
      return;
    }
    requestIdentifier += 1;
    if (item.range) {
      setSpeakingHighlight(item.range);
      AdaptiFlow.scrollRangeIntoView(item.range);
    }
    renderControls();
    chrome.runtime.sendMessage({
      type: "speak",
      text: item.text,
      language: AdaptiFlow.speechLanguage(),
      rate: currentRate(),
      requestIdentifier
    });
  }

  function reportProblem(message) {
    finish();
    problemMessage = message;
    renderControls();
    setTimeout(() => {
      if (problemMessage === message && status === "idle") {
        problemMessage = "";
        renderControls();
      }
    }, 8000);
  }

  function finish() {
    status = "idle";
    queue = [];
    position = 0;
    setSpeakingHighlight(null);
    renderControls();
  }

  function firstVisibleIndex(items) {
    const index = items.findIndex((item) => {
      const rectangle = item.range?.getBoundingClientRect();
      return rectangle && rectangle.bottom > 0 && rectangle.top < window.innerHeight;
    });
    return Math.max(index, 0);
  }

  function pageItems() {
    const blocks = AdaptiFlow.getTextBlocks(AdaptiFlow.findMainContent() ?? document.body);
    return blocks.flatMap((block) => AdaptiFlow.getSentenceRanges(block))
      .map((range) => ({ range, text: range.toString().replace(/\s+/g, " ").trim() }))
      .filter((item) => item.text.length > 0);
  }

  function startWith(items, fromVisible) {
    chrome.runtime.sendMessage({ type: "speechControl", action: "stop" });
    queue = items;
    problemMessage = "";
    sentenceFinishedWhilePaused = false;
    consecutiveErrors = 0;
    if (queue.length === 0) {
      reportProblem("На тази страница няма текст за четене.");
      return;
    }
    position = fromVisible ? firstVisibleIndex(queue) : 0;
    status = "speaking";
    speakCurrent();
  }

  function handleAction(action) {
    if (action === "start" || (action === "toggle" && status === "idle")) {
      startWith(pageItems(), true);
    } else if (action === "pause" || (action === "toggle" && status === "speaking")) {
      status = "paused";
      chrome.runtime.sendMessage({ type: "speechControl", action: "pause" });
      renderControls();
    } else if (action === "resume" || (action === "toggle" && status === "paused")) {
      status = "speaking";
      if (sentenceFinishedWhilePaused) {
        sentenceFinishedWhilePaused = false;
        speakCurrent();
      } else {
        chrome.runtime.sendMessage({ type: "speechControl", action: "resume" });
        renderControls();
      }
    } else if (action === "stop") {
      requestIdentifier += 1;
      problemMessage = "";
      chrome.runtime.sendMessage({ type: "speechControl", action: "stop" });
      finish();
    }
  }

  function handleSpeechEvent(message) {
    if (message.requestIdentifier !== requestIdentifier || status === "idle") {
      return;
    }
    if (message.eventType === "end") {
      consecutiveErrors = 0;
      position += 1;
      if (status === "paused") {
        sentenceFinishedWhilePaused = true;
        return;
      }
      speakCurrent();
    } else if (message.eventType === "error") {
      consecutiveErrors += 1;
      AdaptiFlowLog.warning("Speech failed for:", queue[position]?.text);
      if (consecutiveErrors >= 2) {
        reportProblem("Няма глас за четене. Добави български глас в настройките за говор на компютъра.");
        return;
      }
      position += 1;
      speakCurrent();
    }
  }

  AdaptiFlow.readAloud = {
    handleAction,
    handleSpeechEvent,
    speakTexts(texts) {
      startWith(texts.map((text) => ({ range: null, text })), false);
    },
    getStatus() {
      return { status, position, total: queue.length };
    }
  };
})();

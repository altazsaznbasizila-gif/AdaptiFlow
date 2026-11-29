(() => {
  const AdaptiFlow = globalThis.AdaptiFlow;
  const clickableSelector = "a[href], button, input:not([type='hidden']), select, textarea, summary, label[for], [role='button'], [role='link'], [role='checkbox'], [role='radio'], [role='tab'], [role='menuitem'], [role='option'], [role='switch'], [tabindex]:not([tabindex='-1']), [contenteditable=''], [contenteditable='true']";
  const focusableSelector = "a[href], button, input:not([type='hidden']), select, textarea, summary, [role='button'], [role='link'], [role='checkbox'], [role='radio'], [role='tab'], [role='menuitem'], [role='switch'], [tabindex]:not([tabindex='-1']), [contenteditable=''], [contenteditable='true']";
  const typingSelector = "input:not([type='checkbox']):not([type='radio']):not([type='button']):not([type='submit']):not([type='reset']):not([type='range']), textarea, select, [contenteditable=''], [contenteditable='true']";
  const rolesNeedingFocus = "[role='button'], [role='link'], [role='tab'], [role='checkbox'], [role='menuitem'], [role='switch']";
  const maximumHints = 250;

  const hintsCss = `
:host {
  position: fixed !important;
  inset: 0 !important;
  pointer-events: none !important;
  z-index: 2147483647 !important;
}

.hint {
  position: absolute;
  padding: 1px 6px;
  font: 700 14px/1.3 "Segoe UI", system-ui, Arial, sans-serif;
  color: #1b1a17;
  background: #ffbf47;
  border: 2px solid #1b1a17;
  border-radius: 4px;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
}

.hint.dimmed {
  opacity: 0.25;
}`;

  const toastCss = `
:host {
  position: fixed !important;
  left: 20px !important;
  bottom: 20px !important;
  z-index: 2147483647 !important;
}

.toast {
  max-width: 360px;
  padding: 12px 14px;
}

.toast ul {
  margin: 8px 0 0;
  padding-left: 18px;
}`;

  const panelCss = `
:host {
  position: fixed !important;
  left: 16px !important;
  bottom: 16px !important;
  z-index: 2147483646 !important;
}

.motor-panel {
  width: 300px;
  padding: 12px;
}

.motor-panel h2 {
  margin: 0 0 8px;
  font-size: 16px;
}

.grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.grid button {
  min-height: var(--target-size, 48px);
}

.wide {
  grid-column: 1 / -1;
}

.listening {
  background: #a8380b;
  border-color: #a8380b;
}

.status {
  min-height: 1.5em;
  margin: 10px 0 8px;
  font-size: 14px;
  font-weight: 600;
}

.status ul {
  margin: 6px 0 0;
  padding-left: 18px;
  font-weight: 400;
}

.collapsed {
  min-height: var(--target-size, 48px);
}

.collapsed-panel {
  font-family: "Segoe UI", system-ui, Roboto, Arial, sans-serif;
  font-size: 15px;
  line-height: 1.5;
  color: #1b1a17;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  max-width: 300px;
  background: transparent;
  border: 0;
  box-shadow: none;
}

.collapsed-panel .status {
  margin: 0;
  padding: 8px 10px;
  background: #f4efe6;
  border: 2px solid #1b1a17;
  box-shadow: 0 8px 24px rgba(27, 26, 23, 0.25);
}

.collapsed-panel .status:empty {
  display: none;
}`;

  const texts = {
    bg: {
      selected: "Избрано: {0}",
      nothingToClick: "Няма елементи за натискане на екрана.",
      hintsShown: "Номерата са показани ({0}). Напиши или кажи номер.",
      noSuchNumber: "Няма номер {0}.",
      sayNumberNow: "Номерата са показани ({0}). Кажи „кликни“ и номера, например „кликни 3“.",
      nothingNamed: "Не намерих „{0}“ на екрана. Кажи „номера“ и после номер.",
      nothingToSelect: "Няма елементи за избиране.",
      selectFirst: "Първо избери елемент със „Следващ“ или с номер.",
      movedToContent: "Отиде на основното съдържание.",
      popupClosed: "Прозорецът е затворен.",
      popupNotFound: "Не намерих прозорец, който може да се затвори безопасно.",
      searchingGoogle: "Търся в Google: {0}",
      searching: "Търся: {0}",
      opening: "Отварям {0}.",
      openingTab: "Отварям нов раздел.",
      enableMotor: "Включи „Двигателни затруднения“ в менюто на AdaptiFlow.",
      panelName: "Панел за управление на AdaptiFlow",
      heading: "Управление",
      up: "Нагоре",
      down: "Надолу",
      previous: "Предишен елемент",
      next: "Следващ елемент",
      press: "Натисни избрания",
      numbers: "Номера",
      toContent: "Към съдържанието",
      closePopup: "Затвори прозорец",
      back: "Назад",
      forward: "Напред",
      microphoneOn: "Включи микрофона",
      microphoneOff: "Изключи микрофона",
      voiceHelp: "Гласови команди",
      hidePanel: "Скрий панела",
      showPanel: "Панел за управление"
    },
    en: {
      selected: "Selected: {0}",
      nothingToClick: "There is nothing to click on the screen.",
      hintsShown: "Numbers are shown ({0}). Type or say a number.",
      noSuchNumber: "There is no number {0}.",
      sayNumberNow: "Numbers are shown ({0}). Say “click” and the number, for example “click 3”.",
      nothingNamed: "I could not find “{0}” on the screen. Say “numbers” and then a number.",
      nothingToSelect: "There is nothing to select.",
      selectFirst: "First select something with “next” or a number.",
      movedToContent: "Moved to the main content.",
      popupClosed: "The pop-up was closed.",
      popupNotFound: "I could not find a pop-up that is safe to close.",
      searchingGoogle: "Searching Google for: {0}",
      searching: "Searching for: {0}",
      opening: "Opening {0}.",
      openingTab: "Opening a new tab.",
      enableMotor: "Turn on “Двигателни затруднения” (motor difficulties) in the AdaptiFlow menu.",
      panelName: "AdaptiFlow control panel",
      heading: "Controls",
      up: "Up",
      down: "Down",
      previous: "Previous item",
      next: "Next item",
      press: "Press selected",
      numbers: "Numbers",
      toContent: "Go to content",
      closePopup: "Close pop-up",
      back: "Back",
      forward: "Forward",
      microphoneOn: "Turn on microphone",
      microphoneOff: "Turn off microphone",
      voiceHelp: "Voice commands",
      hidePanel: "Hide panel",
      showPanel: "Control panel"
    }
  };

  function language() {
    return AdaptiFlow.currentFeatures?.motorAssist?.voiceLanguage === "en" ? "en" : "bg";
  }

  function text(key, ...values) {
    const template = texts[language()][key] ?? texts.bg[key] ?? key;
    return template.replace(/\{(\d+)\}/g, (match, index) => String(values[Number(index)] ?? ""));
  }

  let hintsLayer = null;
  let hintTargets = [];
  let recentTargets = [];
  let recentTargetsTime = 0;
  let hintScrollStart = 0;
  const recentTargetsLifetime = 60000;
  let typedNumber = "";
  let panelLayer = null;
  let panelOptions = null;
  let panelCollapsed = false;
  let toastLayer = null;
  let toastTimer = null;
  let lastPageFocus = null;
  const addedTabIndexes = new Set();

  document.addEventListener("focusin", (event) => {
    const target = event.composedPath()[0];
    if (target instanceof Element && !AdaptiFlow.isInsideInterface(target)) {
      lastPageFocus = target;
    }
  }, true);

  function showToast(content) {
    clearTimeout(toastTimer);
    if (!toastLayer || !toastLayer.host.isConnected) {
      toastLayer = AdaptiFlow.createInterfaceLayer("motor-toast", toastCss);
      const panel = document.createElement("div");
      panel.className = "panel toast";
      panel.setAttribute("role", "status");
      toastLayer.root.append(panel);
    }
    const panel = toastLayer.root.querySelector(".toast");
    panel.replaceChildren(content);
    toastTimer = setTimeout(() => {
      toastLayer?.host.remove();
      toastLayer = null;
    }, 6000);
  }

  function announce(message, extraContent = null) {
    const content = document.createElement("div");
    content.textContent = message;
    if (extraContent) {
      content.append(extraContent);
    }
    const status = panelLayer?.host.isConnected ? panelLayer.root.querySelector(".status") : null;
    if (status) {
      status.replaceChildren(content);
    } else {
      showToast(content);
    }
  }

  function describe(element) {
    const label = element.getAttribute("aria-label") || element.innerText || element.getAttribute("title") || element.getAttribute("alt") || element.getAttribute("placeholder") || element.value || element.localName;
    return String(label).replace(/\s+/g, " ").trim().slice(0, 60);
  }

  function isUsable(element) {
    if (AdaptiFlow.isInsideInterface(element) || element.matches(":disabled") || element.getClientRects().length === 0) {
      return false;
    }
    const style = getComputedStyle(element);
    return style.visibility !== "hidden" && style.opacity !== "0";
  }

  function isInViewport(element) {
    const rectangle = element.getBoundingClientRect();
    return rectangle.width >= 2 && rectangle.height >= 2 && rectangle.bottom > 0 && rectangle.right > 0 && rectangle.top < window.innerHeight && rectangle.left < window.innerWidth;
  }

  function isReachable(element) {
    const rectangle = element.getBoundingClientRect();
    const horizontal = Math.min(Math.max(rectangle.left + rectangle.width / 2, 0), window.innerWidth - 1);
    const vertical = Math.min(Math.max(rectangle.top + Math.min(rectangle.height / 2, 12), 0), window.innerHeight - 1);
    const topElement = document.elementFromPoint(horizontal, vertical);
    return !topElement || element.contains(topElement) || topElement.contains(element) || AdaptiFlow.isInsideInterface(topElement);
  }

  function activateElement(element) {
    element.focus({ preventScroll: true });
    if (!element.matches(typingSelector)) {
      element.click();
    }
    announce(text("selected", describe(element)));
  }

  function interfaceHintTargets() {
    return [...(AdaptiFlow.interfaceTargets ?? [])].filter((element) => element.isConnected && element.getClientRects().length > 0 && isInViewport(element));
  }

  function collectHintTargets() {
    const ownButtons = interfaceHintTargets();
    const candidates = [...document.querySelectorAll(clickableSelector)].filter((element) => isUsable(element) && isInViewport(element) && isReachable(element));
    const candidateSet = new Set(candidates);
    const pageTargets = candidates.filter((element) => {
      for (let ancestor = element.parentElement; ancestor; ancestor = ancestor.parentElement) {
        if (candidateSet.has(ancestor)) {
          return false;
        }
      }
      return true;
    }).slice(0, maximumHints - ownButtons.length);
    return [...ownButtons, ...pageTargets];
  }

  function updateHintFilter() {
    if (!hintsLayer) {
      return;
    }
    for (const label of hintsLayer.root.querySelectorAll(".hint")) {
      label.classList.toggle("dimmed", typedNumber !== "" && !label.textContent.startsWith(typedNumber));
    }
  }

  function hideHints() {
    hintsLayer?.host.remove();
    hintsLayer = null;
    hintTargets = [];
    typedNumber = "";
    window.removeEventListener("keydown", handleHintKey, true);
    window.removeEventListener("scroll", hideHintsAfterPageScroll);
  }

  function hideHintsAfterPageScroll() {
    if (Math.abs(window.scrollY - hintScrollStart) > 40) {
      hideHints();
    }
  }

  function showHints(options = {}) {
    hideHints();
    hintTargets = collectHintTargets();
    if (hintTargets.length === 0) {
      announce(text("nothingToClick"));
      return;
    }
    hintsLayer = AdaptiFlow.createInterfaceLayer("number-hints", hintsCss);
    hintTargets.forEach((element, index) => {
      const rectangle = element.getBoundingClientRect();
      const label = document.createElement("span");
      label.className = "hint";
      label.textContent = String(index + 1);
      label.style.left = `${Math.max(Math.min(rectangle.left, window.innerWidth - 40), 0)}px`;
      label.style.top = `${Math.max(Math.min(rectangle.top - 4, window.innerHeight - 24), 0)}px`;
      hintsLayer.root.append(label);
    });
    recentTargets = hintTargets;
    recentTargetsTime = Date.now();
    hintScrollStart = window.scrollY;
    window.addEventListener("keydown", handleHintKey, true);
    window.addEventListener("scroll", hideHintsAfterPageScroll, { passive: true });
    announce(text(options.spoken ? "sayNumberNow" : "hintsShown", hintTargets.length));
  }

  function rememberedTarget(number) {
    if (hintTargets.length) {
      return hintTargets[number - 1];
    }
    const target = recentTargets[number - 1];
    if (target && Date.now() - recentTargetsTime < recentTargetsLifetime && target.isConnected && (AdaptiFlow.interfaceTargets?.has(target) || isUsable(target))) {
      return target;
    }
    return null;
  }

  function hasNumberTargets() {
    return hintTargets.length > 0 || (Date.now() - recentTargetsTime < recentTargetsLifetime && recentTargets.some((target) => target.isConnected));
  }

  function simplifyLabel(value) {
    return value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  }

  function clickByName(name) {
    const wanted = simplifyLabel(name);
    if (!wanted) {
      return false;
    }
    let best = null;
    for (const element of document.querySelectorAll(clickableSelector)) {
      if (!isUsable(element) || !isInViewport(element)) {
        continue;
      }
      const label = simplifyLabel(describe(element));
      let score = 0;
      if (label === wanted) {
        score = 3;
      } else if (label.startsWith(`${wanted} `) || label.startsWith(wanted)) {
        score = 2;
      } else if (` ${label} `.includes(` ${wanted} `)) {
        score = 1;
      }
      if (score > (best?.score ?? 0)) {
        best = { element, score };
      }
    }
    if (!best) {
      announce(text("nothingNamed", name));
      return false;
    }
    hideHints();
    activateElement(best.element);
    return true;
  }

  function pressOrShowNumbers() {
    if (lastPageFocus?.isConnected && lastPageFocus !== document.body && isUsable(lastPageFocus)) {
      activateElement(lastPageFocus);
      return;
    }
    showHints({ spoken: true });
  }

  function activateHint(number) {
    const target = rememberedTarget(number);
    if (!target) {
      announce(text("noSuchNumber", number));
      return;
    }
    hideHints();
    activateElement(target);
  }

  function handleHintKey(event) {
    if (!hintsLayer) {
      return;
    }
    let handled = true;
    if (/^[0-9]$/.test(event.key)) {
      typedNumber += event.key;
      updateHintFilter();
      const number = Number(typedNumber);
      const longerExists = hintTargets.some((element, index) => {
        const label = String(index + 1);
        return label.length > typedNumber.length && label.startsWith(typedNumber);
      });
      if (!longerExists) {
        activateHint(number);
      }
    } else if (event.key === "Enter" && typedNumber) {
      activateHint(Number(typedNumber));
    } else if (event.key === "Backspace") {
      typedNumber = typedNumber.slice(0, -1);
      updateHintFilter();
    } else if (event.key === "Escape") {
      hideHints();
    } else {
      handled = false;
    }
    if (handled) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }

  function focusableElements() {
    return [...document.querySelectorAll(focusableSelector)].filter(isUsable);
  }

  function moveFocus(step) {
    const elements = focusableElements();
    if (elements.length === 0) {
      announce(text("nothingToSelect"));
      return;
    }
    const current = lastPageFocus && lastPageFocus.isConnected ? lastPageFocus : null;
    let index = current ? elements.indexOf(current) : -1;
    if (index === -1) {
      index = elements.findIndex(isInViewport) - (step > 0 ? 1 : 0);
    }
    const next = elements[(index + step + elements.length) % elements.length];
    next.focus({ preventScroll: true });
    next.scrollIntoView({ block: "center" });
    lastPageFocus = next;
    announce(text("selected", describe(next)));
  }

  function pressFocused() {
    if (!lastPageFocus || !lastPageFocus.isConnected) {
      announce(text("selectFirst"));
      return;
    }
    activateElement(lastPageFocus);
  }

  function jumpToContent() {
    const mainContent = AdaptiFlow.findMainContent() ?? document.querySelector("main, [role='main']") ?? document.body;
    const target = mainContent.querySelector("h1, h2") ?? mainContent;
    if (!target.hasAttribute("tabindex") && !target.matches(focusableSelector)) {
      target.setAttribute("tabindex", "-1");
    }
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "start" });
    lastPageFocus = target;
    announce(text("movedToContent"));
  }

  function canScroll(element) {
    const style = getComputedStyle(element);
    return /(auto|scroll|overlay)/.test(style.overflowY) && element.scrollHeight > element.clientHeight + 20;
  }

  function pageCanScroll() {
    const root = document.scrollingElement ?? document.documentElement;
    const rootStyle = getComputedStyle(document.documentElement);
    const bodyStyle = getComputedStyle(document.body);
    return root.scrollHeight > window.innerHeight + 20 && rootStyle.overflowY !== "hidden" && bodyStyle.overflowY !== "hidden";
  }

  function findScroller() {
    if (pageCanScroll()) {
      return null;
    }
    const centerElement = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
    for (let element = centerElement; element && element !== document.body; element = element.parentElement) {
      if (!AdaptiFlow.isInsideInterface(element) && canScroll(element)) {
        return element;
      }
    }
    let largest = null;
    let largestArea = 0;
    for (const element of document.querySelectorAll("body *")) {
      if (element.clientHeight < 150 || AdaptiFlow.isInsideInterface(element) || !canScroll(element)) {
        continue;
      }
      const area = element.clientWidth * element.clientHeight;
      if (area > largestArea) {
        largest = element;
        largestArea = area;
      }
    }
    return largest;
  }

  function scrollPage(direction) {
    const scroller = findScroller();
    if (scroller) {
      scroller.scrollBy({ top: direction * scroller.clientHeight * 0.8, behavior: "auto" });
    } else {
      window.scrollBy({ top: direction * window.innerHeight * 0.8, behavior: "auto" });
    }
  }

  function scrollToEdge(toEnd) {
    const scroller = findScroller();
    if (scroller) {
      scroller.scrollTo({ top: toEnd ? scroller.scrollHeight : 0, behavior: "auto" });
    } else {
      window.scrollTo({ top: toEnd ? document.documentElement.scrollHeight : 0, behavior: "auto" });
    }
  }

  function closeDialogs() {
    if (hintsLayer) {
      hideHints();
      return;
    }
    const dialogSelector = "dialog[open], [role='dialog'], [role='alertdialog'], [aria-modal='true'], [class*='modal' i], [class*='popup' i], [class*='overlay' i], [class*='cookie' i], [id*='cookie' i], [class*='consent' i]";
    const closeSelector = "[aria-label*='close' i], [aria-label*='затвори' i], [title*='close' i], [title*='затвори' i], [class*='close' i], [data-dismiss], [data-testid*='close' i]";
    const rejectPattern = /^(×|x|✕|✖|close|затвори|закрий|reject all|reject|decline|no thanks|откажи|откажи всички|отказвам|не, благодаря)$/i;
    const acceptPattern = /(accept|agree|allow|приемам|съгласен|разреш)/i;
    const dialogs = [...document.querySelectorAll(dialogSelector)].filter((element) => {
      if (!isUsable(element)) {
        return false;
      }
      const position = getComputedStyle(element).position;
      return element.localName === "dialog" || position === "fixed" || position === "sticky" || element.matches("[aria-modal='true'], [role='dialog'], [role='alertdialog']");
    });
    for (const dialog of dialogs.reverse()) {
      const buttons = [...dialog.querySelectorAll("button, [role='button'], a")].filter(isUsable);
      const closeButton = [...dialog.querySelectorAll(closeSelector)].find((element) => isUsable(element) && !acceptPattern.test(describe(element))) ??
        buttons.find((element) => rejectPattern.test(describe(element)));
      if (closeButton) {
        closeButton.click();
        announce(text("popupClosed"));
        return;
      }
      if (dialog.localName === "dialog") {
        dialog.close();
        announce(text("popupClosed"));
        return;
      }
    }
    (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
    announce(text("popupNotFound"));
  }

  const searchFieldSelector = [
    "textarea[name='q']",
    "input[name='q']",
    "input[type='search']",
    "[role='searchbox']",
    "input[name='search_query']",
    "input[name='search']",
    "input[name='query']",
    "[role='search'] input:not([type='hidden'])",
    "[role='search'] textarea",
    "form[action*='search' i] input[type='text']",
    "form[action*='search' i] textarea",
    "input[aria-label*='search' i]",
    "input[aria-label*='търс' i]",
    "textarea[aria-label*='search' i]",
    "textarea[aria-label*='търс' i]",
    "[role='combobox'][contenteditable='true']"
  ].join(", ");
  const startPageUrl = "https://www.google.com/";

  const knownSites = [
    { names: ["youtube", "you tube", "ютюб", "ютуб", "юту"], url: "https://www.youtube.com/" },
    { names: ["google", "гугъл", "гугл", "гугал", "търсачката"], url: "https://www.google.com/" },
    { names: ["уикипедия", "wikipedia", "википедия"], url: "https://bg.wikipedia.org/" },
    { names: ["english wikipedia", "английската уикипедия"], url: "https://en.wikipedia.org/" },
    { names: ["facebook", "фейсбук", "face book"], url: "https://www.facebook.com/" },
    { names: ["gmail", "джимейл", "поща", "пощата", "имейл", "имейла", "email", "mail"], url: "https://mail.google.com/" },
    { names: ["bbc", "би би си", "бибиси"], url: "https://www.bbc.com/" },
    { names: ["instagram", "инстаграм"], url: "https://www.instagram.com/" },
    { names: ["карти", "картите", "google maps", "гугъл карти", "maps"], url: "https://www.google.com/maps" },
    { names: ["новини", "новините", "news", "google news"], url: "https://news.google.com/" }
  ];

  function navigateTo(url) {
    window.location.assign(url);
  }

  function searchOnGoogle(query) {
    announce(text("searchingGoogle", query));
    navigateTo(`https://www.google.com/search?q=${encodeURIComponent(query)}`);
  }

  function setFieldValue(field, value) {
    if (field.isContentEditable) {
      field.textContent = value;
    } else {
      const prototype = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(prototype, "value").set.call(field, value);
    }
    field.dispatchEvent(new Event("input", { bubbles: true }));
    field.dispatchEvent(new Event("change", { bubbles: true }));
  }

  const textFieldSelector = "textarea, input:not([type]), input[type='text'], input[type='search'], input[type='email'], input[type='url'], input[type='tel'], [contenteditable='true'], [role='textbox'], [role='searchbox'], [role='combobox'][contenteditable='true']";
  let lastTextField = null;

  document.addEventListener("focusin", (event) => {
    if (event.target instanceof Element && event.target.matches(textFieldSelector)) {
      lastTextField = event.target;
    }
  }, true);

  function currentTextField() {
    const active = document.activeElement;
    if (active instanceof Element && active.matches(textFieldSelector) && !active.matches(":disabled, [readonly]")) {
      return active;
    }
    if (lastTextField?.isConnected && isUsable(lastTextField)) {
      return lastTextField;
    }
    return null;
  }

  function typeText(value, replace = false) {
    const field = currentTextField();
    if (!field) {
      return false;
    }
    field.focus();
    const existing = field.isContentEditable ? field.textContent : field.value;
    const separator = existing && !/\s$/.test(existing) ? " " : "";
    setFieldValue(field, replace ? value : `${existing}${separator}${value}`);
    return true;
  }

  function submitFieldElement(field) {
    const form = field.closest("form");
    if (form) {
      form.requestSubmit ? form.requestSubmit() : form.submit();
    } else {
      for (const type of ["keydown", "keypress", "keyup"]) {
        field.dispatchEvent(new KeyboardEvent(type, { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true }));
      }
    }
  }

  function submitField() {
    const field = currentTextField();
    if (!field) {
      return false;
    }
    submitFieldElement(field);
    return true;
  }

  function searchFor(query) {
    const field = [...document.querySelectorAll(searchFieldSelector)].find((element) => isUsable(element) && !element.matches(":disabled, [readonly]"));
    if (!field) {
      searchOnGoogle(query);
      return;
    }
    field.focus();
    setFieldValue(field, query);
    submitFieldElement(field);
    announce(text("searching", query));
  }

  function openSite(spokenName) {
    const name = spokenName.replace(/\s*(?:точка|dot)\s*/g, ".").replace(/\s*\.\s*/g, ".").trim();
    const compactName = name.replace(/[\s.-]/g, "");
    const site = knownSites.find((candidate) => candidate.names.some((siteName) => siteName.replace(/[\s.-]/g, "") === compactName));
    if (site) {
      announce(text("opening", name));
      navigateTo(site.url);
      return;
    }
    const latinName = name.replace(/\s+/g, "").replace(/ком$/, "com").replace(/бг$/, "bg").replace(/орг$/, "org").replace(/нет$/, "net");
    if (/^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(latinName)) {
      announce(text("opening", latinName));
      navigateTo(`https://${latinName}`);
      return;
    }
    searchOnGoogle(name);
  }

  function openNewTab() {
    announce(text("openingTab"));
    chrome.runtime.sendMessage({ type: "openVoiceTab" }).catch(() => {});
  }

  function renderMicrophoneState(isListening) {
    const microphoneButton = panelLayer?.root.querySelector(".microphone");
    if (microphoneButton) {
      microphoneButton.textContent = isListening ? text("microphoneOff") : text("microphoneOn");
      microphoneButton.classList.toggle("listening", isListening);
      microphoneButton.setAttribute("aria-pressed", String(isListening));
    }
  }

  function addButton(container, label, action, className = "") {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    if (className) {
      button.className = className;
    }
    button.addEventListener("click", action);
    container.append(button);
    return button;
  }

  function renderPanel() {
    panelLayer?.host.remove();
    panelLayer = AdaptiFlow.createInterfaceLayer("motor-panel", panelCss);
    panelLayer.host.style.setProperty("--target-size", `${panelOptions.targetSize}px`);
    const panel = document.createElement("section");
    panel.className = "panel motor-panel";
    panel.setAttribute("aria-label", text("panelName"));
    panel.lang = language();
    if (panelCollapsed) {
      panel.className = "collapsed-panel";
      const collapsedStatus = document.createElement("div");
      collapsedStatus.className = "status";
      collapsedStatus.setAttribute("role", "status");
      collapsedStatus.setAttribute("aria-live", "polite");
      panel.append(collapsedStatus);
      addButton(panel, text("showPanel"), () => {
        panelCollapsed = false;
        renderPanel();
      }, "collapsed");
      panelLayer.root.append(panel);
      return;
    }
    const heading = document.createElement("h2");
    heading.textContent = text("heading");
    const grid = document.createElement("div");
    grid.className = "grid";
    addButton(grid, text("up"), () => scrollPage(-1));
    addButton(grid, text("down"), () => scrollPage(1));
    addButton(grid, text("previous"), () => moveFocus(-1));
    addButton(grid, text("next"), () => moveFocus(1));
    addButton(grid, text("press"), () => pressFocused());
    addButton(grid, text("numbers"), () => (hintsLayer ? hideHints() : showHints()));
    addButton(grid, text("toContent"), () => jumpToContent());
    addButton(grid, text("closePopup"), () => closeDialogs());
    addButton(grid, text("back"), () => history.back(), "secondary");
    addButton(grid, text("forward"), () => history.forward(), "secondary");
    if (panelOptions.voice) {
      addButton(grid, text("microphoneOn"), () => AdaptiFlow.voice.toggleListening(), "wide microphone");
      addButton(grid, text("voiceHelp"), () => AdaptiFlow.voice.showHelp(), "wide secondary");
    }
    const status = document.createElement("div");
    status.className = "status";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    const hideButton = document.createElement("button");
    hideButton.type = "button";
    hideButton.className = "secondary wide";
    hideButton.textContent = text("hidePanel");
    hideButton.addEventListener("click", () => {
      panelCollapsed = true;
      renderPanel();
    });
    panel.append(heading, grid, status, hideButton);
    panelLayer.root.append(panel);
    renderMicrophoneState(AdaptiFlow.voice?.isListening() ?? false);
  }

  function handleKeyboardShortcut(event) {
    if (event.altKey && event.shiftKey && !event.ctrlKey && !event.metaKey && (event.code === "KeyM" || event.key.toLowerCase() === "m")) {
      event.preventDefault();
      jumpToContent();
    }
  }

  AdaptiFlow.modules.keyboardHelp = {
    apply() {
      for (const element of document.querySelectorAll(rolesNeedingFocus)) {
        if (!element.hasAttribute("tabindex") && !AdaptiFlow.isInsideInterface(element)) {
          element.setAttribute("tabindex", "0");
          addedTabIndexes.add(element);
        }
      }
      document.removeEventListener("keydown", handleKeyboardShortcut, true);
      document.addEventListener("keydown", handleKeyboardShortcut, true);
    },

    stop() {
      for (const element of addedTabIndexes) {
        element.removeAttribute("tabindex");
      }
      addedTabIndexes.clear();
      document.removeEventListener("keydown", handleKeyboardShortcut, true);
    }
  };

  AdaptiFlow.modules.motorPanel = {
    apply(options) {
      panelOptions = options;
      renderPanel();
    },

    stop() {
      panelLayer?.host.remove();
      panelLayer = null;
      panelOptions = null;
    }
  };

  AdaptiFlow.motor = {
    language,
    announce,
    showHints,
    hideHints,
    hintsVisible: () => Boolean(hintsLayer),
    activateHint,
    hasNumberTargets,
    clickByName,
    pressOrShowNumbers,
    moveFocus,
    pressFocused,
    jumpToContent,
    scrollPage,
    scrollToEdge,
    closeDialogs,
    searchFor,
    typeText,
    submitField,
    openSite,
    openNewTab,
    navigateTo,
    startPageUrl,
    renderMicrophoneState,
    toggleHints() {
      if (!AdaptiFlow.currentFeatures?.motorAssist?.enabled) {
        announce(text("enableMotor"));
        return;
      }
      if (hintsLayer) {
        hideHints();
      } else {
        showHints();
      }
    }
  };
})();

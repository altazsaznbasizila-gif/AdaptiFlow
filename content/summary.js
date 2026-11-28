(() => {
  const AdaptiFlow = globalThis.AdaptiFlow;

  const stopWords = new Set([
    "и", "в", "във", "на", "за", "с", "със", "от", "до", "по", "при", "че", "се", "да", "не", "е", "са", "си", "ще", "като", "но", "или", "а", "това", "тази", "този", "тези", "той", "тя", "то", "те", "ние", "вие", "аз", "ти", "му", "ѝ", "им", "го", "я", "ги", "ни", "ви", "който", "която", "което", "които", "къде", "кога", "как", "какво", "защо", "много", "също", "още", "вече", "само", "може", "има", "няма", "бъде", "беше", "бяха", "след", "преди", "между", "над", "под", "без", "към", "чрез", "един", "една", "едно", "едни", "всички", "всеки", "така", "там", "тук", "ако", "когато",
    "the", "a", "an", "and", "or", "but", "of", "to", "in", "on", "for", "with", "at", "by", "from", "is", "are", "was", "were", "be", "been", "it", "its", "this", "that", "these", "those", "as", "not", "no", "can", "will", "would", "should", "has", "have", "had", "they", "them", "their", "we", "you", "he", "she", "his", "her", "i", "our", "your", "about", "into", "than", "then", "there", "also", "more", "most", "which", "who", "what", "when", "how", "all", "any", "so", "if"
  ]);

  const panelCss = `
:host {
  position: fixed !important;
  top: 20px !important;
  right: 20px !important;
  z-index: 2147483647 !important;
}

.summary {
  width: min(400px, calc(100vw - 40px));
  max-height: calc(100vh - 40px);
  overflow-y: auto;
  box-sizing: border-box;
  padding: 18px 20px;
}

h2 {
  margin: 0 0 4px;
  font-size: 20px;
}

.meta {
  margin: 0 0 12px;
  font-size: 13px;
}

ul {
  margin: 0 0 12px;
  padding-left: 20px;
}

li {
  margin-bottom: 8px;
}

.source {
  margin: 0 0 14px;
  font-size: 13px;
  border-left: 3px solid #a8380b;
  padding-left: 8px;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}`;

  let panelLayer = null;

  function significantWords(sentence) {
    const words = [];
    for (const segment of AdaptiFlow.createSegmenter("word").segment(sentence.toLowerCase())) {
      if (segment.isWordLike && segment.segment.length > 2 && !stopWords.has(segment.segment)) {
        words.push(segment.segment);
      }
    }
    return words;
  }

  function summarizeByImportance(sentences) {
    const frequencies = new Map();
    const sentenceWords = sentences.map((sentence) => significantWords(sentence));
    for (const words of sentenceWords) {
      for (const word of words) {
        frequencies.set(word, (frequencies.get(word) ?? 0) + 1);
      }
    }
    const highestFrequency = Math.max(1, ...frequencies.values());
    const scored = sentences.map((sentence, index) => {
      const words = sentenceWords[index];
      const wordCount = AdaptiFlow.countWords(sentence);
      if (wordCount < 6 || wordCount > 60 || words.length === 0) {
        return { index, sentence, score: 0 };
      }
      const weight = words.reduce((total, word) => total + frequencies.get(word) / highestFrequency, 0);
      const positionBonus = index < 3 ? 1.25 : 1;
      return { index, sentence, score: (weight / Math.sqrt(words.length)) * positionBonus };
    });
    const sentenceCount = sentences.length < 15 ? 3 : sentences.length < 40 ? 4 : 5;
    return scored
      .filter((item) => item.score > 0)
      .sort((first, second) => second.score - first.score)
      .slice(0, sentenceCount)
      .sort((first, second) => first.index - second.index)
      .map((item) => item.sentence);
  }

  async function summarizeWithBuiltInModel(text) {
    if (!AdaptiFlow.pageLanguage().toLowerCase().startsWith("en") || !("Summarizer" in globalThis)) {
      return null;
    }
    try {
      if (await Summarizer.availability() !== "available") {
        return null;
      }
      const summarizer = await Summarizer.create({ type: "key-points", format: "plain-text", length: "short" });
      const result = await summarizer.summarize(text.slice(0, 12000));
      summarizer.destroy?.();
      const points = result.split("\n").map((line) => line.replace(/^[\s*•-]+/, "").trim()).filter(Boolean);
      return points.length > 0 ? points : null;
    } catch (error) {
      AdaptiFlowLog.warning("Built-in summarizer failed, using the local method:", error.message);
      return null;
    }
  }

  function closePanel() {
    panelLayer?.host.remove();
    panelLayer = null;
  }

  function renderPanel({ points, minutes, sourceNote, message }) {
    closePanel();
    panelLayer = AdaptiFlow.createInterfaceLayer("summary", panelCss);
    const panel = document.createElement("section");
    panel.className = "panel summary";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Резюме на страницата");
    const heading = document.createElement("h2");
    heading.textContent = "Резюме";
    panel.append(heading);
    if (minutes) {
      const meta = document.createElement("p");
      meta.className = "meta";
      meta.textContent = `Цялата статия: около ${minutes} мин. четене`;
      panel.append(meta);
    }
    if (points?.length) {
      const list = document.createElement("ul");
      for (const point of points) {
        const item = document.createElement("li");
        item.textContent = point;
        list.append(item);
      }
      panel.append(list);
    }
    const note = document.createElement("p");
    note.className = "source";
    note.textContent = message ?? sourceNote;
    panel.append(note);
    const actions = document.createElement("div");
    actions.className = "actions";
    if (points?.length) {
      const readButton = document.createElement("button");
      readButton.type = "button";
      readButton.textContent = "Прочети резюмето на глас";
      readButton.addEventListener("click", () => AdaptiFlow.readAloud.speakTexts(points));
      actions.append(readButton);
    }
    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "secondary";
    closeButton.textContent = "Затвори";
    closeButton.addEventListener("click", closePanel);
    actions.append(closeButton);
    panel.append(actions);
    panelLayer.shadowRoot.append(panel);
    closeButton.focus();
  }

  async function show() {
    const blocks = AdaptiFlow.getTextBlocks(AdaptiFlow.findMainContent() ?? document.body);
    const sentences = blocks
      .filter((block) => !/^h[1-6]$/.test(block.localName))
      .flatMap((block) => AdaptiFlow.getSentenceRanges(block))
      .map((range) => range.toString().replace(/\s+/g, " ").trim())
      .filter(Boolean);
    const text = sentences.join(" ");
    const words = AdaptiFlow.countWords(text);
    if (words < 80) {
      renderPanel({ message: "Текстът на тази страница е твърде кратък за резюме." });
      return;
    }
    const minutes = Math.max(1, Math.round(words / 200));
    const modelPoints = await summarizeWithBuiltInModel(text);
    if (modelPoints) {
      renderPanel({ points: modelPoints, minutes, sourceNote: "Създадено с вградения AI модел на Chrome." });
      return;
    }
    renderPanel({
      points: summarizeByImportance(sentences),
      minutes,
      sourceNote: "Най-важните изречения, избрани автоматично от текста."
    });
  }

  AdaptiFlow.summary = { show, close: closePanel };
})();

(() => {
  const AdaptiFlow = globalThis.AdaptiFlow;
  const noiseConfidence = 0.45;
  const watchdogInterval = 5000;
  const stalledAfter = 20000;
  const minimumSpelledLetters = 3;

  const messages = {
    bg: {
      listening: "Слушам. Кажи команда, например „надолу“ или „номера“. „Помощ“ показва всички команди.",
      resumed: "Микрофонът продължава да слуша. Кажи команда.",
      hearing: "Чувам: „{0}“",
      notUnderstood: "Не разбрах „{0}“. Кажи „помощ“ за списък с команди.",
      enableVoice: "Включи „Гласови команди“ в менюто на AdaptiFlow.",
      unsupported: "Този браузър не поддържа гласови команди.",
      cannotStart: "Микрофонът не може да се включи.",
      microphoneOff: "Микрофонът е изключен.",
      helpTitle: "Гласови команди (можеш и да ги спелуваш буква по буква):",
      switchedOn: "{0}: включено",
      switchedOff: "{0}: изключено",
      colorOn: "Корекция на цветовете: {0}",
      colorOff: "Корекцията на цветовете е изключена.",
      everythingOff: "Всички настройки са изключени. Гласовите команди остават включени.",
      enabledList: "Включено: {0}.",
      nothingOn: "Нищо не е включено.",
      textSize: "Размер на текста: {0}",
      readingSpeed: "Скорост на четене: {0}",
      brightness: "Яркост: {0}",
      flashStrength: "Сила на защитата от проблясъци: {0}",
      typed: "Написах: {0}",
      noTextField: "Няма поле за писане. Избери поле с номер или „следващ“.",
      submitted: "Изпратено.",
      cleared: "Полето е изчистено.",
      done: "Изпълнено: „{0}“",
      videoPlaying: "Пускам видеото.",
      videoPaused: "Видеото е спряно.",
      noVideo: "Няма видео на екрана.",
      errors: {
        "not-allowed": "Няма разрешение за микрофона. Натисни иконата на микрофона в адресната лента, избери „Разрешаване“ и опитай пак.",
        "service-not-allowed": "Chrome не разрешава разпознаване на глас на тази страница.",
        "network": "Разпознаването на глас не може да се свърже със сървъра. Провери интернет връзката.",
        "audio-capture": "Не е намерен микрофон. Провери кой микрофон е избран в Windows.",
        "language-not-supported": "Избраният език не се поддържа от разпознаването на глас в този браузър.",
        "other": "Грешка при разпознаването на глас: {0}."
      }
    },
    en: {
      listening: "Listening. Say a command, for example “down” or “numbers”. “Help” lists every command.",
      resumed: "The microphone is still listening. Say a command.",
      hearing: "Hearing: “{0}”",
      notUnderstood: "I did not catch “{0}”. Say “help” for the list of commands.",
      enableVoice: "Turn on voice commands (Гласови команди) in the AdaptiFlow menu.",
      unsupported: "This browser does not support voice commands.",
      cannotStart: "The microphone could not be started.",
      microphoneOff: "The microphone is off.",
      helpTitle: "Voice commands (you can also spell them letter by letter):",
      switchedOn: "{0}: on",
      switchedOff: "{0}: off",
      colorOn: "Color correction: {0}",
      colorOff: "Color correction is off.",
      everythingOff: "Every setting is off. Voice commands stay on.",
      enabledList: "On: {0}.",
      nothingOn: "Nothing is on.",
      textSize: "Text size: {0}",
      readingSpeed: "Reading speed: {0}",
      brightness: "Brightness: {0}",
      flashStrength: "Flash protection strength: {0}",
      typed: "Typed: {0}",
      noTextField: "There is no text field. Select one with a number or “next”.",
      submitted: "Submitted.",
      cleared: "The field was cleared.",
      done: "Done: “{0}”",
      videoPlaying: "Playing the video.",
      videoPaused: "The video is paused.",
      noVideo: "There is no video on the screen.",
      errors: {
        "not-allowed": "Microphone permission is missing. Click the microphone icon in the address bar, choose “Allow” and try again.",
        "service-not-allowed": "Chrome does not allow speech recognition on this page.",
        "network": "Speech recognition cannot reach its server. Check the internet connection.",
        "audio-capture": "No microphone was found. Check which microphone is selected in Windows.",
        "language-not-supported": "The selected language is not supported by speech recognition in this browser.",
        "other": "Speech recognition error: {0}."
      }
    }
  };

  const helpLines = {
    bg: [
      "„надолу“ / „нагоре“, „най-горе“ / „най-долу“ – превърта страницата",
      "„назад“ / „напред“ – предишна или следваща страница",
      "„номера“, после „кликни“ и номер („кликни 5“) – натиска бутон или връзка",
      "„кликни“ и името на бутона или връзката („кликни вход“, „кликни новини“)",
      "„следващ“ / „предишен“, „натисни“ – избира и натиска елементи",
      "„съдържание“ – основният текст; „затвори“ – изскачащ прозорец",
      "„търси …“, „отвори youtube“, „нов раздел“, „начална страница“",
      "„напиши …“, „изпрати“, „изчисти“ – писане в избраното поле",
      "„чети“, „пауза“, „продължи“, „спри“, „резюме“",
      "„пусни видеото“, „спри видеото“; бутоните в предупреждението за проблясъци също имат номера",
      "„включи дислексия“, „изключи тъмна тема“, „по-голям текст“, „по-тъмно“, „по-бързо“",
      "„какво е включено“, „изключи всичко“, „изключи микрофона“",
      "Можеш да спелуваш: „н а д о л у“ или „напиши к о т к а“"
    ],
    en: [
      "“down” / “up”, “top” / “bottom” – scroll the page",
      "“back” / “forward” – previous or next page",
      "“numbers”, then “click” and the number (“click 5”) – press a button or link",
      "“click” and the name of a button or link (“click sign in”, “click news”)",
      "“next” / “previous”, “click” – select and press items",
      "“content” – the main text; “close” – a pop-up",
      "“search …”, “open youtube”, “new tab”, “home page”",
      "“type …”, “submit”, “clear” – write into the selected field",
      "“read”, “pause”, “resume”, “stop”, “summary”",
      "“play video”, “pause video”; the buttons of the flash warning have numbers too",
      "“turn on dyslexia”, “turn off dark theme”, “bigger text”, “darker”, “faster”",
      "“what is on”, “turn off everything”, “stop listening”",
      "You can spell: “d o w n” or “type c a t”"
    ]
  };

  const commandPhrases = {
    down: { bg: ["надолу", "долу", "превърти надолу"], en: ["down", "scroll down", "page down", "go down"] },
    up: { bg: ["нагоре", "горе", "превърти нагоре"], en: ["up", "scroll up", "page up", "go up"] },
    top: { bg: ["най-горе", "в началото", "към началото"], en: ["top", "go to top", "scroll to top"] },
    bottom: { bg: ["най-долу", "в края", "към края"], en: ["bottom", "go to bottom", "scroll to bottom"] },
    back: { bg: ["назад", "върни се", "върни"], en: ["back", "go back"] },
    forward: { bg: ["напред"], en: ["forward", "go forward"] },
    showNumbers: { bg: ["номера", "покажи номера", "покажи номерата", "покажи връзките"], en: ["numbers", "show numbers", "show links", "show hints"] },
    hideNumbers: { bg: ["скрий номера", "скрий номерата", "скрий"], en: ["hide numbers", "hide"] },
    next: { bg: ["следващ", "следващо", "следваща", "следващия"], en: ["next", "next item"] },
    previous: { bg: ["предишен", "предишно", "предишна", "предишния"], en: ["previous", "previous item"] },
    press: { bg: ["натисни", "кликни", "отвори", "избери"], en: ["click", "press", "select", "open it"] },
    content: { bg: ["съдържание", "към съдържанието", "основен текст"], en: ["content", "main content", "skip to content"] },
    close: { bg: ["затвори", "затвори прозореца"], en: ["close", "close popup", "close window", "dismiss"] },
    read: { bg: ["чети", "прочети", "чети на глас"], en: ["read", "read aloud", "read page"] },
    pause: { bg: ["пауза"], en: ["pause"] },
    resume: { bg: ["продължи"], en: ["resume", "continue"] },
    stop: { bg: ["спри", "стоп"], en: ["stop"] },
    summary: { bg: ["резюме", "обобщи"], en: ["summary", "summarize"] },
    newTab: { bg: ["нов раздел", "нов таб"], en: ["new tab"] },
    playVideo: { bg: ["пусни видеото", "пусни видео", "продължи видеото", "пусни изгладено", "пусни"], en: ["play video", "play the video", "continue video", "resume video", "play smoothed", "play"] },
    pauseVideo: { bg: ["спри видеото", "паузирай видеото", "пауза на видеото"], en: ["pause video", "pause the video", "stop video", "stop the video"] },
    home: { bg: ["начална страница"], en: ["home", "home page", "start page"] },
    submit: { bg: ["изпрати", "потвърди"], en: ["submit", "send", "enter"] },
    clear: { bg: ["изчисти", "изтрий", "изчисти полето"], en: ["clear", "clear field", "delete"] },
    stopListening: { bg: ["спри да слушаш", "изключи микрофона"], en: ["stop listening", "microphone off", "turn off microphone"] },
    help: { bg: ["помощ", "команди"], en: ["help", "commands", "what can i say"] }
  };

  const readingSafeActions = new Set(["pause", "resume", "stop", "stopListening"]);

  function actionHandlers() {
    const motor = AdaptiFlow.motor;
    return {
      down: () => motor.scrollPage(1),
      up: () => motor.scrollPage(-1),
      top: () => motor.scrollToEdge(false),
      bottom: () => motor.scrollToEdge(true),
      back: () => history.back(),
      forward: () => history.forward(),
      showNumbers: () => motor.showHints(),
      hideNumbers: () => motor.hideHints(),
      next: () => motor.moveFocus(1),
      previous: () => motor.moveFocus(-1),
      press: () => motor.pressOrShowNumbers(),
      content: () => motor.jumpToContent(),
      close: () => motor.closeDialogs(),
      read: () => AdaptiFlow.readAloud.handleAction("start"),
      pause: () => AdaptiFlow.readAloud.handleAction("pause"),
      resume: () => (AdaptiFlow.flashGuard?.resumePausedVideo() ? say("videoPlaying") : AdaptiFlow.readAloud.handleAction("resume")),
      playVideo: () => playVideo(),
      pauseVideo: () => pauseVideo(),
      stop: () => {
        AdaptiFlow.readAloud.handleAction("stop");
        motor.hideHints();
      },
      summary: () => AdaptiFlow.summary.show(),
      newTab: () => motor.openNewTab(),
      home: () => motor.navigateTo(motor.startPageUrl),
      submit: () => motor.submitField() ? say("submitted") : say("noTextField"),
      clear: () => motor.typeText("", true) ? say("cleared") : say("noTextField"),
      stopListening: () => stopListening(),
      help: () => showHelp()
    };
  }

  function visibleVideos() {
    return [...document.querySelectorAll("video")].filter((video) => {
      const rectangle = video.getBoundingClientRect();
      return rectangle.width > 80 && rectangle.height > 60 && rectangle.bottom > 0 && rectangle.top < window.innerHeight;
    }).sort((first, second) => {
      const area = (video) => video.getBoundingClientRect().width * video.getBoundingClientRect().height;
      return area(second) - area(first);
    });
  }

  function playVideo() {
    if (AdaptiFlow.flashGuard?.resumePausedVideo()) {
      say("videoPlaying");
      return;
    }
    const video = visibleVideos()[0];
    if (!video) {
      say("noVideo");
      return;
    }
    video.setAttribute("data-adaptiflow-allow-play", "");
    video.play().then(() => say("videoPlaying")).catch(() => say("noVideo"));
  }

  function pauseVideo() {
    const playing = visibleVideos().filter((video) => !video.paused);
    if (playing.length === 0) {
      say("noVideo");
      return;
    }
    for (const video of playing) {
      video.pause();
    }
    say("videoPaused");
  }

  const numberWords = new Map([
    ["нула", 0], ["едно", 1], ["един", 1], ["една", 1], ["две", 2], ["два", 2], ["три", 3], ["четири", 4], ["пет", 5], ["шест", 6], ["седем", 7], ["осем", 8], ["девет", 9], ["десет", 10],
    ["единадесет", 11], ["единайсет", 11], ["дванадесет", 12], ["дванайсет", 12], ["тринадесет", 13], ["тринайсет", 13], ["четиринадесет", 14], ["четиринайсет", 14], ["петнадесет", 15], ["петнайсет", 15],
    ["шестнадесет", 16], ["шестнайсет", 16], ["седемнадесет", 17], ["седемнайсет", 17], ["осемнадесет", 18], ["осемнайсет", 18], ["деветнадесет", 19], ["деветнайсет", 19],
    ["двадесет", 20], ["двайсет", 20], ["тридесет", 30], ["трийсет", 30], ["четиридесет", 40], ["четирийсет", 40], ["петдесет", 50], ["шестдесет", 60], ["седемдесет", 70], ["осемдесет", 80], ["деветдесет", 90], ["сто", 100],
    ["първи", 1], ["първия", 1], ["втори", 2], ["втория", 2], ["трети", 3], ["третия", 3], ["четвърти", 4], ["пети", 5], ["петия", 5], ["петица", 5], ["шести", 6], ["седми", 7], ["осми", 8], ["девети", 9], ["десети", 10],
    ["zero", 0], ["one", 1], ["won", 1], ["two", 2], ["to", 2], ["too", 2], ["three", 3], ["four", 4], ["for", 4], ["five", 5], ["six", 6], ["seven", 7], ["eight", 8], ["ate", 8], ["nine", 9], ["ten", 10],
    ["eleven", 11], ["twelve", 12], ["thirteen", 13], ["fourteen", 14], ["fifteen", 15], ["sixteen", 16], ["seventeen", 17], ["eighteen", 18], ["nineteen", 19],
    ["twenty", 20], ["thirty", 30], ["forty", 40], ["fifty", 50], ["sixty", 60], ["seventy", 70], ["eighty", 80], ["ninety", 90], ["hundred", 100],
    ["first", 1], ["second", 2], ["third", 3], ["fourth", 4], ["fifth", 5], ["sixth", 6], ["seventh", 7], ["eighth", 8], ["ninth", 9], ["tenth", 10]
  ]);

  const letterNames = new Map([
    ["бъ", "б"], ["бе", "б"], ["въ", "в"], ["ве", "в"], ["гъ", "г"], ["ге", "г"], ["дъ", "д"], ["де", "д"], ["жъ", "ж"], ["же", "ж"], ["зъ", "з"], ["зе", "з"],
    ["къ", "к"], ["ка", "к"], ["лъ", "л"], ["ел", "л"], ["мъ", "м"], ["ем", "м"], ["нъ", "н"], ["ен", "н"], ["пъ", "п"], ["пе", "п"], ["ръ", "р"], ["ер", "р"],
    ["съ", "с"], ["ес", "с"], ["тъ", "т"], ["те", "т"], ["фъ", "ф"], ["еф", "ф"], ["хъ", "х"], ["ха", "х"], ["цъ", "ц"], ["це", "ц"], ["чъ", "ч"], ["че", "ч"],
    ["шъ", "ш"], ["ша", "ш"], ["щъ", "щ"], ["ща", "щ"], ["йот", "й"],
    ["ay", "a"], ["bee", "b"], ["cee", "c"], ["see", "c"], ["sea", "c"], ["dee", "d"], ["ee", "e"], ["ef", "f"], ["eff", "f"], ["gee", "g"], ["aitch", "h"], ["eye", "i"],
    ["jay", "j"], ["kay", "k"], ["el", "l"], ["ell", "l"], ["em", "m"], ["en", "n"], ["oh", "o"], ["pee", "p"], ["cue", "q"], ["queue", "q"], ["ar", "r"], ["ess", "s"],
    ["tee", "t"], ["tea", "t"], ["vee", "v"], ["ex", "x"], ["zed", "z"], ["zee", "z"]
  ]);

  const fillerWords = new Set(["моля", "сега", "хайде", "ами", "добре", "номер", "бутон", "връзка", "на", "please", "now", "the", "number", "button", "link", "a"]);
  const recognitionLanguages = { bg: ["bg-BG", "bg", ""], en: ["en-US", "en-GB", ""] };

  const featureLabels = {
    bg: {
      colorVision: "Корекция на цветовете", lightSensitivity: "Фотофобия и мигрена", motionReduction: "Епилепсия и световъртеж", dyslexia: "Дислексия",
      hemianopia: "Хемианопия", lowContrast: "Ниска контрастна чувствителност", diplopia: "Диплопия", distractionFree: "Режим без разсейване",
      readingHighlight: "Осветяване при четене", progressiveDisplay: "Текст на части", motorAssist: "Улеснено управление"
    },
    en: {
      colorVision: "Color correction", lightSensitivity: "Light sensitivity and migraine", motionReduction: "Epilepsy and motion", dyslexia: "Dyslexia",
      hemianopia: "Hemianopia", lowContrast: "Low contrast sensitivity", diplopia: "Double vision", distractionFree: "Distraction-free mode",
      readingHighlight: "Reading highlight", progressiveDisplay: "Text in parts", motorAssist: "Easier control"
    }
  };

  const featureNames = [
    { feature: "colorVision", names: ["корекция на цветовете", "цветово зрение", "цветовете", "цветове", "далтонизъм", "color correction", "color blindness", "colour blindness", "colors", "colours"] },
    { feature: "lightSensitivity", names: ["фотофобия", "мигрена", "топъл филтър", "топлия филтър", "филтъра", "филтър", "light sensitivity", "photophobia", "migraine", "warm filter", "filter"] },
    { feature: "motionReduction", names: ["епилепсия", "световъртеж", "намалено движение", "без анимации", "спокоен режим", "epilepsy", "motion reduction", "reduce motion", "seizure mode"] },
    { feature: "dyslexia", names: ["дислексия", "dyslexia"] },
    { feature: "hemianopia", names: ["хемианопия", "hemianopia"] },
    { feature: "lowContrast", names: ["ниска контрастна чувствителност", "нисък контраст", "висок контраст", "контраст", "low contrast", "high contrast", "contrast"] },
    { feature: "diplopia", names: ["двойно виждане", "диплопия", "double vision", "diplopia"] },
    { feature: "distractionFree", names: ["режим без разсейване", "режима без разсейване", "без разсейване", "фокус", "distraction free mode", "distraction free", "focus mode", "reader mode"] },
    { feature: "readingHighlight", names: ["осветяване при четене", "осветяване", "осветяването", "reading highlight", "highlighting", "highlight"] },
    { feature: "progressiveDisplay", names: ["текст на части", "на части", "text in parts", "paragraph mode", "step by step"] }
  ];

  const optionNames = [
    { feature: "lightSensitivity", option: "darkTheme", labels: { bg: "Тъмна тема", en: "Dark theme" }, names: ["тъмна тема", "тъмната тема", "тъмен режим", "тъмния режим", "dark theme", "dark mode"] },
    { feature: "dyslexia", option: "readingRuler", labels: { bg: "Линия за четене", en: "Reading ruler" }, names: ["линия за четене", "линията", "линия", "reading ruler", "ruler", "reading line"] },
    { feature: "diplopia", option: "lineMask", labels: { bg: "Маска за един ред", en: "Single-line mask" }, names: ["маската", "маска", "line mask", "mask"] },
    { feature: "motorAssist", option: "largerTargets", labels: { bg: "По-големи бутони", en: "Bigger buttons" }, names: ["по-големи бутони", "големите бутони", "големи бутони", "bigger buttons", "larger buttons", "big buttons"] }
  ];

  const colorTypes = [
    { type: "protanopia", labels: { bg: "протанопия", en: "protanopia" }, names: ["протанопия", "протаномалия", "червено", "protanopia", "protanomaly", "red"] },
    { type: "deuteranopia", labels: { bg: "деутеранопия", en: "deuteranopia" }, names: ["деутеранопия", "деутераномалия", "зелено", "deuteranopia", "deuteranomaly", "green"] },
    { type: "tritanopia", labels: { bg: "тританопия", en: "tritanopia" }, names: ["тританопия", "тританомалия", "синьо и жълто", "синьо", "tritanopia", "tritanomaly", "blue and yellow", "blue"] },
    { type: "achromatopsia", labels: { bg: "ахроматопсия", en: "achromatopsia" }, names: ["ахроматопсия", "без цветове", "черно-бяло", "черно бяло", "achromatopsia", "no colors", "grayscale", "black and white"] }
  ];

  const settingAdjustments = [
    { phrases: ["по-голям текст", "по-голям шрифт", "увеличи текста", "уголеми текста", "bigger text", "larger text", "increase text", "zoom in"], run: () => adjustNumber("dyslexia", "fontScale", 10, 100, 160, true, "textSize", (value) => `${value}%`) },
    { phrases: ["по-малък текст", "по-малък шрифт", "намали текста", "смали текста", "smaller text", "decrease text", "zoom out"], run: () => adjustNumber("dyslexia", "fontScale", -10, 100, 160, true, "textSize", (value) => `${value}%`) },
    { phrases: ["по-бързо", "чети по-бързо", "faster", "read faster"], run: () => adjustNumber("readAloud", "rate", 20, 50, 200, false, "readingSpeed", (value) => `${(value / 100).toFixed(1)}×`) },
    { phrases: ["по-бавно", "чети по-бавно", "slower", "read slower"], run: () => adjustNumber("readAloud", "rate", -20, 50, 200, false, "readingSpeed", (value) => `${(value / 100).toFixed(1)}×`) },
    { phrases: ["по-тъмно", "намали яркостта", "darker", "dimmer"], run: () => adjustNumber("lightSensitivity", "brightness", -10, 50, 100, true, "brightness", (value) => `${value}%`) },
    { phrases: ["по-светло", "увеличи яркостта", "brighter", "lighter"], run: () => adjustNumber("lightSensitivity", "brightness", 10, 50, 100, true, "brightness", (value) => `${value}%`) },
    { phrases: ["по-силна защита", "засили защитата", "stronger protection", "more protection"], run: () => adjustNumber("motionReduction", "flashStrength", 1, 1, 3, true, "flashStrength", strengthName) },
    { phrases: ["по-слаба защита", "намали защитата", "weaker protection", "less protection"], run: () => adjustNumber("motionReduction", "flashStrength", -1, 1, 3, true, "flashStrength", strengthName) },
    { phrases: ["какво е включено", "какво е пуснато", "статус", "настройки", "what is on", "whats on", "status", "settings"], run: () => describeEnabledFeatures() },
    { phrases: ["изключи всичко", "изключи адаптифлоу", "изключи adaptiflow", "нулирай", "turn off everything", "turn everything off", "reset"], run: () => turnOffEverythingButControl() }
  ];

  function strengthName(value) {
    const names = { bg: { 1: "лека", 2: "средна", 3: "силна" }, en: { 1: "light", 2: "medium", 3: "strong" } };
    return names[language()][value];
  }

  const onVerbs = ["включи", "пусни", "активирай", "turn on", "switch on", "enable", "activate"];
  const offVerbs = ["изключи", "спри", "махни", "деактивирай", "turn off", "switch off", "disable", "deactivate"];

  let recognition = null;
  let listening = false;
  let languageIndex = 0;
  let lastActivity = 0;
  let watchdogTimer = null;
  let pendingInterim = null;
  let handledResults = new Set();
  let activeLanguage = null;
  let biasingAllowed = true;

  function language() {
    return AdaptiFlow.motor?.language() ?? "bg";
  }

  function message(key, ...values) {
    const table = messages[language()];
    const template = key.startsWith("errors.") ? table.errors[key.slice(7)] : table[key];
    return (template ?? key).replace(/\{(\d+)\}/g, (match, index) => String(values[Number(index)] ?? ""));
  }

  function say(key, ...values) {
    AdaptiFlow.motor.announce(message(key, ...values));
  }

  function compactPhrase(value) {
    return value.replace(/[\s-]/g, "");
  }

  function removeFillers(phrase) {
    return phrase.split(" ").filter((word) => !fillerWords.has(word)).join(" ");
  }

  function letterFor(token) {
    if (/^\p{L}$/u.test(token)) {
      return token;
    }
    return letterNames.get(token) ?? null;
  }

  function collapseSpelling(phrase) {
    const tokens = phrase.replace(/\bdouble (?:you|u)\b/g, "w").split(" ");
    const result = [];
    let run = [];
    const flush = () => {
      if (run.length >= minimumSpelledLetters) {
        result.push(run.map((entry) => entry.letter).join(""));
      } else {
        result.push(...run.map((entry) => entry.token));
      }
      run = [];
    };
    for (const token of tokens) {
      const letter = letterFor(token);
      if (letter) {
        run.push({ token, letter });
      } else {
        flush();
        result.push(token);
      }
    }
    flush();
    return result.join(" ").replace(/\s+/g, " ").trim();
  }

  function normalizePhrase(transcript) {
    let phrase = transcript.toLowerCase();
    phrase = phrase.replace(/(\p{L})[.-](?=\p{L}(?:[.\-\s]|$))/gu, "$1 ");
    phrase = phrase.replace(/\.(?=\s|$)/g, " ").replace(/[,!?„“"«»:;()’']/g, " ").replace(/\s+/g, " ").trim();
    return collapseSpelling(phrase);
  }

  function levenshtein(first, second) {
    if (first === second) {
      return 0;
    }
    const previous = Array.from({ length: second.length + 1 }, (value, index) => index);
    for (let row = 1; row <= first.length; row += 1) {
      let diagonal = previous[0];
      previous[0] = row;
      for (let column = 1; column <= second.length; column += 1) {
        const above = previous[column];
        previous[column] = Math.min(previous[column] + 1, previous[column - 1] + 1, diagonal + (first[row - 1] === second[column - 1] ? 0 : 1));
        diagonal = above;
      }
    }
    return previous[second.length];
  }

  function tolerance(length) {
    if (length >= 9) {
      return 2;
    }
    return length >= 4 ? 1 : 0;
  }

  function phraseEntries() {
    const current = language();
    const other = current === "bg" ? "en" : "bg";
    const entries = [];
    for (const [action, phrases] of Object.entries(commandPhrases)) {
      for (const phrase of phrases[current]) {
        entries.push({ action, phrase, compact: compactPhrase(phrase), preferred: true });
      }
      for (const phrase of phrases[other]) {
        entries.push({ action, phrase, compact: compactPhrase(phrase), preferred: false });
      }
    }
    return entries.sort((first, second) => second.compact.length - first.compact.length || Number(second.preferred) - Number(first.preferred));
  }

  function findAction(phrase, mode = "loose") {
    const entries = phraseEntries();
    for (const variant of [phrase, removeFillers(phrase)]) {
      const compact = compactPhrase(variant);
      const exact = entries.find((entry) => entry.compact === compact);
      if (exact) {
        return exact.action;
      }
    }
    if (mode === "exact" || /\d/.test(phrase)) {
      return null;
    }
    const allowContained = mode === "loose";
    const padded = ` ${phrase} `;
    const contained = allowContained && entries.find((entry) => entry.compact.length >= 4 && (padded.includes(` ${entry.phrase} `) || compactPhrase(phrase).includes(entry.compact)));
    if (contained) {
      return contained.action;
    }
    const compact = compactPhrase(removeFillers(phrase));
    let best = null;
    for (const entry of entries) {
      const allowed = tolerance(Math.min(entry.compact.length, compact.length));
      if (allowed === 0 || Math.abs(entry.compact.length - compact.length) > allowed) {
        continue;
      }
      const distance = levenshtein(entry.compact, compact);
      if (distance <= allowed && (!best || distance < best.distance || (distance === best.distance && entry.preferred && !best.preferred))) {
        best = { action: entry.action, distance, preferred: entry.preferred };
      }
    }
    return best?.action ?? null;
  }

  function parseNumber(phrase) {
    const compact = phrase.replace(/\s+/g, "");
    if (/^\d+$/.test(compact)) {
      return Number(compact);
    }
    let total = 0;
    let found = false;
    for (const word of phrase.split(/[\s-]+/)) {
      if (word === "и" || word === "and" || word === "") {
        continue;
      }
      if (!numberWords.has(word)) {
        return null;
      }
      total += numberWords.get(word);
      found = true;
    }
    return found ? total : null;
  }

  function longestNameMatch(entries, target) {
    const compactTarget = compactPhrase(target);
    let best = null;
    for (const entry of entries) {
      for (const name of entry.names) {
        const compactName = compactPhrase(name);
        const matches = compactTarget.includes(compactName) || (compactName.length >= 6 && levenshtein(compactName, compactTarget) <= tolerance(compactName.length));
        if (matches && (!best || compactName.length > best.length)) {
          best = { entry, length: compactName.length };
        }
      }
    }
    return best?.entry ?? null;
  }

  async function changeSetting(featureName, changes, announcement) {
    await AdaptiFlowSettings.updateFeature(featureName, changes);
    AdaptiFlow.motor.announce(announcement);
  }

  async function turnOffEverythingButControl() {
    const { features } = await AdaptiFlowSettings.readState();
    for (const [featureName, feature] of Object.entries(features)) {
      if ("enabled" in feature && featureName !== "motorAssist") {
        feature.enabled = false;
      }
    }
    await chrome.storage.local.set({ features });
    say("everythingOff");
  }

  async function describeEnabledFeatures() {
    const { features } = await AdaptiFlowSettings.readState();
    const labels = featureLabels[language()];
    const enabled = Object.keys(labels).filter((featureName) => features[featureName]?.enabled).map((featureName) => labels[featureName]);
    if (enabled.length) {
      say("enabledList", enabled.join(", "));
    } else {
      say("nothingOn");
    }
  }

  async function adjustNumber(featureName, optionName, step, minimum, maximum, enableFeature, labelKey, format) {
    const { features } = await AdaptiFlowSettings.readState();
    const value = Math.min(Math.max(features[featureName][optionName] + step, minimum), maximum);
    const changes = { [optionName]: value };
    if (enableFeature) {
      changes.enabled = true;
    }
    await changeSetting(featureName, changes, message(labelKey, format(value)));
  }

  function splitSwitchCommand(phrase) {
    for (const verb of [...onVerbs, ...offVerbs].sort((first, second) => second.length - first.length)) {
      if (phrase.startsWith(`${verb} `)) {
        return { turnOn: onVerbs.includes(verb), target: phrase.slice(verb.length + 1) };
      }
    }
    const trailing = phrase.match(/^(?:turn|switch) (.+) (on|off)$/);
    if (trailing) {
      return { turnOn: trailing[2] === "on", target: trailing[1] };
    }
    return null;
  }

  function findSettingCommand(phrase) {
    const adjustment = settingAdjustments.find((item) => item.phrases.some((candidate) => compactPhrase(candidate) === compactPhrase(phrase)));
    if (adjustment) {
      return adjustment.run;
    }
    const switchCommand = splitSwitchCommand(phrase);
    if (!switchCommand) {
      return null;
    }
    const { turnOn } = switchCommand;
    const target = removeFillers(switchCommand.target);
    const current = language();
    const colorType = longestNameMatch(colorTypes, target);
    if (colorType) {
      return () => changeSetting("colorVision", turnOn ? { enabled: true, type: colorType.type } : { enabled: false }, turnOn ? message("colorOn", colorType.labels[current]) : message("colorOff"));
    }
    const option = longestNameMatch(optionNames, target);
    if (option) {
      const changes = { [option.option]: turnOn };
      if (turnOn && option.feature !== "motorAssist") {
        changes.enabled = true;
      }
      return () => changeSetting(option.feature, changes, message(turnOn ? "switchedOn" : "switchedOff", option.labels[current]));
    }
    const feature = longestNameMatch(featureNames, target);
    if (feature) {
      return () => changeSetting(feature.feature, { enabled: turnOn }, message(turnOn ? "switchedOn" : "switchedOff", featureLabels[current][feature.feature]));
    }
    return null;
  }

  const clickPattern = /^(?:кликни|натисни|избери|click|press|select|tap)(?:\s+(?:на|върху|on))?\s+(.+)$/;

  function numberPlan(number) {
    return {
      action: "number",
      kind: "number",
      run: () => (AdaptiFlow.motor.hasNumberTargets() ? AdaptiFlow.motor.activateHint(number) : AdaptiFlow.motor.showHints({ spoken: true }))
    };
  }

  function planPhrase(phrase, strict) {
    if (!phrase) {
      return null;
    }
    const typeMatch = phrase.match(/^(?:напиши|въведи|type|write)\s+(.+)$/);
    if (typeMatch) {
      return { action: "type", kind: "argument", run: () => (AdaptiFlow.motor.typeText(typeMatch[1]) ? say("typed", typeMatch[1]) : say("noTextField")) };
    }
    const searchMatch = phrase.match(strict ? /^(?:търси|потърси|search for|search|look up)\s+(.+)$/ : /(?:^|\s)(?:търси|потърси|search for|search|look up)\s+(.+)$/);
    if (searchMatch) {
      return { action: "search", kind: "argument", run: () => AdaptiFlow.motor.searchFor(searchMatch[1]) };
    }
    const settingRun = findSettingCommand(phrase);
    if (settingRun) {
      return { action: "setting", kind: splitSwitchCommand(phrase) ? "argument" : "simple", run: settingRun };
    }
    const clickMatch = phrase.match(clickPattern);
    if (clickMatch && !phraseEntries().some((entry) => entry.compact === compactPhrase(phrase))) {
      const target = removeFillers(clickMatch[1]);
      const number = parseNumber(target) ?? (/^\d{1,3}$/.test(target) ? Number(target) : null);
      if (number !== null) {
        return numberPlan(number);
      }
      return { action: "clickName", kind: "argument", run: () => AdaptiFlow.motor.clickByName(clickMatch[1]) };
    }
    const exactAction = findAction(phrase, "exact");
    if (exactAction) {
      return { action: exactAction, kind: "simple", run: actionHandlers()[exactAction] };
    }
    const bareNumber = parseNumber(removeFillers(phrase));
    if (bareNumber !== null) {
      return numberPlan(bareNumber);
    }
    const openMatch = phrase.match(/^(?:отвори|отиди на|иди на|влез в|open|go to|visit)\s+(.+)$/);
    if (openMatch) {
      const target = removeFillers(openMatch[1]);
      const number = parseNumber(target) ?? (/^\d{1,3}$/.test(target) ? Number(target) : null);
      return number !== null ? numberPlan(number) : { action: "open", kind: "argument", run: () => AdaptiFlow.motor.openSite(openMatch[1]) };
    }
    const closeAction = findAction(phrase, "fuzzy");
    if (closeAction) {
      return { action: closeAction, kind: "simple", fuzzy: true, run: actionHandlers()[closeAction] };
    }
    if (strict) {
      return null;
    }
    const digits = phrase.match(/\b\d{1,3}\b/);
    if (digits && AdaptiFlow.motor.hasNumberTargets()) {
      return { ...numberPlan(Number(digits[0])), fuzzy: true, loose: true };
    }
    const action = findAction(phrase, "loose");
    return action ? { action, kind: "simple", fuzzy: true, loose: true, run: actionHandlers()[action] } : null;
  }

  function pickPlan(words) {
    let chosen = null;
    let chosenStart = -1;
    for (let start = words.length - 1; start >= 0; start -= 1) {
      const plan = planPhrase(words.slice(start).join(" "), true);
      if (!plan) {
        continue;
      }
      if (chosen && !chosen.fuzzy && ((plan.kind === "argument" && chosen.kind !== "argument") || plan.fuzzy)) {
        continue;
      }
      chosen = plan;
      chosenStart = start;
    }
    if (chosen) {
      return { plan: chosen, start: chosenStart };
    }
    const loose = planPhrase(words.join(" "), false);
    return loose ? { plan: loose, start: 0 } : null;
  }

  function planCommand(transcript) {
    const phrase = normalizePhrase(transcript);
    return phrase ? pickPlan(phrase.split(" "))?.plan ?? null : null;
  }

  function isReadingAloud() {
    return AdaptiFlow.readAloud?.getStatus().status === "speaking";
  }

  function runPlan(plan, heard) {
    if (isReadingAloud() && !readingSafeActions.has(plan.action)) {
      return;
    }
    if (heard) {
      say("done", heard);
    }
    plan.run();
  }

  function runCommand(transcript) {
    const plan = planCommand(transcript);
    if (!plan) {
      return false;
    }
    runPlan(plan);
    return true;
  }

  function resultAlternatives(result) {
    const alternatives = [];
    for (let index = 0; index < result.length; index += 1) {
      const transcript = result[index]?.transcript;
      if (transcript && transcript.trim()) {
        alternatives.push(transcript.trim());
      }
    }
    return alternatives;
  }

  function chooseCommand(alternatives, confidence) {
    let fallback = null;
    for (const alternative of alternatives) {
      const phrase = normalizePhrase(alternative);
      const picked = phrase ? pickPlan(phrase.split(" ")) : null;
      if (!picked || (picked.plan.loose && confidence > 0 && confidence < noiseConfidence)) {
        continue;
      }
      if (!picked.plan.fuzzy) {
        return { plan: picked.plan, heard: phrase };
      }
      fallback ??= { plan: picked.plan, heard: phrase };
    }
    return fallback;
  }

  function handleFinalResult(alternatives, confidence, unfinished) {
    AdaptiFlowLog.information("Voice command heard:", alternatives, confidence);
    const chosen = chooseCommand(alternatives, confidence);
    if (chosen) {
      runPlan(chosen.plan, chosen.heard);
      return;
    }
    const probablyNoise = unfinished || (confidence > 0 && confidence < noiseConfidence);
    if (!probablyNoise && !isReadingAloud()) {
      say("notUnderstood", alternatives[0]);
    }
  }

  function handleRecognitionResult(event) {
    lastActivity = Date.now();
    for (let index = event.resultIndex; index < event.results.length; index += 1) {
      const result = event.results[index];
      const alternatives = resultAlternatives(result);
      if (alternatives.length === 0 || handledResults.has(index)) {
        continue;
      }
      if (!result.isFinal) {
        pendingInterim = { alternatives };
        if (!isReadingAloud()) {
          AdaptiFlow.motor.announce(message("hearing", alternatives[0]));
        }
        continue;
      }
      pendingInterim = null;
      handledResults.add(index);
      handleFinalResult(alternatives, result[0]?.confidence ?? 0, false);
    }
  }

  function finishUnfinishedPhrase() {
    const pending = pendingInterim;
    pendingInterim = null;
    handledResults = new Set();
    if (pending && listening) {
      handleFinalResult(pending.alternatives, 0, true);
    }
  }

  function reportListening(isListening) {
    chrome.runtime.sendMessage({ type: "voiceListeningChanged", listening: isListening }).catch(() => {});
  }

  function renderState() {
    AdaptiFlow.motor?.renderMicrophoneState(listening);
  }

  function handleRecognitionError(event) {
    AdaptiFlowLog.warning("Voice recognition error:", event.error, event.message ?? "");
    lastActivity = Date.now();
    if (event.error === "no-speech" || event.error === "aborted") {
      return;
    }
    if (event.error === "phrases-not-supported") {
      biasingAllowed = false;
      recognition?.abort();
      return;
    }
    const languages = recognitionLanguages[language()];
    if (event.error === "language-not-supported" && languageIndex < languages.length - 1) {
      languageIndex += 1;
      return;
    }
    listening = false;
    reportListening(false);
    const known = messages[language()].errors[event.error];
    AdaptiFlow.motor.announce(known ?? message("errors.other", event.error));
    renderState();
  }

  function phraseBiasing() {
    if (!biasingAllowed || typeof globalThis.SpeechRecognitionPhrase !== "function") {
      return null;
    }
    try {
      const phrases = Object.values(commandPhrases).flatMap((phrasesByLanguage) => phrasesByLanguage[language()]).slice(0, 80);
      return phrases.map((phrase) => new SpeechRecognitionPhrase(phrase, 3));
    } catch {
      return null;
    }
  }

  function createRecognition(Recognition) {
    const created = new Recognition();
    const languageCode = recognitionLanguages[language()][languageIndex];
    if (languageCode) {
      created.lang = languageCode;
    }
    created.continuous = false;
    created.interimResults = true;
    created.maxAlternatives = 5;
    const biasing = phraseBiasing();
    if (biasing) {
      try {
        created.phrases = biasing;
      } catch (error) {
        AdaptiFlowLog.information("Phrase biasing is not available:", error.message);
      }
    }
    created.onresult = handleRecognitionResult;
    created.onerror = handleRecognitionError;
    created.onaudiostart = () => {
      lastActivity = Date.now();
    };
    created.onspeechstart = () => {
      lastActivity = Date.now();
    };
    created.onend = () => {
      finishUnfinishedPhrase();
      if (!listening || document.visibilityState !== "visible") {
        return;
      }
      setTimeout(() => restartRecognition(Recognition), 60);
    };
    return created;
  }

  function restartRecognition(Recognition) {
    if (!listening || document.visibilityState !== "visible") {
      return;
    }
    try {
      recognition = createRecognition(Recognition);
      recognition.start();
      lastActivity = Date.now();
    } catch (error) {
      AdaptiFlowLog.warning("Voice recognition restart failed:", error.message);
    }
  }

  function startWatchdog() {
    clearInterval(watchdogTimer);
    watchdogTimer = setInterval(() => {
      if (listening && document.visibilityState === "visible" && Date.now() - lastActivity > stalledAfter) {
        AdaptiFlowLog.information("Restarting stalled voice recognition.");
        lastActivity = Date.now();
        recognition?.abort();
      }
    }, watchdogInterval);
  }

  function startListening(options = {}) {
    if (!AdaptiFlow.voiceAllowed) {
      say("enableVoice");
      return;
    }
    const Recognition = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition;
    if (!Recognition) {
      say("unsupported");
      return;
    }
    if (listening) {
      return;
    }
    if (document.visibilityState !== "visible") {
      reportListening(true);
      return;
    }
    languageIndex = 0;
    handledResults = new Set();
    recognition = createRecognition(Recognition);
    listening = true;
    try {
      recognition.start();
      lastActivity = Date.now();
      startWatchdog();
      reportListening(true);
      say(options.resumed ? "resumed" : "listening");
    } catch (error) {
      listening = false;
      say("cannotStart");
    }
    renderState();
  }

  function suspendListening() {
    if (!listening) {
      return;
    }
    listening = false;
    clearInterval(watchdogTimer);
    pendingInterim = null;
    const stoppedRecognition = recognition;
    recognition = null;
    stoppedRecognition?.abort();
    renderState();
  }

  async function resumeIfNeeded() {
    if (!AdaptiFlow.voiceAllowed || listening || document.visibilityState !== "visible") {
      return;
    }
    try {
      const response = await chrome.runtime.sendMessage({ type: "voiceShouldListen" });
      if (response?.listening) {
        startListening({ resumed: true });
      }
    } catch (error) {
      AdaptiFlowLog.warning("Could not check the voice state:", error.message);
    }
  }

  function stopListening() {
    const wasListening = listening;
    listening = false;
    clearInterval(watchdogTimer);
    pendingInterim = null;
    recognition?.abort();
    recognition = null;
    reportListening(false);
    if (wasListening) {
      say("microphoneOff");
    }
    renderState();
  }

  function toggleListening() {
    if (listening) {
      stopListening();
    } else {
      startListening();
    }
  }

  function useLanguage(languageName) {
    if (activeLanguage === languageName) {
      return;
    }
    const changed = activeLanguage !== null;
    activeLanguage = languageName;
    if (changed && listening) {
      languageIndex = 0;
      pendingInterim = null;
      recognition?.abort();
    }
  }

  function showHelp() {
    const list = document.createElement("ul");
    for (const line of helpLines[language()]) {
      const item = document.createElement("li");
      item.textContent = line;
      list.append(item);
    }
    AdaptiFlow.motor.announce(message("helpTitle"), list);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      resumeIfNeeded();
    } else {
      suspendListening();
    }
  });
  window.addEventListener("pagehide", suspendListening);
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) {
      resumeIfNeeded();
    }
  });

  AdaptiFlow.voice = {
    toggleListening,
    startListening,
    stopListening,
    resumeIfNeeded,
    runCommand,
    useLanguage,
    showHelp,
    normalizePhrase,
    isListening: () => listening
  };
})();

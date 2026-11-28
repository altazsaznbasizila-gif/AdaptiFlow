const AdaptiFlowModules = {

  dyslexiaFont: {
    getCss(settings) {
      const spacing = settings.letterSpacing ?? 0.05;
      const lineHeight = settings.lineHeight ?? 1.6;
      return `
        html, html *:not([class*="icon"]):not([class*="fa-"]):not([class*="material-icons"]):not([class^="mdi-"]) {
          font-family: Verdana, Tahoma, sans-serif !important;
          letter-spacing: ${spacing}em !important;
          line-height: ${lineHeight} !important;
        }
      `;
    }
  },

  reduceMotion: {
      getCss() {
        return `
          *, *::before, *::after {
            animation-duration: 0.001ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.001ms !important;
            scroll-behavior: auto !important;
          }
        `;
      }
    },

    lightSensitivity: {
      getCss(settings) {
        const brightness = settings.brightness ?? 0.8;
        const warmth = settings.warmth ?? 0.15;
        return `
          html {
            filter: brightness(${brightness}) sepia(${warmth}) !important;
          }
        `;
      }
    }
};

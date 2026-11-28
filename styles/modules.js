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

  highContrast: {
    getCss() {
      return `
        html, html *:not(img):not(svg):not(video):not(canvas) {
          background-color: #ffffff !important;
          color: #000000 !important;
        }
        a, a * {
          color: #0000EE !important;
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
  }

};

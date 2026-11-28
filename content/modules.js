// content/modules.js
//
// Each module knows how to turn ONE accessibility feature on and off.
// Pattern: enable(settings) injects a <style> tag; disable() removes it.
// Safe to call enable() more than once — it never stacks duplicate styles.

function af_injectStyle(id, css) {
  af_removeStyle(id);
  const style = document.createElement("style");
  style.id = id;
  style.textContent = css;
  document.documentElement.appendChild(style);
}

function af_removeStyle(id) {
  const existing = document.getElementById(id);
  if (existing) existing.remove();
}

const AdaptiFlowModules = {

  dyslexiaFont: {
    styleId: "af-style-dyslexia-font",
    enable(settings) {
      const spacing = settings.letterSpacing ?? 0.05;
      const lineHeight = settings.lineHeight ?? 1.6;
      af_injectStyle(this.styleId, `
        html, html * {
          font-family: Verdana, Tahoma, sans-serif !important;
          letter-spacing: ${spacing}em !important;
          line-height: ${lineHeight} !important;
        }
      `);
    },
    disable() {
      af_removeStyle(this.styleId);
    }
  },

  highContrast: {
    styleId: "af-style-high-contrast",
    enable() {
      af_injectStyle(this.styleId, `
        html, html * {
          background-color: #ffffff !important;
          color: #000000 !important;
          filter: contrast(1.2) !important;
        }
        a, a * {
          color: #0000EE !important;
        }
      `);
    },
    disable() {
      af_removeStyle(this.styleId);
    }
  },

  reduceMotion: {
    styleId: "af-style-reduce-motion",
    enable() {
      af_injectStyle(this.styleId, `
        *, *::before, *::after {
          animation-duration: 0.001ms !important;
          animation-iteration-count: 1 !important;
          transition-duration: 0.001ms !important;
          scroll-behavior: auto !important;
        }
      `);
    },
    disable() {
      af_removeStyle(this.styleId);
    }
  }

};

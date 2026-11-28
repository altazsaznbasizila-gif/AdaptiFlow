const AdaptiFlowProfiles = {

  none: {
    name: "Off",
    modules: {}
  },

  "dyslexia-default": {
    name: "Dyslexia",
    modules: {
      dyslexiaFont: { letterSpacing: 0.05, lineHeight: 1.6 },
      reduceMotion: {}
    }
  },

  "high-contrast": {
    name: "High Contrast",
    modules: {
      highContrast: {}
    }
  },

  "motion-sensitive": {
    name: "Reduce Motion",
    modules: {
      reduceMotion: {}
    }
  }

};

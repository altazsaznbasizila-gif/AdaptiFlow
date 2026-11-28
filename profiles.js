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

  "light-sensitivity": {
    name: "Light Sensitivity (Photophobia)",
    modules: {
      lightSensitivity: { brightness: 85, contrast: 90, sepia: 15 },
      reduceMotion: {}
    }
  }

};

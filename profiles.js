// profiles.js
//
// Pure data. No functions, no logic — just "when this profile is active,
// these modules should be on, with these settings."
//
// IMPORTANT: every key inside "modules" must exactly match a module ID
// defined in content/modules.js, or content.js will skip it and warn
// in the console.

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

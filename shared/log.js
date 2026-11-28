globalThis.AdaptiFlowLog = {
  prefix: "[AdaptiFlow]",

  information(...details) {
    console.log(this.prefix, ...details);
  },

  warning(...details) {
    console.warn(this.prefix, ...details);
  },

  error(...details) {
    console.error(this.prefix, ...details);
  }
};

const AdaptiFlowLog = {
  PREFIX: "[AdaptiFlow]",

  info(...args) {
    console.log(this.PREFIX, ...args);
  },
  warn(...args) {
    console.warn(this.PREFIX, ...args);
  },
  error(...args) {
    console.error(this.PREFIX, ...args);
  }
};

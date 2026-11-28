(() => {
  const AdaptiFlow = globalThis.AdaptiFlow;
  const filterIdentifier = "adaptiflow-color-correction";

  function removeFilterDefinition() {
    document.querySelector(`svg[${AdaptiFlow.interfaceAttribute}="color-filter"]`)?.remove();
  }

  AdaptiFlow.modules.colorCorrection = {
    apply(options) {
      const values = AdaptiFlowColorMatrices.valuesFor(options.type, options.strength);
      if (!values) {
        this.stop();
        return;
      }
      AdaptiFlowColorMatrices.ensureFilterDefinition(document, filterIdentifier, values, AdaptiFlow.interfaceAttribute);
      AdaptiFlow.setFilterPart("colorVision", `url(#${filterIdentifier})`);
    },

    stop() {
      AdaptiFlow.setFilterPart("colorVision", null);
      removeFilterDefinition();
    }
  };

  AdaptiFlow.modules.monochromeFilter = {
    apply() {
      AdaptiFlow.setFilterPart("colorVision", "grayscale(1) contrast(1.15)");
    },

    stop() {
      AdaptiFlow.setFilterPart("colorVision", null);
    }
  };
})();

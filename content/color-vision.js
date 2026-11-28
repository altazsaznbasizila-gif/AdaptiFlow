(() => {
  const AdaptiFlow = globalThis.AdaptiFlow;
  const filterIdentifier = "adaptiflow-color-correction";
  const svgNamespace = "http://www.w3.org/2000/svg";

  const correctionMatrices = {
    protanopia: [
      [1, 0, 0],
      [0.3, 0.7, 0],
      [0.2, -0.2, 1]
    ],
    deuteranopia: [
      [1.2, -0.2, 0],
      [0.2, 0.8, 0],
      [-0.2, 0.5, 0.7]
    ],
    tritanopia: [
      [1, 0, 0],
      [-0.3, 0.8, 0.5],
      [0, 0, 1]
    ]
  };

  function blendWithIdentity(matrix, strength) {
    return matrix.map((row, rowIndex) =>
      row.map((value, columnIndex) => {
        const identityValue = rowIndex === columnIndex ? 1 : 0;
        return identityValue + (value - identityValue) * strength;
      })
    );
  }

  function toColorMatrixValues(matrix) {
    const colorRows = matrix.map((row) => [...row, 0, 0].map((value) => value.toFixed(4)).join(" "));
    return [...colorRows, "0 0 0 1 0"].join(" ");
  }

  function ensureFilterDefinition(values) {
    let svg = document.querySelector(`[${AdaptiFlow.interfaceAttribute}="color-filter"]`);
    if (!svg) {
      svg = document.createElementNS(svgNamespace, "svg");
      svg.setAttribute(AdaptiFlow.interfaceAttribute, "color-filter");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("style", "position: absolute !important; width: 0 !important; height: 0 !important; overflow: hidden !important;");
      const filter = document.createElementNS(svgNamespace, "filter");
      filter.id = filterIdentifier;
      filter.setAttribute("color-interpolation-filters", "sRGB");
      const colorMatrix = document.createElementNS(svgNamespace, "feColorMatrix");
      colorMatrix.setAttribute("type", "matrix");
      filter.append(colorMatrix);
      svg.append(filter);
      document.documentElement.append(svg);
    }
    svg.querySelector("feColorMatrix").setAttribute("values", values);
  }

  AdaptiFlow.modules.colorCorrection = {
    apply(options) {
      const matrix = correctionMatrices[options.type];
      if (!matrix) {
        this.stop();
        return;
      }
      ensureFilterDefinition(toColorMatrixValues(blendWithIdentity(matrix, options.strength / 100)));
      AdaptiFlow.setFilterPart("colorVision", `url(#${filterIdentifier})`);
    },

    stop() {
      AdaptiFlow.setFilterPart("colorVision", null);
      document.querySelector(`[${AdaptiFlow.interfaceAttribute}="color-filter"]`)?.remove();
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

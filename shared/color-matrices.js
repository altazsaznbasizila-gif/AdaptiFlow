(() => {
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

  function valuesFor(type, strengthPercent) {
    const matrix = correctionMatrices[type];
    return matrix ? toColorMatrixValues(blendWithIdentity(matrix, strengthPercent / 100)) : null;
  }

  function ensureFilterDefinition(documentToUse, filterIdentifier, values, marker) {
    const svgNamespace = "http://www.w3.org/2000/svg";
    let svg = documentToUse.querySelector(`svg[${marker}]`);
    if (!svg) {
      svg = documentToUse.createElementNS(svgNamespace, "svg");
      svg.setAttribute(marker, "color-filter");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("style", "position: absolute !important; width: 0 !important; height: 0 !important; overflow: hidden !important;");
      const filter = documentToUse.createElementNS(svgNamespace, "filter");
      filter.id = filterIdentifier;
      filter.setAttribute("color-interpolation-filters", "sRGB");
      const colorMatrix = documentToUse.createElementNS(svgNamespace, "feColorMatrix");
      colorMatrix.setAttribute("type", "matrix");
      filter.append(colorMatrix);
      svg.append(filter);
      documentToUse.documentElement.append(svg);
    }
    svg.querySelector("feColorMatrix").setAttribute("values", values);
    return svg;
  }

  globalThis.AdaptiFlowColorMatrices = { valuesFor, ensureFilterDefinition };
})();

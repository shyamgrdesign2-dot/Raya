export default {
  plugins: ['stylelint-declaration-strict-value'],
  ignoreFiles: ['src/styles.css', 'src/styles/**', 'src/tokens/**', 'src/app/styles/{index,legacy,flow}.css'],
  rules: {
    'color-no-hex': true,
    'declaration-no-important': true,
    'scale-unlimited/declaration-strict-value': [
      ['/color$/', 'fill', 'stroke', 'box-shadow', 'border-radius', 'z-index', 'font-size', 'gap', 'margin', 'padding'],
      { ignoreValues: ['0', 'none', 'inherit', 'currentColor', 'transparent', 'auto', 'revert-layer'] },
    ],
  },
}

// Configuracao minima: so as regras recomendadas do ESLint (sem plugins extras instalados).
module.exports = {
  root: true,
  env: { browser: true, es2022: true, node: true },
  parserOptions: { ecmaVersion: 'latest', sourceType: 'module', ecmaFeatures: { jsx: true } },
  extends: ['eslint:recommended'],
  ignorePatterns: ['dist', 'node_modules'],
  rules: {
    // Sem eslint-plugin-react o ESLint nao enxerga uso de variaveis dentro do JSX.
    'no-unused-vars': 'off',
  },
}

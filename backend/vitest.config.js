// Vitest configuration.
// `globals: true` makes describe / it / expect available in test files
// without importing them — the common, beginner-friendly setup.
const { defineConfig } = require('vitest/config');

module.exports = defineConfig({
  test: {
    globals: true,
  },
});

import { defineConfig } from "vitest/config";

// The Vitest defaults for all packages. The `ts:test` task in mise.toml gives this file to each
// run. A package that needs more, such as a browser environment, has a config of its own and
// merges this one.
export default defineConfig({
  test: {
    // A suite that starts a real harness in `beforeAll` needs the same margin as `testTimeout`.
    hookTimeout: 30_000,
    // A package with no test is an error, not a pass.
    passWithNoTests: false,
    // The default of 5 seconds is smaller than the waits that real suites declare. The generic
    // timeout message then hides the assertion that says what failed. A test that passes never
    // spends the budget.
    testTimeout: 30_000,
  },
});

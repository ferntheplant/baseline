import { effectNative, recommended } from "@effect/tsgo/oxlint-presets";
import { defineConfig } from "oxlint";
import antiSlop from "ultracite/oxlint/anti-slop";
import core from "ultracite/oxlint/core";
import vitest from "ultracite/oxlint/vitest";

// The lint rules for all TypeScript and JavaScript in the repository. Ultracite's presets hold
// the rule set: `core` for TypeScript, `vitest` for test files, and `anti-slop` for patterns with
// low evidence, such as a type assertion with no reason. This file holds only what is particular
// to this repository. A rule changes here, with a comment that says why, and never by an inline
// suppression. BASELINE.md, "Lint presets", lists the presets for each framework.
//
// Oxlint uses the config that is nearest to each file. A package that needs more presets, such as
// a React app, has a config of its own that extends this one.

// The projects written in Effect, held to Effect's lint presets: `recommended`, plus
// `effectNative`, which bans the platform escape hatches (`node:` imports, global `console`,
// `Date`, and `process.env`, and `JSON.parse` in place of Schema). The rules apply to these
// globs only, because they would also flag the plain Node code of tools/workspace-conventions.
// The rules need the Oxlint patch that `prepare` in package.json applies (BASELINE.md, "Effect").
const EFFECT_PACKAGES = ["packages/**", "tools/verify-agent/**"];

// Ultracite's vitest preset, taught that @effect/vitest's `it.effect` and the functions like it
// are test blocks too. An `overrides` entry of an extended preset wins over this config's own
// `overrides`, so the rule changes in the preset.
const NO_STANDALONE_EXPECT: [
  "error",
  { additionalTestBlockFunctions: string[] },
] = [
  "error",
  {
    additionalTestBlockFunctions: [
      "it.effect",
      "it.live",
      "it.flakyTest",
      "it.prop",
    ],
  },
];

const vitestWithEffect = {
  ...vitest,
  overrides: (vitest.overrides ?? []).map((override) => ({
    ...override,
    rules: {
      ...override.rules,
      "vitest/no-standalone-expect": NO_STANDALONE_EXPECT,
    },
  })),
};

export default defineConfig({
  // Oxlint does not take `env` and `ignorePatterns` from an extended preset, so this config names
  // them itself.
  env: core.env,
  extends: [core, vitestWithEffect, antiSlop],
  // Ultracite's list (dependencies, build output, lockfiles), and the cache of TanStack.
  ignorePatterns: [...(core.ignorePatterns ?? []), "**/.tanstack"],
  options: {
    maxWarnings: 0,
    // The rules that need types run, and Oxlint also reports each type error of a file that it
    // lints. So `lint` is also the type check, and no separate `tsc` run is necessary.
    typeAware: true,
    typeCheck: true,
  },
  overrides: [
    {
      files: EFFECT_PACKAGES,
      plugins: [
        ...(recommended.plugins ?? []),
        ...(effectNative.plugins ?? []),
      ],
      rules: {
        ...recommended.rules,
        ...effectNative.rules,
        // Effect v4 marks each platform module as unstable (processes, files, paths, the Node
        // runtime, @effect/vitest), and no stable module replaces them. The catalog pins the
        // Effect packages exactly instead, so a breaking change arrives as a reviewed upgrade.
        "effecttsgo/unstable-api-usage": "off",
        // These rules ask for `effect/Array` and `effect/String` in place of each native method,
        // such as `.filter`, `.join`, and `.trim`. The native methods are clear and need no import,
        // and the Effect forms add no safety to these calls.
        "effecttsgo/prefer-effect-array": "off",
        "effecttsgo/prefer-effect-string": "off",
        // Ultracite rules that misread Effect code. `Effect.gen` and `Effect.fn` take anonymous
        // generators by convention, and `Effect.fn` names the span itself. Effect's API takes
        // callbacks and has no `await`. `Effect.forEach(items, f, options)` is not an array
        // method with a `thisArg`.
        "func-names": "off",
        "promise/prefer-await-to-callbacks": "off",
        "unicorn/no-array-method-this-argument": "off",
        // `Schema.TaggedError<T>()(tag, fields)` makes an error class. It does not make or throw
        // an error, so the rule that wants `new` before an error misreads it.
        "unicorn/throw-new-error": "off",
      },
    },
  ],
  rules: {
    // fallow fails on an import cycle, across the graph of the full workspace.
    "import/no-cycle": "off",
    "no-restricted-imports": [
      "error",
      {
        patterns: [
          {
            group: ["../**/*"],
            message: "Use absolute imports (unless import is sibling)",
          },
        ],
      },
    ],
  },
});

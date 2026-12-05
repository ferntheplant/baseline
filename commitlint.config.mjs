// Rules for commit messages and for pull request titles. The `commit-msg` git hook and CI apply
// them. mise installs commitlint, and `@commitlint/config-conventional` comes with that install,
// so the root package.json needs no dependency for it.
export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    // A subject can start with an uppercase letter, for example a name or an acronym.
    "subject-case": [0],

    "type-enum": [
      2,
      "always",
      [
        "feat",
        "fix",
        "deps",
        "docs",
        "style",
        "refactor",
        "perf",
        "test",
        "build",
        "ci",
        "chore",
        "revert",
        "misc",
      ],
    ],
  },
};

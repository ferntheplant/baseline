import { defineConfig } from "oxfmt";
import ultracite from "ultracite/oxfmt";

// The format style for each file type that Oxfmt knows: TypeScript, JavaScript, JSON, YAML,
// TOML, Markdown, and CSS. The style is Ultracite's preset with no change.
export default defineConfig({
  ...ultracite,
  ignorePatterns: [
    ...(ultracite.ignorePatterns ?? []),
    "**/.tanstack",
    // mise writes these files.
    "mise.lock",
    ".mise/**",
    // Skills that the repository copied from other repositories (`.agents/vendored-skills.jsonc`).
    // A new format makes each changed line a local edit, and that edit then conflicts with each
    // upstream change to the line when `/rebaseline` merges it.
    ".agents/skills/**",
    // A merge message template is not Markdown: each line is a part of the commit message, and
    // the formatter would join the lines into one paragraph.
    ".forgejo/default_merge_message/**",
  ],
});

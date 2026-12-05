# Baseline

This repo's toolchain comes from [baseline](https://github.com/ferntheplant/baseline). This file says what each part is, how to work with it, and why it is set up this way. The file belongs to baseline, and `/rebaseline` keeps it current. The project's own documentation goes in `README.md`.

[mise](https://mise.jdx.dev/) installs every tool that the repository uses, at an exact version, and runs its tasks. You install mise by hand. mise installs the rest.

## Set up a fresh machine or a fresh clone

You need git and a network connection.

1. Install mise. The [mise install guide](https://mise.jdx.dev/installing-mise.html) gives the command for each system. This repository needs the mise version in `min_version` in [`mise.toml`](./mise.toml), or a later one. `mise self-update` gets the newest version.
2. Activate mise in your shell. The [mise guide](https://mise.jdx.dev/getting-started.html) gives the line for each shell. For zsh, add `eval "$(mise activate zsh)"` to `~/.zshrc`. Then open a new shell.
3. Clone the repository, and go to its root.
4. Trust the config of the repository. mise does not read the tasks and the hooks of a config before this step.

   ```sh
   mise trust
   ```

5. Install the tools, the git hooks, and the TypeScript dependencies:

   ```sh
   mise install
   ```

6. Make sure that the setup works:

   ```sh
   mise run ci
   ```

Steps 1 and 2 are necessary one time for each machine. Steps 3 to 6 are necessary for each clone.

`mise install` does three things:

1. It installs each tool in [`mise.toml`](./mise.toml), at the version and the checksum in [`mise.lock`](./mise.lock).
2. It runs `hk install --mise`, which adds the git hooks to the git config of the clone.
3. It runs `pnpm install`, which installs the TypeScript dependencies from `pnpm-lock.yaml`. pnpm also links the agent skills of fallow and Ultracite into `.agents/skills/`, and the `prepare` script patches Oxlint for the Effect rules ([Effect](#effect)).

Run `mise install` again after a pull that changes `mise.toml` or `pnpm-lock.yaml`.

A clone that a Vite+ version of baseline set up has `core.hooksPath` in its git config, and hk does not install its hooks over it. Run `git config --unset core.hooksPath` one time in such a clone, then `mise install`.

## What's in the box

| File | What it settles |
| --- | --- |
| [`mise.toml`](./mise.toml) | Each tool and its exact version, the task templates, and the tasks of the root |
| [`mise.lock`](./mise.lock), `.mise/locks/` | The checksum and the download URL of each tool, for macOS on ARM and Linux on x64 and ARM |
| [`hk.pkl`](./hk.pkl) | The git hooks, and the file checks of `mise run check`; see [What runs where](#what-runs-where) |
| [`oxlint.config.ts`](./oxlint.config.ts) | Lint and type check, from Ultracite's presets; see [Lint presets](#lint-presets) |
| [`oxfmt.config.ts`](./oxfmt.config.ts) | The format style, from Ultracite's preset |
| [`vitest.config.ts`](./vitest.config.ts) | The Vitest defaults of each package |
| [`tsconfig.json`](./tsconfig.json) | Strict TypeScript, bundler resolution, and only the syntax that Node runs with no build step |
| [`pnpm-workspace.yaml`](./pnpm-workspace.yaml) | The workspace globs, and the dependency catalog at exact versions; see [Dependency versions](#dependency-versions) |
| [`commitlint.config.mjs`](./commitlint.config.mjs) | Conventional Commits, with the allowed type list |
| [`lychee.toml`](./lychee.toml) | The link check of the Markdown files, for links inside the repository only |
| [`_typos.toml`](./_typos.toml) | Spell-check exceptions |
| [`fallow.toml`](./fallow.toml) | Dead-code, duplication, and complexity analysis |
| [`.forgejo/workflows/`](./.forgejo/workflows/) | CI; see [What runs where](#what-runs-where) |
| [`.forgejo/jactionlint.yaml`](./.forgejo/jactionlint.yaml) | The lint config of the workflows |
| [`.forgejo/default_merge_message/SQUASH_TEMPLATE.md`](./.forgejo/default_merge_message/SQUASH_TEMPLATE.md) | The squash commit's message; see [Manual Forgejo settings](#3-squash-merge-only-with-the-prs-title-and-description) |
| [`packages/example/`](./packages/example/) | A sample Effect package: a service, a layer, a Schema, a typed error, and its tests |
| [`tools/verify-agent/`](./tools/verify-agent/) | `mise run verify:agent`: the gate condensed for agents, written in Effect. Keep it. |
| [`tools/workspace-conventions/`](./tools/workspace-conventions/) | Tests that hold each package to the shared tasks, and each version to an exact pin. Keep it. |
| [`ABSTRACT.md`](./ABSTRACT.md), [`CONTEXT.md`](./CONTEXT.md) | What the project is, and what its words mean |
| [`AGENTS.md`](./AGENTS.md) | Agent instructions. `CLAUDE.md` is a symlink to it. |
| [`.agents/`](./.agents/) | Agent skills and the Claude Code hook. `.claude` is a symlink to it. |

## Layout

| Directory | Content |
| --- | --- |
| `apps/` | Things that run, such as a web app or a server. Each app has a `build`. |
| `packages/` | Libraries. A library has no build: it exports its source. |
| `tools/` | Tooling for the repository itself |

Each directory in `apps/`, `packages/`, and `tools/` is a project. A project has a `package.json`, and pnpm treats it as a package of the workspace. A project also has a `mise.toml` with its tasks.

## Tasks

A mise task is the one place that says how a verb runs. A `package.json` has no `scripts`. The root keeps one: `prepare`, which pnpm runs after each install ([Effect](#effect)).

```sh
mise run ci                           # each check that CI runs
mise run verify:agent                 # for an AI agent: format, then each check that CI runs, with short output
mise run '//...:test'                 # the tests of each project
mise run '//...:lint'                 # the lint and the type check of each project
mise run //packages/example:test      # one task of one project
mise run test                         # in the directory of a project: its own task
mise tasks ls --all                   # each task
```

A project takes a verb from a template in the root [`mise.toml`](./mise.toml):

```toml
[tasks.test]
extends = "ts:test"

[tasks.lint]
extends = "ts:lint"

[tasks.fmt]
extends = "ts:fmt"
```

An app also takes `ts:build` and `ts:dev`. They run `vite build` and the Vite dev server, so the app has a `vite.config.ts`. The first app also adds `//...:build` to the `ci` task: `mise run '//...:build'` fails when no project has a `build`, so `ci` names it only when one exists. `tools/workspace-conventions` fails when `ci` and the projects disagree.

A task that is not one of the shared verbs has a namespace in its name, for example `db:migrate`.

`verify:agent` is the gate for an AI agent. [`tools/verify-agent`](./tools/verify-agent/) runs `hk fix --all`, and then it runs `ci`. It prints `verify: ok`, or the output of each task that failed. When it omits lines of a long output, it saves the full output in `node_modules/.cache/verify-agent/`, and it prints the path of the file.

## What runs where

| Check | git hooks | `mise run ci` | CI |
| --- | --- | --- | --- |
| gitleaks | staged changes | work tree | work tree, and each commit of the PR |
| typos, lychee, jactionlint, Oxfmt | staged files | all files | all files |
| Oxlint (lint and type check) |  | each project | each project |
| the tests of each project |  | yes | yes |
| fallow |  | whole workspace | whole workspace |
| commitlint | `commit-msg` |  | each PR commit, and the PR title |
| PR description of 40 characters or more |  |  | each PR |

hk runs two git hooks. `pre-commit` runs the file checks on the staged files, and `commit-msg` runs commitlint. Each of these checks needs one file at a time, so a hook stays fast. Lint, tests, and fallow need the full project, so they are mise tasks, and CI runs them.

A hook does not change your files. These commands run the same checks by hand:

```sh
hk check        # check the files that you changed
hk check --all  # check all files
hk fix          # format the files, and apply the fixes that typos and jactionlint have
```

lychee checks only the links between the files of the repository, and their `#anchors`. It makes no network request (`offline = true` in [`lychee.toml`](./lychee.toml)): a website can limit the request rate of a CI runner, and a correct link then fails.

## Lint presets

The lint rules and the format style come from [Ultracite](https://www.ultracite.ai/)'s Oxlint and Oxfmt presets, which [`oxlint.config.ts`](./oxlint.config.ts) extends: `core` for TypeScript, `vitest` for test files, and `anti-slop`, which rejects patterns with low evidence (a type assertion with no reason, `unknown` in a signature, `typeof` checks outside a type guard, module mocks). The config itself holds only what is particular to this repository. Where a preset and the config disagree, the preset wins: an `overrides` entry in an extended preset beats the same rule in the config's own `overrides`.

Each framework preset is opt-in, so a project adds the presets for what it uses. Oxlint uses the config that is nearest to each file, so an app with a framework has an `oxlint.config.ts` of its own that extends the root config:

| Project uses | Add to `extends` | Also needs |
| --- | --- | --- |
| React | `react` from `ultracite/oxlint/react` | nothing |
| Next.js | `react`, and `next` from `ultracite/oxlint/next` | nothing |
| TanStack Router or Start | `react`, and `tanstack` from `ultracite/oxlint/tanstack` | nothing |
| Tailwind | `shadcn` from `ultracite/oxlint/shadcn` | `@shadcn/lint` installed; the preset's header covers its settings |
| Effect | nothing: the root config applies Effect's rules to each package in `packages/` | see [Effect](#effect) |

```ts
import { defineConfig } from "oxlint";
import react from "ultracite/oxlint/react";

import root from "../../oxlint.config.ts";

export default defineConfig({
  // Oxlint does not take these two from an extended config.
  env: root.env,
  ignorePatterns: root.ignorePatterns,
  extends: [root, react],
});
```

Ultracite has presets for other frameworks too (Vue, Svelte, Astro, Angular, and more); the [`ultracite/oxlint/*` exports](https://github.com/haydenbleasel/ultracite/tree/main/packages/cli/config/oxlint) list them, each with a header that says what it needs.

`mise run lint` (or the `lint` task of a project) is also the type check: Oxlint reports each type error of a file that it lints.

## Effect

TypeScript here is written in [Effect](https://effect.website/) v4. [`packages/example`](./packages/example/) shows the pattern, and [`tools/verify-agent`](./tools/verify-agent/) is a real program in it.

| Tool | What it does |
| --- | --- |
| `effect` | The library. Its npm package also ships `AGENTS.md` and `ai-docs/`, the documentation for agents that matches the installed version. |
| `@effect/platform-node` | The Node runtime, file system, and child processes, for a program that runs |
| `@effect/vitest` | `it.effect` and the functions like it, which run a test as an Effect |
| `@effect/tsgo` | The Effect language service for the editor, and the Effect lint rules for Oxlint |

**The lint rules.** [`oxlint.config.ts`](./oxlint.config.ts) applies Effect's `recommended` and `effectNative` presets to the globs in `EFFECT_PACKAGES`: each package in `packages/`, and `tools/verify-agent`. `effectNative` bans the platform escape hatches, such as `node:` imports and `JSON.parse` in place of Schema. The comments in the config say which rules are off, and why. To write another project in Effect, add its glob there.

**The patch.** Stock Oxlint has no Effect rules. `effect-tsgo patch --no-typescript --oxlint` swaps in builds of Oxlint and tsgolint that have them, as [Ultracite's Effect guide](https://www.ultracite.ai/docs/configuration#effect-oxlint) sets it up. The `prepare` script of the root `package.json` runs it after each `pnpm install`, in CI too. The patch renames the original binaries to `*.original`, so the shared pnpm store is not changed, and `effect-tsgo unpatch --no-typescript --oxlint` restores them. An unpatched Oxlint rejects the whole config with `Unknown plugin: 'effecttsgo'`. An Oxlint outside the repository, such as one in a global mise config, is unpatched, so run Oxlint through the tasks.

**Versions that move together.** Each `@effect/tsgo` release supports a fixed list of Oxlint, oxlint-tsgolint, and TypeScript versions (the _Supported Package Versions_ table of its README), and an unsupported version fails the patch. Ultracite's presets name each rule, and a preset with a rule that the installed Oxlint lacks fails to load (`Rule '…' not found in plugin '…'`). So upgrade these five catalog entries together: `@effect/tsgo`, `oxlint`, `oxlint-tsgolint`, `typescript`, and `ultracite`. The Effect packages themselves can move on their own, but read the changelog: v4 marks its platform modules as unstable APIs that can change between versions.

**The editor.** `effect-tsgo setup` installs the Effect language service. The plugin entry in [`tsconfig.json`](./tsconfig.json) sets `"diagnostics": false`, so Oxlint reports each Effect diagnostic one time. Make the editor use the TypeScript version of the workspace.

## Dependency versions

**Tools.** Each tool has an exact version in [`mise.toml`](./mise.toml), and [`mise.lock`](./mise.lock) holds its checksum for each platform. CI installs with `--locked`, so it refuses a tool that is not in `mise.lock`. To add a tool, or to change the version of a tool:

```sh
mise use <tool>             # the newest version that is 3 days old or older
mise use <tool>@<version>   # an exact version
```

The command writes the exact version to `mise.toml`, and it updates `mise.lock` for all three platforms. Commit the two files together. The version of hk is also in the two URLs at the top of [`hk.pkl`](./hk.pkl). Change those URLs when you change the version of hk.

**TypeScript dependencies.** Each version is exact, and it lives in the catalog in [`pnpm-workspace.yaml`](./pnpm-workspace.yaml). A package depends on `catalog:`, or on `workspace:*` for a package of this repository. To add a dependency, run `pnpm add <name>` in the package. pnpm writes the exact version to the catalog, and `catalog:` to the `package.json`. [`tools/workspace-conventions`](./tools/workspace-conventions/) fails the gate otherwise.

**Release age.** A new release can carry malicious code that nobody has found yet. So mise and pnpm refuse a version that is less than 3 days old: `minimum_release_age` in `mise.toml`, and `minimumReleaseAge` in `pnpm-workspace.yaml`. pnpm also checks each entry of `pnpm-lock.yaml`, so CI fails for a lockfile with a newer version. mise applies its rule only when it chooses the version, so give `mise use` an exact version only when that version is 3 days old or older. For an urgent fix, such as a security patch, add the package to `minimumReleaseAgeExclude` in `pnpm-workspace.yaml`, with a comment that says why.

Nothing bumps the versions on a schedule. Upgrade them by hand, and keep the five entries of [Effect](#effect) together.

## AI agents

[`AGENTS.md`](./AGENTS.md) holds the instructions for an AI agent, and `.agents/skills/` holds the skills. `CLAUDE.md` is a symlink to `AGENTS.md`, and `.claude` is a symlink to `.agents`, so Claude Code and each tool that reads `AGENTS.md` get the same files.

| Skills | Source | How to update |
| --- | --- | --- |
| `agent-browser`, `codebase-design`, `grilling`, `pr`, `research`, `wait-what`, `wizard`, `writing-for-agents` | A copy from a different repository, with local edits | [Taking upstream changes](#taking-upstream-changes) |
| `fallow`, `ultracite` | A link to the package in `node_modules`, which pnpm makes | Change the version of the package in the catalog |
| `rebaseline` | Baseline | `/rebaseline` |

**Skills from a package.** `permissions` in `pnpm-workspace.yaml` approves the skills that a dependency ships. `pnpm install` then links each one from `.agents/skills/`, and it lists the links in `.agents/skills/.gitignore`. The skill always agrees with the installed version of its tool.

**The tools in the shell of an agent.** An agent runs each command in a shell that is not interactive, so `mise activate` in your shell profile does not run there. Without help, the agent gets the tools of your global mise config, and it does not find the TypeScript tools.

- **Claude Code.** [`.agents/settings.json`](./.agents/settings.json) has a hook that runs when a session starts. The hook makes Claude Code source [`.agents/hooks/mise-env.sh`](./.agents/hooks/mise-env.sh) before each command. That file runs `mise hook-env`, which is the command that `mise activate` runs before each prompt. The agent then gets the tools and the environment of `mise.toml`. The [mise guide for coding agents](https://mise.jdx.dev/agents.html) describes this setup.
- **Other agents.** Add the [mise shims](https://mise.jdx.dev/dev-tools/shims.html) to the `PATH` of your login profile. The shims do not set the environment of `mise.toml`, so the TypeScript tools are not on `PATH`. `AGENTS.md` tells an agent to put `mise x --` before a command when the shell does not find a tool.

**The browser.** mise installs the `agent-browser` CLI. The CLI needs a Chrome of its own, which is a large download, so `mise install` does not get it. Run this command one time on a machine before an agent uses the browser:

```sh
agent-browser install
```

## Taking upstream changes

Some files here are copies of files maintained somewhere else, edited in place: the skills in `.agents/skills/` that came from other repos, and, in a repo generated from baseline, every file baseline owns. Each copy records its [**base**](./CONTEXT.md), the upstream commit it was last merged from. `/rebaseline`, the [`rebaseline`](./.agents/skills/rebaseline/SKILL.md) skill, takes upstream changes as a three-way merge from that base, so a local edit survives unless upstream changed the same lines:

```text
/rebaseline              # in a generated repo: take baseline's changes since .baseline.jsonc's base
/rebaseline skills       # take upstream changes into every skill in .agents/vendored-skills.jsonc
/rebaseline add <repo> <path>   # copy in a new skill and record it
```

Where both sides changed the same lines, the agent decides using the comment that explains each local edit in the manifest, and it brings conflicts it can't settle that way to you. So an edit to a copied file also gets a comment on its manifest entry saying why; an edit with no comment looks like drift, and the next merge may take upstream's version over it.

The skills arrive here already merged from their upstreams. One repo maintains them and publishes them, with their manifest, into baseline, so make a change to a skill there: the next publish replaces an edit made here. A repo generated from baseline takes skill updates with `/rebaseline`, like any other baseline file. `/rebaseline skills` is for a repo that maintains its own copies.

Each source's license is copied to [`.agents/licenses/`](./.agents/licenses/).

## Manual Forgejo settings

The repo lives on [Forgejo](https://forgejo.org/), and CI runs there on Forgejo Actions. A GitHub copy, if there is one, is a read-only mirror of the Forgejo repo and needs none of this.

CI needs a runner with the `ubuntu-latest` label, in an image with git, curl, python3, and Node, and an instance whose `DEFAULT_ACTIONS_URL` is `https://github.com`, since the workflows name their actions as GitHub does (`actions/checkout@<sha>`).

Three things live in repository settings rather than in this repo, so they have to be set once per repo after publishing.

### 1. Protect `main`

**Settings → Branches → Add new rule**

- **Protected branch name pattern**: `main`
- **Push**: **Disable push**, so every change reaches `main` through a PR. A protected branch also refuses force pushes and deletion.
- **Required approvals**: `0` if you work solo, and check **Dismiss stale approvals**
- **Enable status check**, with the patterns **`CI / validate (pull_request)`** and **`PR / describe (pull_request)`**: each is the workflow's name, the job id, and the event. A check only appears in the list after its workflow has run on a PR at least once, so push a first PR before adding them.
- **Block merge if pull request is outdated**

### 2. Delete the branch when a PR merges

**Settings → Repository → Pull requests**: check **Delete pull request branch after merge by default**.

### 3. Squash-merge only, with the PR's title and description

On the same page, uncheck every merge style except **Create squash commit**, and make it the **Default merge style**.

Squash-only merging keeps `main`'s history linear. The squash commit takes the PR title as its subject and the PR description as its body, so the description is what `main`'s history records about the change. That message comes from [`SQUASH_TEMPLATE.md`](./.forgejo/default_merge_message/SQUASH_TEMPLATE.md); without it, Forgejo's default body is only a `Reviewed-on:` link to the PR. The `PR` workflow fails a PR whose description has fewer than 40 characters, not counting HTML comments.

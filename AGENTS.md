# <Project>

## Where things live

| If you need | Read |
| --- | --- |
| What this project is | [`ABSTRACT.md`](./ABSTRACT.md) |
| What a word means | [`GLOSSARY.md`](./GLOSSARY.md) |
| How to set up a clone, and how the tools, tasks, hooks, and CI work | [`BASELINE.md`](./BASELINE.md) |

New writing goes to one of those homes from the start, and **nothing lives in two of them**.

## House rules

- **Conventional Commits, always**, for commits and PR titles alike. The allowed types are in [`commitlint.config.mjs`](./commitlint.config.mjs).
- **`mise run verify:agent` is the gate.** It formats the files, and runs each check that CI runs. It prints `verify: ok`, or only the output of each task that failed. When the report omits lines, the marker names the file with the full output. `mise run //<project>:<task>` runs one task of one project, for example `mise run //packages/example:test`.
- **Run a tool by its name**, such as `pnpm`, `oxlint`, or `fallow`. In Claude Code, a session hook puts the tools of `mise.toml` on `PATH` before each command. When a shell does not find a tool, or finds a different version of it, put `mise x --` before the command.
- **Put `:::` between two tasks in one command**: `mise run A ::: B`. Without it, mise gives `B` to `A` as an argument.
- **A verb is a mise task from a template**, in the `mise.toml` of its project: `test` and `lint` in each package, and `build` and `dev` in an app. A `package.json` has no `scripts`; the root keeps only `prepare`. A task that is not a shared verb has a namespace in its name, such as `db:migrate`. [`tools/workspace-conventions`](./tools/workspace-conventions/) holds the tests of these rules.
- **Internal packages export source.** `exports` points at `./src/index.ts`, and Node runs TypeScript with no build step. A package published to npm overrides `exports` under `publishConfig` with its `dist` entries.
- **A git hook does not change files.** Run `hk fix` to format the files that you changed.
- **A tool has an exact version in [`mise.toml`](./mise.toml).** `mise use <tool>@<version>` writes it, and it updates `mise.lock`. Commit the two files together.
- **A TypeScript dependency has an exact version in the catalog** in [`pnpm-workspace.yaml`](./pnpm-workspace.yaml). Run `pnpm add <name>` in the package: pnpm writes the catalog entry and `catalog:`.
- **A tool or a dependency is at least 3 days old.** When pnpm or mise refuses a version for its release age, use an older version. Add an exclusion only when the user approves it.
- **A lint rule changes in [`oxlint.config.ts`](./oxlint.config.ts), with a comment that says why**, never by an inline suppression. A change that brings in a framework (React, Tailwind, TanStack, …) adds its Ultracite preset in the same change; [`BASELINE.md`](./BASELINE.md)'s _Lint presets_ section lists them.
- **A gitleaks false positive goes in `.gitleaksignore`** by fingerprint.
- **A word that typos flags by error goes in [`_typos.toml`](./_typos.toml)**, with a comment that says what it is.
- **An edit to a copied file comments its manifest entry**, saying what changed and why. The copies are the skills in [`.agents/vendored-skills.jsonc`](./.agents/vendored-skills.jsonc) and, in a repo generated from baseline, every file `.baseline.jsonc` covers; `/rebaseline` settles merge conflicts by those comments.
- **The `fallow` and `ultracite` skills are links into `node_modules`.** pnpm makes them, so a skill agrees with the installed version of its tool. Change the version in the catalog, and leave the skill files as they are.
- **Delete the code that fallow reports as dead.** Only a file that the code loads at run time goes in [`fallow.toml`](./fallow.toml).

## TypeScript

- **Load the `ultracite` skill before you write or review TypeScript.** It has the code standards behind the lint presets. Where the skill names `ultracite check` and `ultracite fix`, run `mise run lint` (or the `lint` task of the package) and `hk fix`.
- **Read `node_modules/effect/AGENTS.md` before you write Effect code**, and look up an API in `node_modules/effect/ai-docs/` and the Effect source. Effect ships these documents with each release, so they match the installed version. Other copies of the Effect docs can describe Effect v3.
- **Load the `fallow` skill** before you delete an export, a file, or a dependency that looks unused, and when `mise run fallow` fails.

## Definition of done

A change is done when all of these conditions are true:

- A real entry point reaches its production path.
- Tests cover its success and each expected failure.
- `mise run verify:agent` prints `verify: ok` from a clean checkout.
- Each document that the change made false is correct again: a new term means a `GLOSSARY.md` entry, and a change in what the project is or is not means an `ABSTRACT.md` edit.

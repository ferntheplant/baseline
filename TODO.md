# To do

Work on baseline itself. A repository made from baseline does not get this file: `mise run init` deletes it, and `/rebaseline` excludes it.

- **Dependency updates.** The weekly bump workflow (`dependency-bumps.yml`, which ran taze and opened a PR) is gone. Find a better way to keep the versions current. It must cover the two places with versions: the pnpm catalog in `pnpm-workspace.yaml`, and the tools in `mise.toml` with `mise.lock`. It must also keep the 3-day release age, and move the five catalog entries that go together (BASELINE.md, "Effect") as one change.
- **Worktrees.** Decide how a clone makes and removes its git worktrees. T3 Code manages them today. Corinthian runs worktrunk from mise tasks, which is an option to look at.
- **Task cache.** Vite+ cached each step of the gate. mise caches a task only with its experimental artifact cache, so each run of `mise run ci` runs each check. Decide on the cache when that feature is stable.

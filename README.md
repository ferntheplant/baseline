# baseline

A template for a TypeScript monorepo: the toolchain every repo here starts from, already wired together. mise installs each tool and runs the tasks, hk runs the git hooks, and Ultracite's presets set the lint and format rules. Effect v4 is set up with its lint rules and a sample package. The dependency catalog has exact versions, CI runs one gate (`mise run ci`), and agent instructions and skills are in place.

[`BASELINE.md`](./BASELINE.md) says what each piece is and why. It ships into every generated repo, and `/rebaseline` keeps it current there. This README describes the template, and a generated repo replaces it with its own.

## Make a project from it

Set up the machine as [`BASELINE.md`](./BASELINE.md#set-up-a-fresh-machine-or-a-fresh-clone) describes. Then make the new repository in one of these ways. Each gives a new history with one commit, and keeps the symlinks:

- **Forgejo**: **Use this template** on the baseline repository.
- **GitHub**: `gh repo create <name> --template ferntheplant/baseline --clone`.
- **Plain git**: `git clone https://github.com/ferntheplant/baseline.git <name>`, then `rm -rf .git && git init` in the clone.

In the new repository, run:

```bash
mise trust
mise install
mise run init <name>
```

`init` renames the `@baseline/` packages to `@<name>/`, puts the name in the [`AGENTS.md`](./AGENTS.md) heading, and replaces this README with a stub. It also deletes [`TODO.md`](./TODO.md), which is the list of work on baseline itself, and then it deletes itself. It prints the steps that come next:

1. Fill in [`ABSTRACT.md`](./ABSTRACT.md) (what this project is, and what it is not), and start [`GLOSSARY.md`](./GLOSSARY.md) with the project's first terms.
2. Record which baseline commit the repo came from: run `/rebaseline init` in Claude Code, or ask another agent to run the init step of the `rebaseline` skill. It writes `.baseline.jsonc`, which is how the repo takes baseline's later changes; see [`BASELINE.md`](./BASELINE.md#taking-upstream-changes).
3. Rename or replace [`packages/example`](./packages/example/).
4. Run `mise run ci`, then make the first commit and push it to a new Forgejo repo.
5. Configure the [manual Forgejo settings](./BASELINE.md#manual-forgejo-settings). They cannot be committed.

## Manual settings of the template itself

Mark baseline as a template, so that **Use this template** appears: **Settings → Repository → Template repository** on Forgejo, and **Settings → General → Template repository** on the GitHub mirror.

// Each project is a mise project with the tasks that CI runs. CI runs `mise run '//...:lint'` and
// `mise run '//...:test'`, which reach only a project that defines the task. A project with no
// mise.toml, or with no such task, would pass CI with no check at all.

import { existsSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { packages, readText, root } from "./workspace.ts";

// The verbs that each TypeScript package defines. Only an app has a build.
const PACKAGE_VERBS = ["lint", "test"];

// The names of the tasks that a mise.toml defines with a `[tasks.<name>]` table. Each project
// defines a task in this form, with `extends` and the name of a template.
const tasksOf = (toml: string): string[] =>
  [...toml.matchAll(/^\[tasks\.(?:"(?<quoted>[^"]+)"|(?<bare>[\w-]+))\]/gmu)]
    .map((match) => match.groups?.quoted ?? match.groups?.bare ?? "")
    .toSorted();

// The tasks of a project. A project with no mise.toml defines none.
const projectTasks = (directory: string): string[] => {
  const file = path.join(directory, "mise.toml");

  return existsSync(path.join(root, file)) ? tasksOf(readText(file)) : [];
};

// The verbs that a project does not define.
const missing = (directory: string, verbs: readonly string[]): string[] => {
  const tasks = projectTasks(directory);

  return verbs.filter((verb) => !tasks.includes(verb));
};

// The `depends` list of the `ci` task in the root mise.toml.
const ciDepends = (toml: string): string[] => {
  const table = /^\[tasks\.ci\]\n(?<body>(?:(?!\[).*\n)*)/mu.exec(toml)?.groups
    ?.body;

  const list = /^depends = \[(?<items>[^\]]*)\]/mu.exec(table ?? "")?.groups
    ?.items;

  return [...(list ?? "").matchAll(/"(?<task>[^"]+)"/gu)].map(
    (match) => match.groups?.task ?? ""
  );
};

describe(tasksOf, () => {
  it("finds each task table, with a bare name or with a quoted name", () => {
    expect(
      tasksOf(
        '[tasks.test]\nextends = "ts:test"\n\n[tasks."db:migrate"]\nrun = "x"\n'
      )
    ).toStrictEqual(["db:migrate", "test"]);
  });

  it("ignores a table that is not a task", () => {
    expect(
      tasksOf('[env]\nA = "1"\n\n[task_templates."ts:test"]\n')
    ).toStrictEqual([]);
  });
});

describe(ciDepends, () => {
  it("reads the depends list of the ci task only", () => {
    expect(
      ciDepends(
        '[tasks.lint]\ndepends = ["x"]\n\n[tasks.ci]\ndescription = "y"\ndepends = ["check", "//...:test"]\n'
      )
    ).toStrictEqual(["check", "//...:test"]);
  });
});

describe("TypeScript packages", () => {
  it.each(packages)(
    "%s defines the lint task and the test task",
    (directory) => {
      expect(missing(directory, PACKAGE_VERBS)).toStrictEqual([]);
    }
  );
});

describe("the ci task", () => {
  // `mise run '//...:build'` fails when no project defines `build`, so `ci` cannot name it before
  // the first app exists. After that, `ci` must name it, or CI never builds the app.
  it("runs the build of each project when one project or more has a build", () => {
    const builds = packages.some((directory) =>
      projectTasks(directory).includes("build")
    );

    expect(ciDepends(readText("mise.toml")).includes("//...:build")).toBe(
      builds
    );
  });
});

// A package.json has no `scripts`. A mise task is the one place that says how a verb runs:
// `mise run test` in a project, or `mise run '//...:test'` for all projects. A script would be a
// second place, with a second name, that CI does not run.
//
// The root has one exception: `prepare`, a lifecycle script that pnpm runs after each install, in
// CI too. It patches Oxlint for the Effect lint rules (BASELINE.md, "Effect"). No mise hook runs
// at that moment.

import { describe, expect, it } from "vitest";

import { isObject, manifests, read } from "./workspace.ts";

// The one part of a package.json that this test reads.
interface Manifest {
  readonly scripts?: object;
}

const isManifest = (value: unknown): value is Manifest =>
  isObject(value) && (!("scripts" in value) || isObject(value.scripts));

// The names of the scripts of a package.json.
const scriptsOf = (manifest: Manifest): string[] =>
  Object.keys(manifest.scripts ?? {});

const ROOT_SCRIPTS = ["prepare"];

describe(scriptsOf, () => {
  it("finds no script in a package.json with no `scripts` or with empty `scripts`", () => {
    expect(scriptsOf({})).toStrictEqual([]);
    expect(scriptsOf({ scripts: {} })).toStrictEqual([]);
  });

  it("finds each script by its name", () => {
    expect(
      scriptsOf({ scripts: { build: "tsc", test: "vitest" } })
    ).toStrictEqual(["build", "test"]);
  });
});

describe("workspace packages", () => {
  it("finds the packages that it checks", () => {
    expect(manifests).toContain("tools/workspace-conventions/package.json");
  });

  it.each(manifests.filter((manifest) => manifest !== "package.json"))(
    "%s has no scripts",
    (manifest) => {
      expect(scriptsOf(read(manifest, isManifest))).toStrictEqual([]);
    }
  );

  it("the root package.json has only the `prepare` script", () => {
    expect(scriptsOf(read("package.json", isManifest))).toStrictEqual(
      ROOT_SCRIPTS
    );
  });
});

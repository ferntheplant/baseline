// Each version that the workspace names is exact, and it is in the catalog in
// pnpm-workspace.yaml. A range lets the same package.json install different code on different
// days. An exact version makes each upgrade a diff that someone reviews. One catalog gives all
// TypeScript projects the same version of a dependency.

import { describe, expect, it } from "vitest";

import {
  isObject,
  isVersions,
  manifests,
  read,
  workspace,
} from "./workspace.ts";
import type { Versions } from "./workspace.ts";

// `1.2.3` or `1.2.3-beta.4`, with an optional `npm:` alias in front (`npm:@scope/name@1.2.3`).
const EXACT = /^(?:npm:(?:@[^@/]+\/)?[^@/]+@)?\d+\.\d+\.\d+(?:-[\w.]+)?$/u;

// What a package can name in place of a version: the catalog entry, or a package of the
// workspace.
const PROTOCOLS = ["catalog:", "workspace:"];

// The parts of a package.json that this test reads. `peerDependencies` is not here: it states
// what a consumer can bring, so a range there is correct.
interface Manifest {
  readonly dependencies?: Versions;
  readonly devDependencies?: Versions;
  readonly optionalDependencies?: Versions;
}

const DEPENDENCY_FIELDS = new Set([
  "dependencies",
  "devDependencies",
  "optionalDependencies",
]);

const isManifest = (value: unknown): value is Manifest =>
  isObject(value) &&
  Object.entries(value).every(
    ([field, content]) => !DEPENDENCY_FIELDS.has(field) || isVersions(content)
  );

// The `name@version` pairs with a version that is not exact.
const ranged = (versions: Versions = {}): string[] =>
  Object.entries(versions).flatMap(([name, version]) =>
    EXACT.test(version) ? [] : [`${name}@${version}`]
  );

// The dependencies that name a version directly and do not use the catalog.
const uncataloged = (manifest: Manifest): string[] =>
  [
    manifest.dependencies,
    manifest.devDependencies,
    manifest.optionalDependencies,
  ]
    .flatMap((versions) => Object.entries(versions ?? {}))
    .flatMap(([name, version]) =>
      PROTOCOLS.some((protocol) => version.startsWith(protocol))
        ? []
        : [`${name}@${version}`]
    );

describe(ranged, () => {
  it("accepts exact versions, prereleases, and exact npm aliases", () => {
    expect(
      ranged({
        a: "1.2.3",
        b: "1.0.0-beta.4",
        c: "npm:left-pad@1.3.0",
        d: "npm:@scope/name@1.1.0",
      })
    ).toStrictEqual([]);
  });

  it("rejects ranges, partial versions, tags, and ranged aliases", () => {
    expect(
      ranged({
        a: "^1.2.3",
        b: "~1.2.3",
        c: "24",
        d: "latest",
        e: "npm:left-pad@^1.3.0",
      })
    ).toStrictEqual([
      "a@^1.2.3",
      "b@~1.2.3",
      "c@24",
      "d@latest",
      "e@npm:left-pad@^1.3.0",
    ]);
  });
});

describe(uncataloged, () => {
  it("accepts catalog and workspace references", () => {
    expect(
      uncataloged({
        dependencies: { a: "catalog:", b: "workspace:*" },
        devDependencies: { c: "catalog:" },
      })
    ).toStrictEqual([]);
  });

  it("rejects a version that a package.json names directly, exact or not", () => {
    expect(
      uncataloged({
        dependencies: { a: "1.2.3" },
        devDependencies: { b: "^4.0.0" },
      })
    ).toStrictEqual(["a@1.2.3", "b@^4.0.0"]);
  });
});

describe("pnpm-workspace.yaml", () => {
  it("makes `pnpm add` use the catalog for each dependency", () => {
    expect(workspace.catalogMode).toBe("strict");
  });

  it("saves exact versions", () => {
    expect(workspace.savePrefix).toBe("");
  });

  it("pins each catalog entry exactly", () => {
    expect(Object.keys(workspace.catalog ?? {})).not.toHaveLength(0);
    expect(ranged(workspace.catalog)).toStrictEqual([]);
  });

  it("pins each entry of each named catalog exactly", () => {
    expect(
      Object.values(workspace.catalogs ?? {}).flatMap((catalog) =>
        ranged(catalog)
      )
    ).toStrictEqual([]);
  });
});

describe("workspace packages", () => {
  it.each(manifests)("%s takes each version from the catalog", (manifest) => {
    expect(uncataloged(read(manifest, isManifest))).toStrictEqual([]);
  });
});

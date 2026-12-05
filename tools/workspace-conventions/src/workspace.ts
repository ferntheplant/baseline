// What the tests of this package read from the workspace: the root directory, the settings and
// the catalog in pnpm-workspace.yaml, and the directory of each package.

import { existsSync, globSync, readFileSync } from "node:fs";
import path from "node:path";

import { parse } from "yaml";

export const root = path.resolve(import.meta.dirname, "../../..");

// Package name to version, as a catalog or a dependency field holds them.
export type Versions = Readonly<Record<string, string>>;

// The settings of pnpm-workspace.yaml that the tests read.
interface Settings {
  readonly packages?: readonly string[];
  readonly catalogMode?: string;
  readonly savePrefix?: string;
}

// The catalogs of pnpm-workspace.yaml: the default catalog, and each named catalog.
interface Catalogs {
  readonly catalog?: Versions;
  readonly catalogs?: Readonly<Record<string, Versions>>;
}

export const isObject = (value: unknown): value is object =>
  typeof value === "object" && value !== null;

const isString = (value: unknown): value is string => typeof value === "string";

export const isVersions = (value: unknown): value is Versions =>
  isObject(value) && Object.values(value).every(isString);

const isStrings = (value: unknown): value is readonly string[] =>
  Array.isArray(value) && value.every(isString);

const isSettings = (value: unknown): value is Settings =>
  isObject(value) &&
  (!("packages" in value) || isStrings(value.packages)) &&
  (!("catalogMode" in value) || isString(value.catalogMode)) &&
  (!("savePrefix" in value) || isString(value.savePrefix));

const isNamedCatalogs = (value: unknown): value is Catalogs["catalogs"] =>
  isObject(value) && Object.values(value).every(isVersions);

const isCatalogs = (value: unknown): value is Catalogs =>
  isObject(value) &&
  (!("catalog" in value) || isVersions(value.catalog)) &&
  (!("catalogs" in value) || isNamedCatalogs(value.catalogs));

const isWorkspace = (value: unknown): value is Settings & Catalogs =>
  isSettings(value) && isCatalogs(value);

export const readText = (file: string): string =>
  readFileSync(path.join(root, file), "utf-8");

// Reads a file of the workspace, as YAML or as JSON by its extension, and holds it to the shape
// that `guard` names.
export const read = <T>(
  file: string,
  guard: (value: unknown) => value is T
): T => {
  const text = readText(file);

  const parsed: unknown = /\.ya?ml$/u.test(file)
    ? parse(text)
    : JSON.parse(text);

  if (!guard(parsed)) {
    throw new TypeError(`${file} is not in the expected shape`);
  }

  return parsed;
};

export const workspace = read("pnpm-workspace.yaml", isWorkspace);

// The directory of each package: each match of the `packages` globs that has a package.json.
export const packages = globSync([...(workspace.packages ?? [])], { cwd: root })
  .filter((directory) => existsSync(path.join(root, directory, "package.json")))
  .toSorted();

// The package.json of the root and of each package.
export const manifests = [
  "package.json",
  ...packages.map((directory) => `${directory}/package.json`),
];

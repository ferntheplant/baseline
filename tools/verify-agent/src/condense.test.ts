import { NodeServices } from "@effect/platform-node";
import { describe, expect, it } from "@effect/vitest";
import {
  Effect,
  FileSystem,
  Number as EffectNumber,
  Option,
  Path,
  Ref,
} from "effect";

import { condense, trim } from "./condense.ts";

// The real output of `mise run --output prefix --continue-on-error --no-timings ci`, with Markdown
// links to deleted files, a lint error, and a failed test. Four tasks fail. The paths start at
// `/repo`.
const ciFailures = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;

  return yield* fs.readFileString(
    yield* path.fromFileUrl(
      new URL("fixtures/ci-failures.txt", import.meta.url)
    )
  );
}).pipe(Effect.provide(NodeServices.layer));

const lines = (count: number): string[] =>
  Array.from({ length: count }, (_, index) => `line ${index + 1}`);

// A save that counts its runs and gives `file`.
const counted = Effect.fn("counted")(function* (file: string) {
  const saves = yield* Ref.make(0);

  return {
    save: Effect.as(
      Ref.update(saves, EffectNumber.increment),
      Option.some(file)
    ),
    saves,
  };
});

describe(condense, () => {
  it.effect("prints one line when the gate passes", () =>
    Effect.gen(function* () {
      expect(yield* condense({ output: "many lines\n", status: 0 })).toBe(
        "verify: ok"
      );
    })
  );

  it.effect("names each failed task in the order of the summary of mise", () =>
    Effect.gen(function* () {
      const report = yield* condense({ output: yield* ciFailures, status: 2 });

      expect(
        report.split("\n").filter((line) => line.startsWith("verify: "))
      ).toStrictEqual([
        "verify: failed: //:check (exit 2)",
        "verify: failed: //tools/verify-agent:lint (exit 1)",
        "verify: failed: //:fallow (exit 1)",
        "verify: failed: //packages/example:test (exit 1)",
      ]);
    })
  );

  it.effect(
    "keeps the error of each failed tool, without the prefix of mise",
    () =>
      Effect.gen(function* () {
        const report = yield* condense({
          output: yield* ciFailures,
          status: 2,
        });

        expect(report).toContain(
          "[ERROR] file:///repo/vite.config.ts (at 9:3) | File not found. Check if file exists and path is correct"
        );
        expect(report).toContain(
          "src/main.ts:22:25: error typescript(consistent-return): Function expected a return value."
        );
        expect(report).toContain("AssertionError: expected 1 to be 2");
        expect(report).not.toContain("[//");
      })
  );

  it.effect("drops the status lines of mise and the progress lines of hk", () =>
    Effect.gen(function* () {
      const report = yield* condense({ output: yield* ciFailures, status: 2 });

      const check = report.slice(
        report.indexOf("verify: failed: //:check"),
        report.indexOf("verify: failed: //tools/verify-agent:lint")
      );

      expect(report).not.toMatch(/exited with status|ERROR task failed/u);
      expect(check).toContain("[ERROR] file:///repo/vite.config.ts");
      expect(check).not.toMatch(/^(?:[✔✗❯⚠] | {2}\S+ [–-] )/mu);
    })
  );

  it.effect("omits the output of each task that passed", () =>
    Effect.gen(function* () {
      const report = yield* condense({ output: yield* ciFailures, status: 2 });

      expect(report).not.toContain(
        "RUN  v5.1.2 /repo/tools/workspace-conventions"
      );
      expect(report).toContain("RUN  v5.1.2 /repo/packages/example");
    })
  );

  it.effect(
    "shows the end of the raw output when mise fails before a task runs",
    () =>
      Effect.gen(function* () {
        const output = "mise ERROR error parsing config file: mise.toml\n";

        expect(yield* condense({ output, status: 1 })).toBe(
          "verify: failed (exit 1)\nmise ERROR error parsing config file: mise.toml"
        );
      })
  );

  it.effect(
    "shows the end of the raw output when a failed task has no output",
    () =>
      Effect.gen(function* () {
        const output =
          "ERROR 1 task(s) failed:\n[//:ci] exited with status 1\n";

        expect(yield* condense({ output, status: 1 })).toBe(
          "verify: failed (exit 1)\nERROR 1 task(s) failed:\n[//:ci] exited with status 1"
        );
      })
  );

  it.effect(
    "saves the full output one time for each report that omits lines",
    () =>
      Effect.gen(function* () {
        const long = lines(200).map((line) => `[//:lint] ${line}`);

        const output = [
          ...long,
          ...long.map((line) => line.replace("//:lint", "//:fallow")),
          "ERROR 2 task(s) failed:",
          "[//:lint] exited with status 1",
          "[//:fallow] exited with status 1",
        ].join("\n");

        const { save, saves } = yield* counted(
          "node_modules/.cache/verify-agent/x.log"
        );

        const report = yield* condense({ output, status: 1 }, save);

        expect(yield* Ref.get(saves)).toBe(1);
        expect(
          report.match(
            /full output: node_modules\/\.cache\/verify-agent\/x\.log/gu
          )
        ).toHaveLength(2);
      })
  );
});

describe(trim, () => {
  it.effect(
    "keeps each line when the output is short, and drops blank lines",
    () =>
      Effect.gen(function* () {
        expect(yield* trim(["a", "", "  ", "b"])).toStrictEqual(["a", "b"]);
      })
  );

  it.effect(
    "keeps the head and the tail of long output, with a marker between them",
    () =>
      Effect.gen(function* () {
        const trimmed = yield* trim(lines(30), {
          max: 10,
          save: Effect.succeedSome("out.log"),
        });

        expect(trimmed).toStrictEqual([
          ...lines(7),
          "… 20 lines omitted; full output: out.log …",
          "line 28",
          "line 29",
          "line 30",
        ]);
      })
  );

  it.effect("writes a marker with no path when the save fails", () =>
    Effect.gen(function* () {
      expect(yield* trim(lines(11), { max: 10 })).toContain(
        "… 1 lines omitted …"
      );
    })
  );

  it.effect("does not save when it omits nothing", () =>
    Effect.gen(function* () {
      const { save, saves } = yield* counted("out.log");

      yield* trim(lines(10), { max: 10, save });

      expect(yield* Ref.get(saves)).toBe(0);
    })
  );
});
